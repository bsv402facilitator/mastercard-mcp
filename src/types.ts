export interface MastercardConfig {
  consumerKey: string;
  keystorePath: string;
  keystorePassword: string;
  apiBaseUrl: string;
  encryptionCertPath: string;
}

export interface CardData {
  accountNumber: string;
  expiryMonth: string;
  expiryYear: string;
  securityCode: string;
}

export interface TokenizationRequest {
  cardNumber: string;
  expiryMonth: string;
  expiryYear: string;
  cvv: string;
  amount?: number;
  currency?: string;
}

export interface TokenizationResponse {
  tokenUniqueReference: string;
  networkToken: string;
  tokenExpiry: {
    month: string;
    year: string;
  };
  cryptogram: string;
  eci: string;
  paymentAccountReference: string;
  status: string;
}

export interface EncryptedPayload {
  encryptedData: {
    accountNumber: string;
    securityCode: string;
  };
  publicKeyFingerprint: string;
  encryptedKey: string;
  oaepHashingAlgorithm: string;
  iv: string;
}
