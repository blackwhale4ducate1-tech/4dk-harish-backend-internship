import redisClient from '../config/redis.js';
import logger from '../utils/logger.js';

const PRESENCE_PREFIX = 'presence:';

/**
 * Set user online/offline status in Redis
 * @param {string} userId User ID
 * @param {'online'|'offline'} status Status
 */
export const setUserPresence = async (userId, status) => {
  try {
    if (redisClient.isReady) {
      const key = PRESENCE_PREFIX + userId;
      if (status === 'online') {
        await redisClient.set(key, 'online');
      } else {
        await redisClient.del(key);
      }
      logger.debug(`User ${userId} presence marked: ${status}`);
    }
  } catch (error) {
    logger.error(`Failed to set presence for user ${userId}:`, error);
  }
};

/**
 * Get online status for a specific user
 * @param {string} userId User ID
 * @returns {Promise<'online'|'offline'>} status
 */
export const getUserPresence = async (userId) => {
  try {
    if (redisClient.isReady) {
      const key = PRESENCE_PREFIX + userId;
      const val = await redisClient.get(key);
      return val === 'online' ? 'online' : 'offline';
    }
  } catch (error) {
    logger.error(`Failed to retrieve presence for user ${userId}:`, error);
  }
  return 'offline';
};

/**
 * Retrieve status values in bulk for room member lists
 * @param {array} userIds List of user IDs
 * @returns {Promise<object>} Map of user presence: { [userId]: 'online'|'offline' }
 */
export const getUserPresenceBulk = async (userIds) => {
  const presenceMap = {};
  if (!userIds || userIds.length === 0) {
    return presenceMap;
  }

  try {
    if (redisClient.isReady) {
      const keys = userIds.map((id) => PRESENCE_PREFIX + id.toString());
      const statuses = await redisClient.mGet(keys);
      userIds.forEach((id, index) => {
        presenceMap[id.toString()] = statuses[index] === 'online' ? 'online' : 'offline';
      });
      return presenceMap;
    }
  } catch (error) {
    logger.error('Failed to retrieve bulk presence records from Redis:', error);
  }

  // Fallback to offline for all users
  userIds.forEach((id) => {
    presenceMap[id.toString()] = 'offline';
  });
  return presenceMap;
};

export default {
  setUserPresence,
  getUserPresence,
  getUserPresenceBulk,
};
