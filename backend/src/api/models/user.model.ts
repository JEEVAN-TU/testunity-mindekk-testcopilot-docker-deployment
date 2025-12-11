import mongoose, { Schema, Document, Types } from "mongoose";

export interface IFigmaAccessToken extends Document {
  token: string;
  name: string;
  createdAt?: Date;
}

// Define the interface for User
export interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  firstName: string;
  lastName: string;
  name: string;
  email: string;
  password: string;
  refreshToken?: string;
  avatar: string;
  githubId: string;
  isVerified: { type: Boolean },
  otp?: string;
  otpExpires?: Date;
  otpAttempts?: number;
  otpLockedUntil?: Date;
  figmaAccessTokens: IFigmaAccessToken[];

  primaryRole?: string;
  testingFocus?: string;
  integrations?: string[];
  referralSource?: string;

  isOnboarded: boolean;
  isOnboardingTourCompleted: boolean;

  resetPasswordToken?: string,
  resetPasswordExpires?: Date,

  currentProjectId: mongoose.Types.ObjectId;

  isDeleted: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
  },
  updatedAt: {
    type: Date,
  }

}

const FigmaAccessTokenSchema = new Schema<IFigmaAccessToken>({
  token: { type: String, required: true },
  name: { type: String },
  createdAt: { type: Date, default: Date.now },
});

// Create Schema
const UserSchema: Schema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, unique: true, required: true, index: true },
    password: { type: String },
    avatar: { type: String },
    githubId: { type: String },
    isVerified: { type: Boolean },
    otp: { type: String },
    otpExpires: { type: Date },
    otpAttempts: { type: Number, default: 0 },
    otpLockedUntil: { type: Date },
    // figmaAccessTokens: { type: [FigmaAccessTokenSchema] },

    //preferences and personalization
    primaryRole: { type: String },
    testingFocus: { type: String },
    integrations: [{ type: String }],
    referralSource: { type: String },
    isOnboardingTourCompleted: {
      type: Boolean,
      default: false
    },
    isOnboarded: {
      type: Boolean,
      default: false
    },

    resetPasswordToken: { type: String },
    resetPasswordExpires: { type: String },

    currentProjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      default: null,
      index: true
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// Create a pre-hook to clear OTP instead of deleting document
UserSchema.pre('save', function (next) {
  if (this.otpExpires && this.otpExpires < new Date()) {
    this.otp = undefined;
    this.otpExpires = undefined;
  }
  next();
});

// Create Model
const User = mongoose.model<IUser>("User", UserSchema);

export default User;
