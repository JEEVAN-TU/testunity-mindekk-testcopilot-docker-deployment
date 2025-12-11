// src/models/Transaction.ts
import mongoose, { Schema, Document } from 'mongoose';

interface PayPalPayer {
  email_address?: string;
  name?: {
    given_name?: string;
    surname?: string;
  };
  payer_id?: string;
  address?: {
    country_code?: string;
  };
}

interface CaptureAmount {
  currency_code: string;
  value: string;
}

interface CaptureDetails {
  id: string;
  status: string;
  amount: CaptureAmount;
  final_capture: boolean;
  create_time: string;
  update_time: string;
}

export interface ITransaction extends Document {
  orderId: string;
  status: string;
  payer: PayPalPayer;
  purchaseUnits: any[];
  captures: CaptureDetails[];
  raw: any;
}

const PaypalTransactionSchema: Schema = new Schema(
  {
    orderId: { type: String, required: true },
    status: { type: String, required: true },
    payer: {
      email_address: String,
      name: {
        given_name: String,
        surname: String,
      },
      payer_id: String,
      address: {
        country_code: String,
      },
    },
    purchaseUnits: { type: Array },
    captures: [
      {
        id: String,
        status: String,
        amount: {
          currency_code: String,
          value: String,
        },
        final_capture: Boolean,
        create_time: String,
        update_time: String,
      },
    ],
    raw: { type: Object }, // full response backup
  },
  { timestamps: true }
);

export const PaypalTransactionModel = mongoose.model<ITransaction>('PaypalTransaction', PaypalTransactionSchema);
