import { createPayPalOrder, capturePayPalOrder } from '../../utils/paypalPaymentItegration';
import { Request, Response } from "express";
import websiteUserDetailsModel from '../../models/websiteUserDetails.model';
import { sendEmail } from '../../utils/sendGridMailService';
import { PaypalTransactionModel } from '../../models/paypalTransactions'

export const createUser = async (req: Request, res: Response) => {
    const { name, email } = req.body;

    if (!name || !email) {
        res.status(400).json({ message: "Name and email are required." });
        return;
    }
    try {
        const existingUser = await websiteUserDetailsModel.findOne({ email });
        if (existingUser) {
            res.status(409).json({ message: "Email already exists." });
            return;
        }

        const newUser = new websiteUserDetailsModel({ name, email });
        const savedUser = await newUser.save();

        const adminEmail = 'ranjan@testunity.com';
        // const adminEmail = 'iamshashi321@gmail.com';
        if (savedUser) {
            try {
                await sendEmail({
                    to: adminEmail, // Send to the admin
                    subject: `New User on Waiting List for testbuddy copilot: ${name}`, // Subject for the admin
                    text: `Hi Admin,\n\n${name} has joined the waiting list for test buddy copilot with the email address: ${email}.\n\nRegards,\nYour System`,
                    html: `<p>Hi Admin,</p><p><strong>${name}</strong> has joined the waiting list for test buddy copilot with the email address as <strong>${email}</strong>.</p><p>Regards,<br/>Your System</p>`
                });
                console.log(`Welcome email sent to ${email}`);
            } catch (emailError: any) {
                console.error("Error sending welcome email:", emailError.message);
                // Decide how to handle email sending failures:
                // 1. Log the error and proceed (user is still created)
                // 2. Revert user creation (if email is critical for signup) - more complex with transactions
                // For now, we'll just log and continue, as the user is already saved.
            }
        }
        res.status(201).json({
            success: true,
            message: "You have been added to the waiting list",
        });
    } catch (error: any) {
        console.error("Error creating user:", error.message);
        res.status(500).json({ message: "Server Error", error: error.message });
    }
};

export const getAllUsers = async (req: Request, res: Response) => {
    try {
        const users = await websiteUserDetailsModel.find().sort({ createdAt: -1 });
        res.status(200).json({
            success: true,
            users
        });
    } catch (error: any) {
        console.error("Error fetching users:", error.message);
        res.status(500).json({ message: "Server Error", error: error.message });
    }
};

export const createOrder = async (req: Request, res: Response) => {
    try {
        const order = await createPayPalOrder();
        res.json(order);
    } catch (err) {
        res.status(500).json({ error: 'Failed to create PayPal order', details: err });
    }
};

export const captureOrder = async (req: Request, res: Response) => {
    try {
        const { orderId } = req.body;
        if (!orderId) {
            res.status(400).json({ error: 'Missing orderId' }); return;
        }
        const captured = await capturePayPalOrder(orderId);
        console.log('captured', captured);
        // Extract capture details
        const payer = captured.payer;
        const status = captured.status;
        const purchaseUnits = captured.purchase_units;
        console.log('payer', payer);
        console.log('status', status);
        console.log('purchaseUnits', purchaseUnits);
        const captures = purchaseUnits.flatMap((unit: any) =>
            unit.payments?.captures?.map((cap: any) => ({
                id: cap.id,
                status: cap.status,
                amount: cap.amount,
                final_capture: cap.final_capture,
                create_time: cap.create_time,
                update_time: cap.update_time,
            })) || []
        );

        await PaypalTransactionModel.create({
            orderId,
            status,
            payer,
            purchaseUnits,
            captures,
            raw: captured,
        });
        res.json(captured);
    } catch (err) {
        res.status(500).json({ error: 'Failed to capture PayPal order', details: err });
    }
};

export const redirectToPaypalMe = async (req: Request, res: Response) => {
    const amount = 499;
    const paypalLink = `https://www.paypal.me/ranjankumar077/${amount}`;
    res.json({ paypalLink });
};




// import axios from 'axios';

// const PAYPAL_CLIENT = process.env.PAYPAL_CLIENT_ID!;
// const PAYPAL_SECRET = process.env.PAYPAL_CLIENT_SECRET!;
// const PAYPAL_API = 'https://api-m.sandbox.paypal.com'; // use live URL for production

// const getAuthHeader = (): string => {
//   const base64 = Buffer.from(`${PAYPAL_CLIENT}:${PAYPAL_SECRET}`).toString('base64');
//   return `Basic ${base64}`;
// };
// console.log('paypal client secrete', PAYPAL_CLIENT);
// console.log('paypal client secrete', PAYPAL_SECRET);

// export const createOrder = async (_req: Request, res: Response) => {
//   try {
//     const { data } = await axios.post(
//       `${PAYPAL_API}/v2/checkout/orders`,
//       {
//         intent: 'CAPTURE',
//         purchase_units: [
//           {
//             amount: {
//               currency_code: 'USD',
//               value: '100.00',
//             },
//           },
//         ],
//       },
//       {
//         headers: {
//           'Content-Type': 'application/json',
//           Authorization: getAuthHeader(),
//         },
//       }
//     );

//     res.status(200).json(data);
//   } catch (error) {
//     console.error('PayPal createOrder error:', error);
//     res.status(500).json({ error: 'Failed to create PayPal order' });
//   }
// };

// export const captureOrder = async (req: Request, res: Response) => {
//   try {
//     const { orderId } = req.body;

//     if (!orderId) {
//       res.status(400).json({ error: 'Missing orderId in request body' }); return;
//     }

//     const { data } = await axios.post(
//       `${PAYPAL_API}/v2/checkout/orders/${orderId}/capture`,
//       {},
//       {
//         headers: {
//           'Content-Type': 'application/json',
//           Authorization: getAuthHeader(),
//         },
//       }
//     );

//     res.status(200).json(data);
//   } catch (error) {
//     console.error('PayPal captureOrder error:', error);
//     res.status(500).json({ error: 'Failed to capture PayPal order' });
//   }
// };
