export const generateVerificationEmail = (name: string, otp: string): { subject: string, html: string, text: string } => {
  return {
    subject: "Verify your email address",
    text: `Hi ${name},\n\nYour verification OTP is: ${otp}\n\nPlease use this OTP to verify your account.`,
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6;">
        <h2>Hello, ${name} 👋</h2>
        <p>Thank you for registering. Please use the OTP below to verify your email address:</p>
        <h3 style="color: #007bff;">${otp}</h3>
        <p>This OTP is valid for a limited time. If you did not request this, please ignore this email.</p>
        <br/>
        <p>Best regards,<br/>Team</p>
      </div>
    `,
  };
};
