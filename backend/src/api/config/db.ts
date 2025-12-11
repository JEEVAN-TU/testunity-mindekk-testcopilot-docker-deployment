import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables from the correct .env file
const envFile = `.env.${process.env.NODE_ENV || 'development'}`;
dotenv.config({ path: path.resolve(process.cwd(), envFile) });

console.log(`🌱 Using environment: ${process.env.NODE_ENV || 'development'}`);
console.log(`📁 Loaded env file: ${envFile}`);

const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error('❌ MongoDB connection string missing in', envFile);
  throw new Error('MongoDB connection string is not defined in .env file');
}

export const connectToDatabase = async () => {
  try {
    // Connection options for better reliability
    const connectionOptions: mongoose.ConnectOptions = {
      serverSelectionTimeoutMS: 5000, // Reduce timeout for faster failure detection
      socketTimeoutMS: 45000, // Close sockets after 45 seconds of inactivity
      connectTimeoutMS: 10000, // Give up initial connection after 10 seconds
      maxPoolSize: 10, // Maintain up to 10 socket connections
      minPoolSize: 5, // Maintain at least 5 socket connections
      retryWrites: true, // Retry write operations on network errors
      retryReads: true, // Retry read operations on network errors
    };

    await mongoose.connect(MONGO_URI, connectionOptions);
    console.log('✅ Connected to MongoDB');
    
    // Handle connection events
    mongoose.connection.on('error', (err) => {
      console.error('❌ MongoDB connection error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('⚠️ MongoDB disconnected');
    });

    mongoose.connection.on('reconnected', () => {
      console.log('✅ MongoDB reconnected');
    });
  } catch (err) {
    console.error('❌ Failed to connect to MongoDB', err);
    
    // Provide helpful error messages
    if (err instanceof Error) {
      if (err.message.includes('Server selection timed out')) {
        console.error('\n💡 Troubleshooting tips:');
        console.error('   1. Check if your IP address is whitelisted in MongoDB Atlas');
        console.error('   2. Verify your MongoDB connection string is correct');
        console.error('   3. Check your network connection and firewall settings');
        console.error('   4. Ensure your MongoDB Atlas cluster is running (not paused)');
      }
    }
    
    process.exit(1); // Exit if connection fails
  }
};
