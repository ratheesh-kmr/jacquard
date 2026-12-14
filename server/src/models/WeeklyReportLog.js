import mongoose from 'mongoose';

const weeklyReportLogSchema = new mongoose.Schema(
  {
    weekKey: { type: String, required: true, index: true },
    sentAt: { type: Date, default: Date.now },
    mode: { type: String, enum: ['brevo', 'local_preview'], required: true },
    recipient: { type: String, default: 'local-preview' },
    previewPath: { type: String, default: null },
    isScheduledRun: { type: Boolean, default: false },
  },
  { timestamps: true }
);

weeklyReportLogSchema.index(
  { weekKey: 1, isScheduledRun: 1 },
  { unique: true, partialFilterExpression: { isScheduledRun: true } }
);

export const WeeklyReportLog = mongoose.model('WeeklyReportLog', weeklyReportLogSchema);
