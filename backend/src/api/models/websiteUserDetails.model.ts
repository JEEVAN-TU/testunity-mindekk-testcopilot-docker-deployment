import mongoose from 'mongoose';

const websiteUserDetailsSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  email: {
    type: String,
    required: true,
    trim: true,
    unique: true,
    lowercase: true,
  }
}, { timestamps: true });

const websiteUserDetailsModel = mongoose.model('WebsiteUserDetailsModel', websiteUserDetailsSchema);

export default websiteUserDetailsModel;
