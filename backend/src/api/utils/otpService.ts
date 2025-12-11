import User from '../models/user.model';

const MAX_OTP_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;
const OTP_EXPIRY_MINUTES = 10; // OTP validity duration in minutes

const generateOtp = (): string => {
    return Math.floor(100000 + Math.random() * 900000).toString(); // 6-digit OTP
};

export const isAccountLocked = async (email: string): Promise<{ locked: boolean; message?: string }> => {
    const user = await User.findOne({ email });
    
    if (!user) {
        return { locked: false };
    }

    // Check if account is locked
    if (user.otpLockedUntil && user.otpLockedUntil > new Date()) {
        const remainingMinutes = Math.ceil((user.otpLockedUntil.getTime() - Date.now()) / (1000 * 60));
        return { 
            locked: true, 
            message: `Too many failed attempts. Please try again after ${remainingMinutes} minutes or request a new OTP.` 
        };
    }
    
    // Reset lock if it has expired
    if (user.otpLockedUntil && user.otpLockedUntil <= new Date()) {
        await User.updateOne(
            { email },
            { 
                $set: { otpAttempts: 0 },
                $unset: { otpLockedUntil: 1 }
            }
        );
    }
    
    return { locked: false };
};

export const createOtp = async (email: string): Promise<{ success: boolean; message?: string }> => {
    // Check if account is locked before allowing OTP generation
    const lockStatus = await isAccountLocked(email);
    if (lockStatus.locked) {
        return { success: false, message: lockStatus.message };
    }

    const otp = generateOtp();
    const otpExpires = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000); // 10 minutes from now

    await User.findOneAndUpdate(
        { email },
        { 
            otp, 
            otpExpires,
            $inc: { otpAttempts: 0 } // Initialize if not exists, otherwise keep current value
        },
        { upsert: false }
    );

    return { success: true };
};

export const verifyOtp = async (email: string, otp: string): Promise<{ success: boolean; message?: string }> => {
    // Check if account is locked
    const lockStatus = await isAccountLocked(email);
    if (lockStatus.locked) {
        return { success: false, message: lockStatus.message };
    }

    const user = await User.findOne({ email });
    if (!user) {
        return { success: false, message: 'User not found' };
    }

    // Check if OTP is expired first
    if (user.otpExpires && user.otpExpires <= new Date()) {
        // Clear expired OTP
        await User.findOneAndUpdate(
            { email },
            { 
                $unset: { 
                    otp: 1, 
                    otpExpires: 1
                },
                $inc: { otpAttempts: 1 }
            }
        );
        return { 
            success: false, 
            message: 'OTP has expired. Please request a new one.' 
        };
    }

    // Check if OTP matches
    const currentAttempts = user.otpAttempts || 0;
    if (user.otp !== otp) {
        // Increment failed attempts
        const updatedUser = await User.findOneAndUpdate(
            { email },
            { 
                $inc: { otpAttempts: 1 },
                ...(currentAttempts + 1 >= MAX_OTP_ATTEMPTS ? {
                    otpLockedUntil: new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000)
                } : {})
            },
            { new: true }
        );

        // Use the updated attempts or fallback to currentAttempts + 1 if not available
        const updatedAttempts = (updatedUser?.otpAttempts !== undefined) 
            ? updatedUser.otpAttempts 
            : currentAttempts + 1;
            
        const remainingAttempts = Math.max(0, MAX_OTP_ATTEMPTS - updatedAttempts);
        
        if (updatedAttempts >= MAX_OTP_ATTEMPTS) {
            return { 
                success: false, 
                message: `Too many failed attempts. Please try again after ${LOCKOUT_MINUTES} minutes or request a new OTP.` 
            };
        }

        return { 
            success: false, 
            message: `Invalid or expired OTP. ${remainingAttempts} ${remainingAttempts === 1 ? 'attempt' : 'attempts'} remaining.` 
        };
    }

    // Reset OTP attempts and clear OTP data on successful verification
    await User.findOneAndUpdate(
        { email },
        { 
            $unset: { 
                otp: 1, 
                otpExpires: 1,
                otpLockedUntil: 1
            },
            $set: { otpAttempts: 0 }
        }
    );

    return { success: true };
};