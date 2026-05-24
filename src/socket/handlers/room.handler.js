import logger from '../../utils/logger.js';

export const registerRoomHandlers = (io, socket) => {
  /**
   * Handle room joining
   */
  socket.on('join_room', (roomId) => {
    if (!roomId) return;
    
    socket.join(roomId);
    logger.debug(`User ${socket.user.name} (${socket.user.id}) joined Socket Room: ${roomId}`);

    // Notify other members of the room
    socket.to(roomId).emit('user_joined', {
      userId: socket.user.id,
      name: socket.user.name,
    });
  });

  /**
   * Handle leaving room
   */
  socket.on('leave_room', (roomId) => {
    if (!roomId) return;

    socket.leave(roomId);
    logger.debug(`User ${socket.user.name} (${socket.user.id}) left Socket Room: ${roomId}`);

    // Notify other members
    socket.to(roomId).emit('user_left', {
      userId: socket.user.id,
      name: socket.user.name,
    });
  });
};

export default registerRoomHandlers;
