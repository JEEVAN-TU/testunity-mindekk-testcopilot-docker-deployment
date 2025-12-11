import User from "../models/user.model";
import { Types } from 'mongoose';

// Type for user update data
interface IUpdateData {
    [key: string]: any;
}

// Type for user filter
interface IUserFilter {
    [key: string]: any;
}

// Sanitize input to prevent NoSQL injection
const sanitizeInput = (input: any): any => {
    if (input === null || input === undefined) {
        return input;
    }

    // Handle string inputs
    if (typeof input === 'string') {
        return input.trim();
    }

    // Handle object inputs
    if (typeof input === 'object' && !Array.isArray(input) && !(input instanceof Date)) {
        const sanitized: IUserFilter = {};
        for (const [key, value] of Object.entries(input)) {
            // Skip MongoDB operators in top-level fields
            if (key.startsWith('$')) {
                continue;
            }
            sanitized[key] = sanitizeInput(value);
        }
        return sanitized;
    }

    // Handle arrays
    if (Array.isArray(input)) {
        return input.map(item => sanitizeInput(item));
    }

    return input;
};

// Validate email format
const isValidEmail = (email: string): boolean => {
    const emailRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,6}$/;
    return emailRegex.test(email);
};

// Find user by email (excludes password)
const findUserByEmail = async (email: string) => {
    try {
        if (!email || typeof email !== 'string' || !isValidEmail(email)) {
            throw new Error('Invalid email format');
        }

        const sanitizedEmail = email.trim().toLowerCase();
        const existingUser = await User.findOne({ email: sanitizedEmail }).select('-password');
        return existingUser;
    } catch (error) {
        console.error('Error in findUserByEmail:', error);
        throw new Error(`Database Error: ${(error as Error).message}`);
    }
};

// Find user by email for login (includes password for verification)
const findUserByEmailForLogin = async (email: string) => {
    try {
        if (!email || typeof email !== 'string' || !isValidEmail(email)) {
            throw new Error('Invalid email format');
        }

        const sanitizedEmail = email.trim().toLowerCase();
        const existingUser = await User.findOne({ email: sanitizedEmail });
        return existingUser;
    } catch (error) {
        console.error('Error in findUserByEmailForLogin:', error);
        throw new Error(`Database Error: ${(error as Error).message}`);
    }
};

// Generic find one with filter
const findOne = async (filter: IUserFilter) => {
    try {
        if (!filter || typeof filter !== 'object') {
            throw new Error('Invalid filter provided');
        }

        // Sanitize the filter to prevent NoSQL injection
        const sanitizedFilter = sanitizeInput(filter);
        const user = await User.findOne(sanitizedFilter).select('-password');
        return user;
    } catch (error) {
        console.error('Error in findOne:', error);
        throw new Error(`Database Error: ${(error as Error).message}`);
    }
};

// Save new user
const saveUser = async (userData: any) => {
    try {
        if (!userData || typeof userData !== 'object') {
            throw new Error('Invalid user data');
        }

        // Sanitize and validate required fields
        const sanitizedData = {
            ...sanitizeInput(userData),
            email: userData.email ? userData.email.trim().toLowerCase() : undefined
        };

        if (!sanitizedData.email || !isValidEmail(sanitizedData.email)) {
            throw new Error('Valid email is required');
        }

        const newUser = new User(sanitizedData);
        await newUser.save();
        
        // Remove password from the returned object
        const { password, ...userWithoutPassword } = newUser.toObject();
        void password;
        return userWithoutPassword;
    } catch (error) {
        console.error('Error in saveUser:', error);
        throw new Error(`Database Error: ${(error as Error).message}`);
    }
};

// Find user by GitHub ID
const findByGithubId = async (githubId: string) => {
    try {
        if (!githubId || typeof githubId !== 'string') {
            throw new Error('Invalid GitHub ID');
        }

        const existingUser = await User.findOne({ githubId }).select('-password');
        return existingUser;
    } catch (error) {
        console.error('Error in findByGithubId:', error);
        throw new Error(`Database Error: ${(error as Error).message}`);
    }
};

// Update user by ID with validation
const updateFigmaKeyByUserId = async (userId: string, updateData: IUpdateData) => {
    try {
        // Validate user ID
        if (!userId || !Types.ObjectId.isValid(userId)) {
            throw new Error('Invalid user ID');
        }

        if (!updateData || typeof updateData !== 'object') {
            throw new Error('Invalid update data');
        }

        // Sanitize update data
        const sanitizedUpdateData = sanitizeInput(updateData);

        const updatedUser = await User.findByIdAndUpdate(
            userId,
            { $set: sanitizedUpdateData },
            { 
                new: true,
                runValidators: true,
                select: '-password' // Don't return password
            }
        );

        if (!updatedUser) {
            throw new Error('User not found');
        }

        return updatedUser;
    } catch (error) {
        console.error('Error in updateFigmaKeyByUserId:', error);
        throw new Error(`Database Error: ${(error as Error).message}`);
    }
};

export {
    findOne,
    saveUser,
    findUserByEmail,
    findByGithubId,
    findUserByEmailForLogin,
    updateFigmaKeyByUserId,
};