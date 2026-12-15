export type PaymentCollectionRequest = {
  orderReference: string;
  amountMinor: string;
  currency: "NGN";
  idempotencyKey: string;
  returnUrl: string;
};

export type PaymentCollectionSession = {
  providerReference: string;
  redirectUrl: string;
};

export type VerifiedPayment = {
  providerReference: string;
  amountMinor: string;
  currency: "NGN";
  paid: boolean;
};

export interface PaymentProvider {
  createCollection(request: PaymentCollectionRequest): Promise<PaymentCollectionSession>;
  verifyCollection(providerReference: string): Promise<VerifiedPayment>;
  verifyWebhook(rawBody: Uint8Array, signature: string): Promise<VerifiedPayment>;
  createPayout(input: {
    amountMinor: string;
    currency: "NGN";
    idempotencyKey: string;
    recipientReference: string;
  }): Promise<{ providerReference: string }>;
}

export class PaymentProviderUnavailableError extends Error {
  constructor() {
    super("Payment processing is disabled until provider documentation, onboarding and marketplace approval are verified.");
    this.name = "PaymentProviderUnavailableError";
  }
}

export function requirePaymentProvider(): PaymentProvider {
  throw new PaymentProviderUnavailableError();
}
