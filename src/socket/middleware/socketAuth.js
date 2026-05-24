import jwt from 'jsonwebtoken';
import config from '../../config/env.js';
import User from '../../models/User.model.js';

/**
 * Socket.io handshake authentication middleware verifying JWT token
 */
export const socketAuth = async (socket, next) => {
  try {
    // Retrieve token from connection auth fields, query parameters, or HTTP headers
    let token = socket.handshake.auth?.token || 
                  socket.handshake.headers?.authorization || 
                  socket.handshake.query?.token;

    if (!token) {
      return next(new Error('Authentication failed: Authorization token is missing.'));
    }

    // Clean up Bearer prefix
    if (token.startsWith('Bearer ')) {
      token = token.split(' ')[1];
    }

    let decoded;
    try {
      decoded = jwt.verify(token, config.jwt.secret);
    } catch (err) {
      return next(new Error('Authentication failed: Token is invalid or expired.'));
    }

    const user = await User.findById(decoded.sub).select('-password');
    if (!user) {
      return next(new Error('Authentication failed: User account not found.'));
    }

    // Attach user record to socket context
    socket.user = {
      id: user._id.toString(),
      email: user.email,
      name: user.name,
    };

    return next();
  } catch (error) {
    return next(new Error('Authentication failed: Internal server error.'));
  }
};

export default socketAuth;
