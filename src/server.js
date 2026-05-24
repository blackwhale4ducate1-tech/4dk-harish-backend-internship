import http from 'http';
import app from './app.js';
import config from './config/env.js';
import { connectDb } from './config/db.js';
import { connectRedis } from './config/redis.js';
import { initSocket } from './socket/index.js';
import logger from './utils/logger.js';

const startServer = async () => {
  try {
    logger.info('Starting Real-Time Chat Server...');

    // 1. Connect databases (MongoDB & Redis duplicates for adapter)
    await connectDb();
    await connectRedis();

    // 2. Wrap Express App in HTTP Server
    const server = http.createServer(app);

    // 3. Initialize Socket.io on top of HTTP Server
    initSocket(server);

    // 4. Start HTTP Server listener
    server.listen(config.port, () => {
      logger.info(`================================================`);
      logger.info(` Chat Server running on port: ${config.port}`);
      logger.info(` Mode: ${config.env}`);
      logger.info(` Static Uploads: http://localhost:${config.port}/uploads`);
      logger.info(` Simple Web Client: http://localhost:${config.port}/client/index.html`);
      logger.info(`================================================`);
    });

    // Graceful shutdown helper
    const shutdown = (signal) => {
      logger.info(`Received ${signal}. Graceful shutdown initiated.`);
      server.close(() => {
        logger.info('HTTP server closed. Exiting process.');
        process.exit(0);
      });

      // Force termination after 10 seconds
      setTimeout(() => {
        logger.error('Forceful shutdown executed after timeout.');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

  } catch (error) {
    logger.error('Fatal error during chat server boot:', error);
    process.exit(1);
  }
};

startServer();
