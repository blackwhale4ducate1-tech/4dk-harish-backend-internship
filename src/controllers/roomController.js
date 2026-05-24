import Room from '../models/Room.model.js';
import ApiResponse from '../utils/apiResponse.js';
import Joi from 'joi';

// Joi Request Schema
export const createRoomSchema = {
  body: Joi.object().keys({
    name: Joi.string().min(2).max(50).optional().allow(''),
    type: Joi.string().valid('public', 'private', 'dm').default('public'),
    members: Joi.array().items(Joi.string().hex().length(24)).optional().default([]),
  }),
};

/**
 * List all rooms (public channels + user's private rooms/DMs)
 */
export const listRooms = async (req, res, next) => {
  try {
    const userId = req.user.id;

    // Filter: public rooms OR rooms where user is a member
    const rooms = await Room.find({
      $or: [
        { type: 'public' },
        { members: userId },
      ],
    }).populate('members', 'name email');

    return ApiResponse.success(res, 'Rooms list retrieved successfully.', { rooms });
  } catch (error) {
    return next(error);
  }
};

/**
 * Create a new room / channel / DM
 */
export const createRoom = async (req, res, next) => {
  try {
    const { name, type, members } = req.body;
    const userId = req.user.id;

    // Standardize members list to include the creator
    const roomMembers = [...new Set([...members, userId])];

    if (type === 'dm') {
      if (roomMembers.length !== 2) {
        return ApiResponse.error(res, 'Direct messages (DM) must have exactly 2 members.', 400);
      }

      // Check if a DM room already exists between these 2 users
      const existingDm = await Room.findOne({
        type: 'dm',
        members: { $all: roomMembers, $size: 2 },
      }).populate('members', 'name email');

      if (existingDm) {
        return ApiResponse.success(res, 'DM room already exists.', { room: existingDm });
      }
    }

    const room = await Room.create({
      name: type === 'dm' ? '' : (name || 'Unnamed Channel'),
      type,
      members: roomMembers,
    });

    const populatedRoom = await Room.findById(room._id).populate('members', 'name email');

    return ApiResponse.success(res, 'Room created successfully.', { room: populatedRoom }, 201);
  } catch (error) {
    return next(error);
  }
};

export default {
  listRooms,
  createRoom,
};
