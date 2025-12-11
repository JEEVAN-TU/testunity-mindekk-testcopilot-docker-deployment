export const resetPasswordTemplate = (resetLink: string): string => `
  <h2>Reset Your Password</h2>
  <p>Click the link to reset your password for testbuddy copilot:</p>
  <a href="${resetLink}" target="_blank">${resetLink}</a>
  <p>If you didn’t request this, ignore this email.</p>
`;
