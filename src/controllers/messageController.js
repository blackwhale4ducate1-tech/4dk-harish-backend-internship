import Message from '../models/Message.model.js';
import Room from '../models/Room.model.js';
import paginateCursor from '../utils/pagination.js';
import ApiResponse from '../utils/apiResponse.js';
import { getIo } from '../socket/index.js';
import Joi from 'joi';

// Joi Request Schemas
export const getMessagesSchema = {
  params: Joi.object().keys({
    id: Joi.string().hex().length(24).required(),
  }),
  query: Joi.object().keys({
    cursor: Joi.string().isoDate().optional(),
    limit: Joi.number().integer().min(1).max(100).default(20),
  }),
};

export const editMessageSchema = {
  params: Joi.object().keys({
    id: Joi.string().hex().length(24).required(),
  }),
  body: Joi.object().keys({
    content: Joi.string().min(1).required(),
  }),
};

/**
 * Fetch paginated message history in a room using cursor pagination
 */
export const getMessagesHistory = async (req, res, next) => {
  try {
    const roomId = req.params.id;
    const { cursor, limit } = req.query;
    const userId = req.user.id;

    // Confirm user is a member of the room (or it's a public room)
    const room = await Room.findById(roomId);
    if (!room) {
      return ApiResponse.error(res, 'Room not found.', 404);
    }

    if (room.type !== 'public' && !room.members.includes(userId)) {
      return ApiResponse.error(res, 'Forbidden: You are not a member of this chat room.', 403);
    }

    // Call pagination utility
    const paginationResult = await paginateCursor({
      model: Message,
      filter: { roomId },
      cursor,
      limit,
    });

    // Reverse list to deliver chronological order (oldest first)
    const chronologicalMessages = paginationResult.results.reverse().map((msg) => ({
      id: msg._id,
      roomId: msg.roomId,
      senderId: msg.senderId,
      content: msg.isDeleted ? 'This message was deleted.' : msg.content,
      type: msg.type,
      reactions: msg.reactions,
      isDeleted: msg.isDeleted,
      readBy: msg.readBy,
      createdAt: msg.createdAt,
    }));

    return ApiResponse.success(res, 'Messages history retrieved.', {
      messages: chronologicalMessages,
      nextCursor: paginationResult.nextCursor,
      hasMore: paginationResult.hasMore,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * Edit a message (Only the original sender can edit)
 */
export const editMessage = async (req, res, next) => {
  try {
    const messageId = req.params.id;
    const { content } = req.body;
    const userId = req.user.id;

    const message = await Message.findById(messageId);
    if (!message) {
      return ApiResponse.error(res, 'Message not found.', 404);
    }

    // Sender validation check
    if (message.senderId.toString() !== userId) {
      return ApiResponse.error(res, 'Forbidden: You can only edit your own messages.', 403);
    }

    if (message.isDeleted) {
      return ApiResponse.error(res, 'Bad Request: Cannot edit a deleted message.', 400);
    }

    message.content = content.trim();
    await message.save();

    const formattedMessage = {
      id: message._id,
      roomId: message.roomId,
      senderId: message.senderId,
      content: message.content,
      type: message.type,
      reactions: message.reactions,
      isDeleted: message.isDeleted,
      readBy: message.readBy,
      createdAt: message.createdAt,
      updatedAt: message.updatedAt,
    };

    // Broadcast updated message to room members in real-time
    try {
      const io = getIo();
      io.to(message.roomId.toString()).emit('message_updated', formattedMessage);
    } catch (socketError) {
      // Don't crash request if socket fails
    }

    return ApiResponse.success(res, 'Message updated successfully.', { message: formattedMessage });
  } catch (error) {
    return next(error);
  }
};

/**
 * Soft delete a message (Only sender can delete)
 */
export const deleteMessage = async (req, res, next) => {
  try {
    const messageId = req.params.id;
    const userId = req.user.id;

    const message = await Message.findById(messageId);
    if (!message) {
      return ApiResponse.error(res, 'Message not found.', 404);
    }

    if (message.senderId.toString() !== userId) {
      return ApiResponse.error(res, 'Forbidden: You can only delete your own messages.', 403);
    }

    // Execute soft delete
    message.isDeleted = true;
    message.content = 'This message was deleted.';
    await message.save();

    const formattedMessage = {
      id: message._id,
      roomId: message.roomId,
      senderId: message.senderId,
      content: message.content,
      type: message.type,
      reactions: message.reactions,
      isDeleted: message.isDeleted,
      readBy: message.readBy,
      createdAt: message.createdAt,
      updatedAt: message.updatedAt,
    };

    // Notify room of soft delete
    try {
      const io = getIo();
      io.to(message.roomId.toString()).emit('message_updated', formattedMessage);
    } catch (socketError) {
      // Don't crash request if socket fails
    }

    return ApiResponse.success(res, 'Message soft-deleted successfully.', { message: formattedMessage });
  } catch (error) {
    return next(error);
  }
};

export default {
  getMessagesHistory,
  editMessage,
  deleteMessage,
};
