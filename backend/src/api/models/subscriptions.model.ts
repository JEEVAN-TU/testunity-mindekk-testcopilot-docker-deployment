import mongoose from 'mongoose';

const SubscriptionPlanSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true }, // Free, Premium, Lifetime
  price: { type: Number, required: true },
  billingCycle: { type: String, enum: ['monthly', 'oneTime', 'free'], default: 'monthly' },
  features: {
    unlimitedTestCases: { type: Boolean, default: false },
    allIntegrations: { type: Boolean, default: false },
    aiTestGeneration: { type: Boolean, default: false },
    teamCollaborationLimit: { type: Number, default: 0 },
    prioritySupport: { type: Boolean, default: false },
  },
  availableSpots: { type: Number }, 
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

// module.exports = mongoose.model('SubscriptionPlan', SubscriptionPlanSchema);
export const SubscriptionPlanModel = mongoose.model("SubscriptionPlan", SubscriptionPlanSchema);
