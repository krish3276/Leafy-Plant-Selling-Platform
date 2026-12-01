import mongoose from 'mongoose';

const chatSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true }, // Links the chat to a specific user
  role: { type: String, enum: ['user', 'model'], required: true }, // Must be "user" or "model"
  text: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }, // Helps sort messages oldest-to-newest
});

export default mongoose.model('Chat', chatSchema);
