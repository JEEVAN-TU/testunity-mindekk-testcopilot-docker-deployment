import { Request, Response } from "express";
import mongoose from 'mongoose';
import {
    findOne,
    saveUser,
    findUserByEmail,
    findUserByEmailForLogin,
} from "../services/user.service"
import { createOtp, verifyOtp, isAccountLocked } from '../utils/otpService';
import { sendVerificationEmail } from '../utils/emailService';
import { sendEmail } from '../utils/sendGridMailService';
import User from "../models/user.model";
import ProjectUserModel from "../models/projectUser.model";
import { IFigmaAccessToken } from "../models/user.model";
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from "crypto"
import { resetPasswordTemplate } from '../utils/emailTemplates/resetPasswordLink';
import { generateVerificationEmail } from '../utils/emailTemplates/createUserOtpValidation';
import { Types } from 'mongoose';

if (!process.env.ACCESS_TOKEN_SECRET) {
    throw new Error("ACCESS_TOKEN_SECRET is not defined in .env");
}
if (!process.env.FRONTEND_URL) {
    throw new Error("FRONTEND_URL is not defined in .env");
}

const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET as string;
const FRONTEND_URL = process.env.FRONTEND_URL as string;
const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

// Password validation function
const validatePassword = (password: string): { isValid: boolean; message: string } => {
    // Minimum 8 and maximum 16 characters, at least one uppercase letter, one lowercase letter, one number and one special character
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]).{8,16}$/;
    
    if (!password || password.length < 8 || password.length > 16) {
        return { 
            isValid: false, 
            message: 'Password must be between 8 and 16 characters long.' 
        };
    }
    
    if (!passwordRegex.test(password)) {
        return {
            isValid: false,
            message: 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character.'
        };
    }
    
    // Check for common weak passwords (add more as needed)
    const commonPasswords = ['password', '12345678', 'qwerty123', 'letmein', 'welcome123'];
    if (commonPasswords.includes(password.toLowerCase())) {
        return {
            isValid: false,
            message: 'This password is too common. Please choose a stronger password.'
        };
    }
    
    return { isValid: true, message: 'Password is valid.' };
};

export const createUser = async (req: Request, res: Response) => {
    try {
        const { name, email, password } = req.body;
        if (!name || !email || !password) {
            return res.status(400).json({ 
                success: false,
                message: "Name, email, and password are required" 
            });
        }

        const lowerCaseEmail = email.toLowerCase();
        
        // Email format validation
        if (!emailRegex.test(lowerCaseEmail)) {
            return res.status(400).json({ 
                success: false,
                message: "Invalid email format" 
            });
        }

        // Name validation: only allow letters, numbers, and spaces
        const nameRegex = /^[a-zA-Z0-9 ]+$/;
        if (!nameRegex.test(name)) {
            res.status(400).json({ message: "Name must not contain special characters" }); return;
        }
        // Password validation
        const passwordValidation = validatePassword(password);
        if (!passwordValidation.isValid) {
            res.status(400).json({ message: passwordValidation.message });
            return;
        }

        // Password validation
        if (password.length < 8 || password.length > 16) {
            return res.status(400).json({ 
                success: false,
                message: "Password must be between 8 and 16 characters" 
            });
        }

        // Check for existing user
        const existingUser = await findUserByEmail(lowerCaseEmail);
        if (existingUser) {
            // If user exists but is not verified, allow restarting the signup process
            if (!existingUser.isVerified) {
                // Delete the existing unverified user to allow fresh signup
                await User.deleteOne({ _id: existingUser._id });
                // Continue with the new user creation
            } else {
                // For verified users, check for pending invites
                const inviteData = await ProjectUserModel.find({ 
                    userId: existingUser._id, 
                    status: 'pending' 
                });
                
                if (inviteData && inviteData.length > 0) {
                    return res.status(400).json({ 
                        success: false,
                        message: "Your invite is in pending state. Please check your email or use the 'Forgot Password' option to access your account." 
                    });
                }
                
                // If user is fully verified and has no pending invites
                return res.status(400).json({ 
                    success: false,
                    message: "An account with this email already exists. Please log in or use 'Forgot Password' if you can't access your account." 
                });
                return;
            }
            
            // If user is verified but has pending invites
            const inviteData = await ProjectUserModel.find({ userId: existingUser._id, status: 'pending' });
            if (inviteData) {
            res.status(400).json({ message: "Account already exists with this email. Please login or use Forgot Password to recover your account." }); return
            }
        }

        // Generate OTP and expiry
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 mins validity.

        // Generate email content
        const emailContent = generateVerificationEmail(name, otp);

        // Create new user with otp
        const hashedPassword = await bcrypt.hash(password, 10);
        const userData = {
            name,
            email: lowerCaseEmail,
            password: hashedPassword,
            isVerified: false,
            otp,
            otpExpires,
        };

        const savedUser = await saveUser(userData);

         const userResponse = {
            _id: savedUser._id,
            name: savedUser.name,
            email: savedUser.email,
            isVerified: savedUser.isVerified,
            integrations: savedUser.integrations,
            isOnboardingTourCompleted: savedUser.isOnboardingTourCompleted,
            isOnboarded: savedUser.isOnboarded,
            currentProjectId: savedUser.currentProjectId,
            isDeleted: savedUser.isDeleted,
            createdAt: savedUser.createdAt,
            updatedAt: savedUser.updatedAt,
        };

        await sendEmail({
            to: lowerCaseEmail,
            subject: emailContent.subject,
            text: emailContent.text,
            html: emailContent.html,
        });

        res.status(201).json({ message: "User created successfully", user: userResponse }); return
    } catch (error: any) {
        console.error('Error creating user:', error);
        res.status(500).json({ message: "Server Error", error: error.message }); return
    }
};

export const verifyEmail = async (req: Request, res: Response) => {
    try {
        const { email, otp } = req.body;

        // Verify OTP
        const otpVerification = await verifyOtp(email, otp);
        
        if (!otpVerification.success) {
            return res.status(400).json({ 
                success: false,
                message: otpVerification.message || 'Invalid or expired OTP' 
            });
        }

        // Update user verification status and clear OTP data
        const user = await User.findOneAndUpdate(
            { email },
            { 
                isVerified: true,
                $unset: { 
                    otp: 1, 
                    otpExpires: 1,
                    otpLockedUntil: 1 
                },
                $set: { otpAttempts: 0 }
            },
            { new: true }
        );

        if (!user) {
            return res.status(404).json({ 
                success: false,
                message: 'User not found' 
            });
        }

        return res.status(200).json({ 
            success: true,
            message: 'Email verified successfully' 
        });
    } catch (error) {
        console.error('Verification error:', error);
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
        return res.status(500).json({ 
            success: false,
            message: 'Internal server error',
            error: errorMessage
        });
    }
};

export const resendOtp = async (req: Request, res: Response) => {
    try {
        const { email } = req.body;

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ 
                success: false,
                message: 'User not found' 
            });
        }

        if (user.isVerified) {
            return res.status(400).json({ 
                success: false,
                message: 'Email is already verified' 
            });
        }

        // Check if account is locked before allowing OTP resend
        const lockStatus = await isAccountLocked(email);
        if (lockStatus.locked) {
            return res.status(400).json({ 
                success: false,
                message: lockStatus.message 
            });
        }

        // Generate and send new OTP
        const otpResult = await createOtp(email);
        
        if (!otpResult.success) {
            return res.status(400).json({ 
                success: false,
                message: otpResult.message || 'Failed to generate OTP' 
            });
        }

        // Get the OTP from the user record (since createOtp saves it)
        const updatedUser = await User.findOne({ email });
        if (!updatedUser || !updatedUser.otp) {
            return res.status(500).json({ 
                success: false,
                message: 'Failed to generate OTP' 
            });
        }

        await sendVerificationEmail(email, updatedUser.otp);

        return res.status(200).json({ 
            success: true,
            message: 'New OTP sent successfully' 
        });
    } catch (error) {
        console.error('Resend OTP error:', error);
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
        return res.status(500).json({ 
            success: false,
            message: 'Internal server error',
            error: errorMessage
        });
    }
};

// Note: loginUser function has been moved to auth.controller.ts

/**
 * Get user by ID
 * Only allows users to access their own data unless they are an admin
 */
export const getUserById = async (req: Request, res: Response) => {
    try {
        const requestedUserId = req.params.id;
        const user = await findOne({ _id: requestedUserId });
        
        if (!user) {
            return res.status(404).json({ 
                success: false,
                message: 'User not found' 
            });
        }

        // Remove sensitive data before sending the response
        const { password, refreshToken, ...safeUserData } = user.toObject();

        return res.status(200).json({ 
            success: true,
            data: safeUserData 
        });
    } catch (error: any) {
        console.error('Error in getUserById:', error);
        return res.status(500).json({ 
            success: false,
            message: 'An error occurred while fetching user data',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

export const resetUserPassword = async (req: Request, res: Response) => {
    try {
        // const userId = req.user?.id;
        const { userId } = req.params;
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            res.status(400).json({
                success: false,
                message: 'Current and new passwords are required.',
            }); return;
        }

        // Validate new password strength
        const passwordValidation = validatePassword(newPassword);
        if (!passwordValidation.isValid) {
            return res.status(400).json({
                success: false,
                message: passwordValidation.message,
            });
        }

        // Prevent reusing the same password
        if (currentPassword === newPassword) {
            return res.status(400).json({
                success: false,
                message: 'New password must be different from the current password.',
            });
        }

        const user = await User.findById(userId).select('+password');

        if (!user) {
            res.status(404).json({
                success: false,
                message: 'User not found.',
            }); return;
        }

        const isMatch = await bcrypt.compare(currentPassword, user.password);

        if (!isMatch) {
            res.status(401).json({
                success: false,
                message: 'Current password is incorrect.',
            }); return;
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);
        user.password = hashedPassword;

        await user.save();

        res.status(200).json({
            success: true,
            message: 'Password reset successful.',
        }); return;
    } catch (error) {
        console.error('Reset password error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while resetting password.',
        }); return;
    }
};

export const forgotPassword = async (req: Request, res: Response) => {
    try {
        const { email } = req.body;

        // Always return success message to prevent user enumeration
        const response = {
            success: true,
            message: "If an account with that email exists and is verified, a password reset link has been sent."
        };

        const user = await User.findOne({ email });
        
        // Only proceed with password reset if user exists and is verified
        if (user && user.isVerified) {
            const token = crypto.randomBytes(32).toString("hex");
            const tokenExpiry = new Date(Date.now() + 1000 * 60 * 15); // 15 minutes

            user.resetPasswordToken = token;
            user.resetPasswordExpires = tokenExpiry;
            await user.save();

            const resetLink = `${FRONTEND_URL}/reset-password?token=${token}`;
            const html = resetPasswordTemplate(resetLink);
            
            // Send email in the background, don't wait for it to complete
            sendEmail({
                to: user.email,
                subject: "Reset Your Password",
                text: `You requested a password reset. Click the link below to reset your password:\n\n${resetLink}\n\nIf you didn't request this, please ignore this email.`,
                html
            }).catch(error => {
                console.error('Failed to send password reset email:', error);
            });
        }
        // No action for unverified users - they won't receive any email

        res.status(200).json(response);
        return;
    } catch (error) {
        console.error("Error in forgot password:", error);
        res.status(500).json({ success: false, message: "Server error" }); return;
    }
};

export const resetPassword = async (req: Request, res: Response) => {
    try {
        const { token, newPassword } = req.body;

        const user = await User.findOne({
            resetPasswordToken: token,
            resetPasswordExpires: { $gt: new Date() }, // not expired
        });

        if (!user) {
            res.status(400).json({ success: false, message: "Invalid or expired token." }); 
            return;
        }

        // Check if the user's email is verified
        if (!user.isVerified) {
            // Clear the reset token since it's being used by an unverified account
            user.resetPasswordToken = undefined;
            user.resetPasswordExpires = undefined;
            await user.save();
            
            res.status(403).json({ 
                success: false, 
                message: "Please verify your email before resetting your password." 
            });
            return;
        }

        // Check if new password is the same as current password
        const isSamePassword = await bcrypt.compare(newPassword, user.password);
        if (isSamePassword) {
            res.status(400).json({ 
                success: false, 
                message: "New password cannot be the same as your current password." 
            });
            return;
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);
        user.password = hashedPassword;

        // Clear the reset token fields
        user.resetPasswordToken = undefined;
        user.resetPasswordExpires = undefined;

        await user.save();

        res.status(200).json({ success: true, message: "Password reset successfully." }); 
        return;
    } catch (error) {
        console.error("Error in reset password:", error);
        res.status(500).json({ success: false, message: "Server error" }); return;
    }
};

export const updateUserProfile = async (req: Request, res: Response) => {
    const { userId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
        return res.status(400).json({ success: false, message: 'Invalid user ID' });
    }

    const { name, avatar, primaryRole } = req.body;

    try {
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        // Update fields
        if (name) user.name = name;
        if (avatar) user.avatar = avatar;
        if (primaryRole) user.primaryRole = primaryRole;

        await user.save();

        // Remove password from response
        const userObject = user.toObject ? user.toObject() : user;
        const { password,resetPasswordToken,
            resetPasswordExpires, ...userWithoutPassword } = userObject;

        res.status(200).json({ success: true, message: 'Profile updated', user: userWithoutPassword }); return;
    } catch (error) {
        console.error('Update Profile Error:', error);
        return res.status(500).json({ success: false, message: 'Server error' });
    }
};


//figma key storing
export const updateFigmaKeysByUserId = async (req: Request, res: Response) => {
    try {
        const { userId } = req.params;
        const { token, name } = req.body as { token: string, name: string };

        if (!token) {
            return res.status(400).json({ message: 'Figma token is required' });
        }
        if (!userId) {
            return res.status(400).json({ message: 'userId is required' });
        }
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        const existingTokenIndex = user.figmaAccessTokens.findIndex(
            (t: IFigmaAccessToken) => t.token === token
        );
        if (existingTokenIndex !== -1) {
            // Update existing token using Mongoose document methods
            user.figmaAccessTokens[existingTokenIndex].set({
                token,
                name: name || user.figmaAccessTokens[existingTokenIndex].name
            });
        } else {
            const newToken = {
                token,
                name: name || `Figma Token ${user.figmaAccessTokens.length + 1}`,
                createdAt: new Date()
            };

            // This properly handles the Document creation
            user.figmaAccessTokens.push(newToken as IFigmaAccessToken);
        }
        await user.save();

        return res.status(200).json({ 
            success: true,
            message: 'Figma keys updated successfully', 
            figmaAccessTokens: user.figmaAccessTokens 
        });
    } catch (error: any) {
        console.error('Error updating Figma keys:', error);
        return res.status(500).json({ 
            success: false,
            message: 'Server Error', 
            error: error.message 
        });
    }
};

export const updateUserPersonalization = async (req: Request, res: Response) => {
    try {
        const userId = req.params.userId;
        const {
            primaryRole,
            testingFocus,
            integrations,
            referralSource,
            isOnboarded,
            isOnboardingTourCompleted,
        } = req.body;

        const updatedUser = await User.findByIdAndUpdate(
            userId,
            {
                primaryRole,
                testingFocus,
                integrations,
                referralSource,
                isOnboarded,
                isOnboardingTourCompleted,
            },
            { new: true } // returns updated document
        );

        if (!updatedUser) {
            return res.status(404).json({ message: "User not found" });
        }

        // Sanitize the output
        const { password, refreshToken, ...safeUserData } = updatedUser.toObject();

        return res.status(200).json({
            success: true,
            message: "Personalization updated successfully",
            user: safeUserData,
        });
    } catch (error) {
        console.error('Error updating personalization:', error);
        return res.status(500).json({ 
            success: false,
            message: "Something went wrong", 
            error: (error as Error).message 
        });
    }
};

/**
 * Get the current authenticated user's profile
 * Uses the user ID from the JWT token
 */
export const getAuthenticatedUser = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user?.id;
        if (!userId) {
            return res.status(401).json({ success: false, message: 'User not authenticated' });
        }

        const user = await User.findById(userId).select('-password -refreshToken');
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        return res.status(200).json({ success: true, data: user });
    } catch (error) {
        console.error('Error fetching authenticated user:', error);
        return res.status(500).json({ success: false, message: 'Internal server error' });
    }
};

/**
 * Update the current authenticated user's profile
 * Uses the user ID from the JWT token, ignoring any user ID in the request
 */
export const updateMyProfile = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user?.id;
        if (!userId) {
            return res.status(401).json({ success: false, message: 'User not authenticated' });
        }

        // Only allow updating specific fields
        const { name, avatar, primaryRole } = req.body;
        const updateData: any = {};
        
        if (name) updateData.name = name;
        if (avatar) updateData.avatar = avatar;
        if (primaryRole) updateData.primaryRole = primaryRole;

        const updatedUser = await User.findByIdAndUpdate(
            userId,
            { $set: updateData },
            { new: true, runValidators: true }
        ).select('-password -refreshToken');

        if (!updatedUser) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        return res.status(200).json({ success: true, data: updatedUser });
    } catch (error) {
        console.error('Error updating user profile:', error);
        return res.status(500).json({ success: false, message: 'Internal server error' });
    }
};

/**
 * Update the current authenticated user's personalization settings
 * Uses the user ID from the JWT token
 */
export const updateMyPersonalization = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user?.id;
        if (!userId) {
            return res.status(401).json({ success: false, message: 'User not authenticated' });
        }

        const { primaryRole, testingFocus, integrations, referralSource, isOnboarded, isOnboardingTourCompleted } = req.body;
        const updateData: any = {};
        
        if (primaryRole !== undefined) updateData.primaryRole = primaryRole;
        if (testingFocus !== undefined) updateData.testingFocus = testingFocus;
        if (integrations !== undefined) updateData.integrations = integrations;
        if (referralSource !== undefined) updateData.referralSource = referralSource;
        if (isOnboarded !== undefined) updateData.isOnboarded = isOnboarded;
        if (isOnboardingTourCompleted !== undefined) updateData.isOnboardingTourCompleted = isOnboardingTourCompleted;

        const updatedUser = await User.findByIdAndUpdate(
            userId,
            { $set: updateData },
            { new: true, runValidators: true }
        ).select('-password -refreshToken');

        if (!updatedUser) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        return res.status(200).json({ success: true, data: updatedUser });
    } catch (error) {
        console.error('Error updating user personalization:', error);
        return res.status(500).json({ success: false, message: 'Internal server error' });
    }
};

// getAuthenticatedUser function is already defined above

export const softDeleteUser = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.params.userId;

        // Validate userId format
        if (!Types.ObjectId.isValid(userId)) {
            res.status(400).json({
                success: false,
                message: 'Invalid user ID format'
            });
            return;
        }

        // Verify user exists and is not already deleted
        const user = await User.findById(userId);
        if (!user) {
            res.status(404).json({ 
                success: false,
                message: 'User not found' 
            });
            return;
        }

        if (user.isDeleted) {
            res.status(400).json({ 
                success: false,
                message: 'This account has already been deleted' 
            });
            return;
        }

        // Remove user from all projects (delete project memberships/invites)
        await ProjectUserModel.deleteMany({ userId: userId });

        // Soft delete the user
        user.set({
            isDeleted: true,
            email: `deleted-${Date.now()}-${user.email}`, // Anonymize email
            isActive: false,
            deletedAt: new Date(),
            refreshToken: undefined,
            otp: undefined,
            otpExpires: undefined,
            passwordResetToken: undefined,
            passwordResetExpires: undefined,
            resetPasswordToken: undefined,
            resetPasswordExpires: undefined
        });
        
        await user.save();

        // Clear the auth cookies
        res.clearCookie('token');
        res.clearCookie('refreshToken');

        res.status(200).json({ 
            success: true,
            message: 'Your account has been successfully deleted' 
        });

    } catch (error) {
        console.error('Account deletion error:', error);
        res.status(500).json({ 
            success: false,
            message: 'An error occurred while deleting your account. Please try again later.' 
        });
    }
};