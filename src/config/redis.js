import { createClient } from 'redis';
import config from './env.js';
import logger from '../utils/logger.js';

const redisUrl = `redis://${config.redis.password ? `:${config.redis.password}@` : ''}${config.redis.host}:${config.redis.port}`;

const redisClient = createClient({
  url: redisUrl,
});

redisClient.on('connect', () => {
  logger.debug('Redis client connecting...');
});

redisClient.on('ready', () => {
  logger.debug('Redis client connected and ready to use');
});

redisClient.on('error', (err) => {
  logger.error('Redis client error:', err);
});

// Pub/Sub client instances for Socket.io adapter scaling
export let pubClient = null;
export let subClient = null;

/**
 * Establish connection with Redis and boot sub/pub duplicates
 */
export const connectRedis = async () => {
  try {
    await redisClient.connect();
    logger.info('Redis connection client established');

    // Duplicate client links for adapter configuration
    pubClient = redisClient.duplicate();
    subClient = redisClient.duplicate();

    await Promise.all([
      pubClient.connect(),
      subClient.connect(),
    ]);

    logger.info('Redis Pub/Sub adapter clients connected successfully');
  } catch (error) {
    logger.error('Failed to connect to Redis server:', error);
    if (config.env !== 'test') {
      throw error;
    }
  }
};

export default redisClient;
export { redisClient as client };
