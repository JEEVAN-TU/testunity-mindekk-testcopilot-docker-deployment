import mongoose from 'mongoose';

const UserSubscriptionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  plan: { type: mongoose.Schema.Types.ObjectId, ref: 'SubscriptionPlan', required: true },

  isActive: { type: Boolean, default: true },
  startDate: { type: Date, default: Date.now },
  endDate: { type: Date }, // For monthly plans

  paymentInfo: {
    paymentId: { type: String },
    amount: { type: Number },
    method: { type: String }, // card, stripe, razorpay, etc.
    status: { type: String }, // success, failed, refunded
  },
}, { timestamps: true });

module.exports = mongoose.model('UserSubscription', UserSubscriptionSchema);
