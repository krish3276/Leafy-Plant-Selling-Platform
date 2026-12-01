import express from 'express';
import multer from 'multer';
import { getChatHistory, sendMessage, analyzeImage } from '../controllers/chatController.js';

const router = express.Router();

const upload = multer({ storage: multer.memoryStorage() });

// GET /api/chat/:userId
// Returns persisted chat history sorted oldest-to-newest
router.get('/:userId', getChatHistory);

// POST /api/chat
// Body: { userId: string, message: string }
// Returns: { success: true, reply: string }
router.post('/', sendMessage);

// POST /api/chat/analyze-image
// FormData: { image: File, message?: string }
// Returns: JSON diagnosis from Gemini (no streaming)
router.post('/analyze-image', upload.single('image'), analyzeImage);

export default router;
