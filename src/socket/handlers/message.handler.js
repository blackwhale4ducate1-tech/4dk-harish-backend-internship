import Message from '../../models/Message.model.js';
import Room from '../../models/Room.model.js';
import logger from '../../utils/logger.js';

export const registerMessageHandlers = (io, socket) => {
  /**
   * Handle new message sending
   */
  socket.on('send_message', async (data) => {
    const { roomId, content, type } = data;

    if (!roomId || !content) {
      return socket.emit('error', { message: 'Invalid payload: roomId and content are required.' });
    }

    try {
      // Confirm room membership
      const room = await Room.findOne({ _id: roomId, members: socket.user.id });
      if (!room) {
        return socket.emit('error', { message: 'Forbidden: You are not a member of this chat room.' });
      }

      // Save message in DB
      const message = await Message.create({
        roomId,
        senderId: socket.user.id,
        content: content.trim(),
        type: type || 'text',
      });

      // Populate sender properties
      const populatedMessage = {
        id: message._id,
        roomId: message.roomId,
        sender: { id: socket.user.id, name: socket.user.name },
        content: message.content,
        type: message.type,
        reactions: message.reactions,
        isDeleted: message.isDeleted,
        readBy: message.readBy,
        createdAt: message.createdAt,
      };

      // Broadcast to room
      io.to(roomId).emit('new_message', populatedMessage);
    } catch (error) {
      logger.error('Error in send_message socket handler:', error);
      socket.emit('error', { message: 'Failed to send message.' });
    }
  });

  /**
   * Handle typing start
   */
  socket.on('typing_start', (roomId) => {
    if (!roomId) return;
    socket.to(roomId).emit('users_typing', {
      roomId,
      userId: socket.user.id,
      name: socket.user.name,
      isTyping: true,
    });
  });

  /**
   * Handle typing stop
   */
  socket.on('typing_stop', (roomId) => {
    if (!roomId) return;
    socket.to(roomId).emit('users_typing', {
      roomId,
      userId: socket.user.id,
      name: socket.user.name,
      isTyping: false,
    });
  });

  /**
   * Mark messages in room as read by user
   */
  socket.on('message_read', async (data) => {
    const { roomId, timestamp } = data;
    if (!roomId || !timestamp) return;

    try {
      const readDate = new Date(timestamp);

      // Add user to readBy array for matching messages in database
      await Message.updateMany(
        {
          roomId,
          createdAt: { $lte: readDate },
          'readBy.userId': { $ne: socket.user.id },
        },
        {
          $push: { readBy: { userId: socket.user.id, readAt: new Date() } },
        }
      );

      // Notify room members
      socket.to(roomId).emit('presence_update', {
        type: 'message_read_sync',
        roomId,
        userId: socket.user.id,
        timestamp: readDate.toISOString(),
      });
    } catch (error) {
      logger.error('Error in message_read socket handler:', error);
    }
  });

  /**
   * React to a message with an emoji (or clear emoji if reactions toggle)
   */
  socket.on('react_message', async (data) => {
    const { messageId, emoji } = data; // send empty emoji to clear reaction

    if (!messageId) return;

    try {
      // Find the message
      const msg = await Message.findById(messageId);
      if (!msg) {
        return socket.emit('error', { message: 'Message not found.' });
      }

      // Check if user has already reacted. If so, pull the reaction
      await Message.updateOne(
        { _id: messageId },
        { $pull: { reactions: { userId: socket.user.id } } }
      );

      let updatedMessage = null;
      if (emoji && emoji.trim() !== '') {
        // Apply new reaction
        updatedMessage = await Message.findByIdAndUpdate(
          messageId,
          { $push: { reactions: { userId: socket.user.id, emoji: emoji.trim() } } },
          { new: true }
        );
      } else {
        updatedMessage = await Message.findById(messageId);
      }

      const formattedMessage = {
        id: updatedMessage._id,
        roomId: updatedMessage.roomId,
        senderId: updatedMessage.senderId,
        content: updatedMessage.content,
        type: updatedMessage.type,
        reactions: updatedMessage.reactions,
        isDeleted: updatedMessage.isDeleted,
        readBy: updatedMessage.readBy,
        createdAt: updatedMessage.createdAt,
        updatedAt: updatedMessage.updatedAt,
      };

      // Broadcast message modification state (emits reaction updates)
      io.to(updatedMessage.roomId.toString()).emit('message_updated', formattedMessage);
    } catch (error) {
      logger.error('Error in react_message socket handler:', error);
      socket.emit('error', { message: 'Failed to react to message.' });
    }
  });
};

export default registerMessageHandlers;
