import { Server } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { pubClient, subClient } from '../config/redis.js';
import socketAuth from './middleware/socketAuth.js';
import registerRoomHandlers from './handlers/room.handler.js';
import registerMessageHandlers from './handlers/message.handler.js';
import registerPresenceHandlers from './handlers/presence.handler.js';
import logger from '../utils/logger.js';

let ioInstance = null;

/**
 * Initialize Socket.io Server instance
 * @param {object} httpServer HTTP Server
 * @returns {object} Socket.io Server Instance
 */
export const initSocket = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: '*', // Dynamic cors matching Express settings is standard
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  // Attach Redis Pub/Sub adapter if clients are connected and running (allows horizontal process scaling)
  if (pubClient && subClient) {
    try {
      io.adapter(createAdapter(pubClient, subClient));
      logger.info('Socket.io Redis Pub/Sub Adapter attached successfully.');
    } catch (error) {
      logger.error('Failed to attach Redis scaling adapter:', error);
    }
  }

  // Socket Auth Handshake Middleware
  io.use(socketAuth);

  // Connection Event Router
  io.on('connection', (socket) => {
    logger.debug(`Socket connected: ${socket.user.name} (Socket ID: ${socket.id})`);

    // Register Event Handler namespaces
    registerRoomHandlers(io, socket);
    registerMessageHandlers(io, socket);
    registerPresenceHandlers(io, socket);
  });

  ioInstance = io;
  return io;
};

/**
 * Retrieve the active Socket.io instance
 * @returns {object} io
 */
export const getIo = () => {
  if (!ioInstance) {
    throw new Error('Socket.io has not been initialized yet.');
  }
  return ioInstance;
};

export default {
  initSocket,
  getIo,
};
