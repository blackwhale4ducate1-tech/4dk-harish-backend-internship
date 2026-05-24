import redisService from '../../services/redisService.js';
import Room from '../../models/Room.model.js';
import logger from '../../utils/logger.js';

/**
 * Update user status registry and notify active room member nodes
 * @param {object} io Socket.io server instance
 * @param {object} socket Connected socket connection
 * @param {'online'|'offline'} status Status
 */
export const updatePresence = async (io, socket, status) => {
  const userId = socket.user.id;
  try {
    // Save presence flag in Redis
    await redisService.setUserPresence(userId, status);

    // Retrieve list of rooms user is in
    const rooms = await Room.find({ members: userId }).select('_id');

    // Broadcast status change to members of each room
    rooms.forEach((room) => {
      const roomIdStr = room._id.toString();
      socket.to(roomIdStr).emit('presence_update', {
        userId,
        status,
      });
    });

    logger.debug(`Broadcasted presence: ${status} for user ${socket.user.name}`);
  } catch (error) {
    logger.error(`Failed to broadcast presence update for user ${userId}:`, error);
  }
};

export const registerPresenceHandlers = (io, socket) => {
  // Mark user online immediately on socket connection established
  updatePresence(io, socket, 'online');

  // Listen to disconnect triggers
  socket.on('disconnect', async () => {
    logger.debug(`Socket disconnected for user ${socket.user.name} (${socket.user.id})`);
    await updatePresence(io, socket, 'offline');
  });
};

export default registerPresenceHandlers;
