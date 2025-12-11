// export const generateNewUserInviteEmail = (
//   email: string,
//   projectTitle: string,
//   password: string,
//   projectId: string,
//   userId: string,
//   role: string,
//   frontendUrl: string
// ) => {
//   const link = `${frontendUrl}/invite-accept?projectId=${projectId}&userId=${userId}&role=${role}`;
//   return {
//     subject: `You've been invited to join ${projectTitle}`,
//     text: `Welcome! You've been invited to join the project "${projectTitle}".
// Your login email: ${email}
// Temporary password: ${password}
// Click the link to accept the invite: ${link}`
//   };
// };
export const generateNewUserInviteEmail = (
  email: string,
  projectTitle: string,
  password: string,
  projectId: string,
  userId: string,
  role: string,
  frontendUrl: string
) => {
  const link = `${frontendUrl}/invite-accept?projectId=${projectId}&userId=${userId}&role=${role}`;
  return {
    subject: `You've been invited to join ${projectTitle}`,
    text: `Welcome! You've been invited to join the project "${projectTitle}".
Your login email: ${email}
Temporary password: ${password}
Click the link to accept the invite: ${link}`,

    html: `
      <p>Welcome! You've been invited to join the project "<strong>${projectTitle}</strong>".</p>
      <p><strong>Your login email:</strong> ${email}</p>
      <p><strong>Temporary password:</strong> ${password}</p>
      <p>Click the link below to accept the invite:</p>
      <p><a href="${link}" style="color: #1a73e8;">Accept Invite</a></p>
    `
  };
};


export const generateExistingUserInviteEmail = (
  name: string,
  email: string,
  projectTitle: string,
  projectId: string,
  userId: string,
  role: string,
  frontendUrl: string
) => {
  const link = `${frontendUrl}/invite-accept?projectId=${projectId}&userId=${userId}&role=${role}`;
  return {
    subject: `You're invited to ${projectTitle}`,
    text: `Hello ${name}, you've been invited to the project "${projectTitle}".
Click the link to join: ${link}`,
    html: `
      <p>Hello ${name},</p>
      <p>You've been invited to the project "<strong>${projectTitle}</strong>".</p>
      <p>Click the button below to accept the invitation:</p>
      <p><a href="${link}" style="display: inline-block; padding: 10px 20px; background-color: #1a73e8; color: white; text-decoration: none; border-radius: 4px; font-weight: bold;">Accept Invitation</a></p>
      <p>Or copy and paste this link into your browser:</p>
      <p><a href="${link}" style="color: #1a73e8;">${link}</a></p>
    `
  };
};
