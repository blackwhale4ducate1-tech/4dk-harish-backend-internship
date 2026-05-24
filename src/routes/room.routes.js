import { Router } from 'express';
import roomController, { createRoomSchema } from '../controllers/roomController.js';
import messageController, { getMessagesSchema } from '../controllers/messageController.js';
import auth from '../middleware/auth.js';
import validate from '../middleware/validate.js';

const router = Router();

// Apply auth to all room endpoints
router.use(auth);

router.get('/', roomController.listRooms);
router.post('/', validate(createRoomSchema), roomController.createRoom);
router.get('/:id/messages', validate(getMessagesSchema), messageController.getMessagesHistory);

export default router;
