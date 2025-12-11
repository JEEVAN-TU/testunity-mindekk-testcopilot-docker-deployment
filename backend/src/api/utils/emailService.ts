import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// const transporter = nodemailer.createTransport({
//   host: 'smtp.office365.com',
//   port: 587, // Typically 587 for TLS or 465 for SSL
//   secure: false, // true for 465, false for other ports
//   auth: {
//       user: 'shashi.kumar@testunity.com', // Your email
//       pass: 'Iamshashi321@' // Your email password or app-specific password
//   },
//   tls: {
//       rejectUnauthorized: false // Only if you're having certificate issues
//   }
// });


export const sendVerificationEmail = async (email: string, otp: string) => {
  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: email,
    subject: 'Email Verification OTP',
    text: `Your OTP for email verification is: ${otp}. It will expire in 5 minutes.`,
    html: `<p>Your OTP for email verification is: <strong>${otp}</strong>. It will expire in 5 minutes.</p>`,
  };

  await transporter.sendMail(mailOptions);
};


// import { SESClient, SendEmailCommand } from '@aws-sdk/client-ses';

// // Configure AWS SES
// const sesClient = new SESClient({
//   region: process.env.AWS_REGION || 'us-west-1',
//   credentials: {
//     accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
//     secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
//   },
// });


// export const sendVerificationEmail = async (email: string, otp: string): Promise<void> => {
//   const params = {
//     Destination: {
//       ToAddresses: [email],
//     },
//     Message: {
//       Body: {
//         Html: {
//           Charset: 'UTF-8',
//           Data: `
//             <div>
//               <h2>Email Verification</h2>
//               <p>Your OTP code is:</p>
//               <h3>${otp}</h3>
//               <p>This code will expire in 5 minutes.</p>
//               <p>If you didn't request this, please ignore this email.</p>
//             </div>
//           `,
//         },
//         Text: {
//           Charset: 'UTF-8',
//           Data: `Your OTP for email verification is: ${otp}. It will expire in 5 minutes.`,
//         },
//       },
//       Subject: {
//         Charset: 'UTF-8',
//         Data: 'Email Verification OTP',
//       },
//     },
//     Source: process.env.SES_FROM_EMAIL!,
//   };

//   try {
//     await sesClient.send(new SendEmailCommand(params));
//     console.log(`OTP email sent to ${email}`);
//   } catch (error) {
//     console.error('Error sending email:', error);
//     throw new Error('Failed to send verification email');
//   }
// };