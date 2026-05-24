import { Router } from 'express';
import messageController, { editMessageSchema } from '../controllers/messageController.js';
import auth from '../middleware/auth.js';
import validate from '../middleware/validate.js';

const router = Router();

// Apply auth to all message endpoints
router.use(auth);

// Message modifications
router.patch('/:id', validate(editMessageSchema), messageController.editMessage);
router.delete('/:id', messageController.deleteMessage);

export default router;
