import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: {
      type: String,
      enum: ['review_requested', 'approved', 'rejected', 'published', 'failed', 'account_reconnect'],
      required: true,
    },
    title: { type: String, required: true },
    message: { type: String, default: '' },
    contentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Content', default: null },
    read: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

export const Notification = mongoose.model('Notification', notificationSchema);
