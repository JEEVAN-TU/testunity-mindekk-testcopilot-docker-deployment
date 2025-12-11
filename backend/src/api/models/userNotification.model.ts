import mongoose from 'mongoose';

const NotificationSettingsSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', unique: true },
  testPlan: { type: Boolean, default: true },
  testRunSummary: { type: Boolean, default: false },
  companyNewsletter: { type: Boolean, default: false },
  productUpdates: { type: Boolean, default: false }
});

const userNotificationModel = mongoose.model('userNotification', NotificationSettingsSchema);

export default userNotificationModel;