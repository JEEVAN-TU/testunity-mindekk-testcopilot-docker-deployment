import axios from 'axios';

const PAYPAL_CLIENT = process.env.PAYPAL_CLIENT_ID!;
const PAYPAL_SECRET = process.env.PAYPAL_CLIENT_SECRET!;
// const PAYPAL_API = 'https://api-m.sandbox.paypal.com'; // change to live for production
const PAYPAL_API = 'https://api-m.paypal.com'; // change to live for production

export const createPayPalOrder = async () => {
  try {
    // Encode credentials for Basic Auth
    const auth = Buffer.from(`${PAYPAL_CLIENT}:${PAYPAL_SECRET}`).toString('base64');

    const { data } = await axios.post(
      `${PAYPAL_API}/v2/checkout/orders`,
      {
        intent: 'CAPTURE',
        purchase_units: [
          {
            amount: {
              currency_code: 'USD',
              value: '1.00', // Ensure this value is valid and available
            },
          },
        ],
        application_context: {
          return_url: 'https://www.copilot.testbuddy.io/success',
          cancel_url: 'https://www.copilot.testbuddy.io/failure',
          // return_url: 'http://localhost:3000/success',
          // cancel_url: 'http://localhost:3000/failure',
          brand_name: 'TestUnity', // ✅ Keep it short, no special chars
          landing_page: 'LOGIN',
          user_action: 'PAY_NOW',
        },
      },
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Basic ${auth}`,
        },
      }
    );

    return data;
  } catch (err: any) {
    // Optional: better error logging
    console.error('PayPal order creation failed:', err.response?.data || err.message);
    throw new Error('Failed to create PayPal order');
  }
};

export const capturePayPalOrder = async (orderId: string) => {
  const auth = Buffer.from(`${PAYPAL_CLIENT}:${PAYPAL_SECRET}`).toString('base64');

  const { data } = await axios.post(
    `${PAYPAL_API}/v2/checkout/orders/${orderId}/capture`,
    {},
    {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${auth}`,
      },
    }
  );

  return data;
};
// export const createPayPalOrder = async () => {
//   const auth = Buffer.from(`${PAYPAL_CLIENT}:${PAYPAL_SECRET}`).toString('base64');

//   const { data } = await axios.post(
//     `${PAYPAL_API}/v2/checkout/orders`,
//     {
//       intent: 'CAPTURE',
//       purchase_units: [
//         {
//           amount: {
//             currency_code: 'USD',
//             value: '100.00',
//           },
//         },
//       ],
//       application_context: {
//         return_url: 'https://develop.dhxxtvpi41vvh.amplifyapp.com/success', // you can use any dummy URL for sandbox
//         cancel_url: 'https://develop.dhxxtvpi41vvh.amplifyapp.com/failure',
//         brand_name: 'Your Brand Name',
//         landing_page: 'LOGIN',
//         user_action: 'PAY_NOW',
//       },
//     },
//     {
//       headers: {
//         'Content-Type': 'application/json',
//         Authorization: `Basic ${auth}`,
//       },
//     }
//   );

//   return data;
// };




// // src/utils/paypal.ts
// import axios from 'axios';

// const PAYPAL_CLIENT = process.env.PAYPAL_CLIENT_ID!;
// const PAYPAL_SECRET = process.env.PAYPAL_SECRET!;
// const PAYPAL_API = 'https://api-m.sandbox.paypal.com'; // change to live for production

// export const createPayPalOrder = async () => {
//   const auth = Buffer.from(`${PAYPAL_CLIENT}:${PAYPAL_SECRET}`).toString('base64');

//   const { data } = await axios.post(
//     `${PAYPAL_API}/v2/checkout/orders`,
//     {
//       intent: 'CAPTURE',
//       purchase_units: [
//         {
//           amount: {
//             currency_code: 'USD',
//             value: '100.00',
//           },
//         },
//       ],
//     },
//     {
//       headers: {
//         'Content-Type': 'application/json',
//         Authorization: `Basic ${auth}`,
//       },
//     }
//   );

//   return data;
// };

// export const capturePayPalOrder = async (orderId: string) => {
//   const auth = Buffer.from(`${PAYPAL_CLIENT}:${PAYPAL_SECRET}`).toString('base64');

//   const { data } = await axios.post(
//     `${PAYPAL_API}/v2/checkout/orders/${orderId}/capture`,
//     {},
//     {
//       headers: {
//         'Content-Type': 'application/json',
//         Authorization: `Basic ${auth}`,
//       },
//     }
//   );

//   return data;
// };
