// src/types/paypal-sdk.d.ts
declare module '@paypal/checkout-server-sdk' {
  export namespace core {
    class PayPalHttpClient {
      constructor(environment: PayPalEnvironment);
      execute<T>(request: PayPalRequest<T>): Promise<PayPalResponse<T>>;
    }

    interface PayPalEnvironment {
      clientId: string;
      clientSecret: string;
    }

    class LiveEnvironment implements PayPalEnvironment {
      constructor(clientId: string, clientSecret: string);
    }

    class SandboxEnvironment implements PayPalEnvironment {
      constructor(clientId: string, clientSecret: string);
    }

    interface PayPalRequest<T> {
      path: string;
      verb: string;
      body: any;
      headers: Record<string, string>;
    }

    interface PayPalResponse<T> {
      statusCode: number;
      result: T;
      headers: Record<string, string>;
    }
  }

  export namespace orders {
    class OrdersCreateRequest {
      prefer(prefer: string): void;
      requestBody(body: any): void;
    }

    class OrdersCaptureRequest {
      constructor(orderId: string);
      requestBody(body: any): void;
    }
  }

  export namespace notifications {
    class WebhooksVerifySignatureRequest {
      requestBody(body: {
        auth_algo: string;
        cert_url: string;
        transmission_id: string;
        transmission_sig: string;
        transmission_time: string;
        webhook_id: string;
        webhook_event: any;
      }): void;
    }
  }
}