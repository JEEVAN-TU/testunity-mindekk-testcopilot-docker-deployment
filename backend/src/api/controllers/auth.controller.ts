import { Request, Response } from "express";
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { findUserByEmailForLogin } from "../services/user.service";

if (!process.env.ACCESS_TOKEN_SECRET) {
    throw new Error("ACCESS_TOKEN_SECRET is not defined in .env");
}

const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET as string;

export const loginUser = async (req: Request, res: Response) => {
    try {
        console.log('Login request received:', { email: req.body.email });
        const { email, password } = req.body;

        // Input validation
        if (!email || !password) {
            console.log('Missing email or password');
            return res.status(400).json({ 
                success: false,
                message: "Email and password are required" 
            });
        }

        try {
            // Find user by email
            const user = await findUserByEmailForLogin(email.toLowerCase());
            
            if (!user) {
                console.log('User not found:', email);
                return res.status(401).json({ 
                    success: false,
                    message: "Invalid email or password" 
                });
            }

            // Check if user is verified (handling both object and boolean types)
            const isVerified = typeof user.isVerified === 'boolean' 
                ? user.isVerified 
                : user.isVerified?.valueOf();
                
            if (isVerified === false) {
                console.log('Email not verified for user:', email);
                return res.status(403).json({ 
                    success: false,
                    message: "Please verify your email before logging in" 
                });
            }

            // Check if user has a password set (for OAuth users)
            if (!user.password) {
                console.log('No password set for user (OAuth user):', email);
                return res.status(400).json({ 
                    success: false,
                    message: "Password login not available. Please use OAuth to log in." 
                });
            }

            // Verify password
            const isPasswordValid = await bcrypt.compare(password, user.password);
            if (!isPasswordValid) {
                console.log('Invalid password for user:', email);
                return res.status(401).json({ 
                    success: false,
                    message: "Invalid email or password" 
                });
            }

            // Generate JWT token with type
            const accessToken = jwt.sign(
                { 
                    userId: user._id, 
                    email: user.email,
                    type: 'access'  // Add token type
                },
                ACCESS_TOKEN_SECRET,
                { expiresIn: '30d' }
            );

            // Prepare user data for response
            const userData = user.toObject ? user.toObject() : user;
            const { password: _, ...userWithoutPassword } = userData;

            console.log('Login successful for user:', email);
            return res.status(200).json({
                success: true,
                message: "Login successful",
                accessToken: `Bearer ${accessToken}`,  // Include Bearer prefix
                user: userWithoutPassword
            });

        } catch (dbError: any) {
            console.error('Database error during login:', dbError);
            throw new Error(`Database error: ${dbError.message}`);
        }

    } catch (error: any) {
        console.error('Error during login:', {
            message: error.message,
            stack: error.stack,
            requestBody: { email: req.body?.email }
        });
        return res.status(500).json({ 
            success: false,
            message: "An error occurred during login",
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};
