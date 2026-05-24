import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import path from 'path';
import { fileURLToPath } from 'url';
import config from './config/env.js';
import { uploadDir } from './config/multer.js';
import errorHandler from './middleware/errorHandler.js';
import authRoutes from './routes/auth.routes.js';
import roomRoutes from './routes/room.routes.js';
import messageRoutes from './routes/message.routes.js';
import uploadRoutes from './routes/upload.routes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Security HTTP headers
app.use(helmet({
  crossOriginResourcePolicy: false, // allow loading static file attachments across origins
}));

// Parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// CORS Whitelist setup
const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || config.corsOrigin.indexOf(origin) !== -1 || config.env === 'development' || config.env === 'test') {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};
app.use(cors(corsOptions));

// Serve file attachments uploads directory as static route
app.use('/uploads', express.static(uploadDir));

// Serve a static test client folder
app.use('/client', express.static(path.resolve(__dirname, '../client')));

// REST API namespaces
app.use('/api/auth', authRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/upload', uploadRoutes);

// Root path details
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to the Real-Time Chat API Server',
    status: 'healthy',
  });
});

// Handle 404 Route Not Found errors
app.use((req, res, next) => {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
});

// Centralized error handler
app.use(errorHandler);

export default app;
export { uploadDir };
