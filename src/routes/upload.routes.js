import { Router } from 'express';
import { upload } from '../config/multer.js';
import auth from '../middleware/auth.js';
import ApiResponse from '../utils/apiResponse.js';

const router = Router();

/**
 * Upload an attachment (image/file)
 * Returns the public download URL of the saved file
 */
router.post('/', auth, upload.single('file'), (req, res, next) => {
  try {
    if (!req.file) {
      return ApiResponse.error(res, 'No file uploaded.', 400);
    }

    // Build the public URL (Express serves "uploads" folder as static files)
    const fileUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;

    return ApiResponse.success(res, 'File uploaded successfully.', {
      url: fileUrl,
      mimetype: req.file.mimetype,
      filename: req.file.filename,
      size: req.file.size,
    }, 201);
  } catch (error) {
    return next(error);
  }
});

export default router;
