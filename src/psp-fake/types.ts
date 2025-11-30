export interface AuthorizationRequest {
  networkToken: string;
  cryptogram: string;
  eci: string;
  tokenExpiry: {
    month: string;
    year: string;
  };
  amount: number;
  currency: string;
  orderId: string;
  merchantId?: string;
}

export interface AuthorizationResponse {
  status: 'AUTHORIZED' | 'DECLINED' | 'ERROR';
  pspReference: string;
  authorizationCode?: string;
  issuerResponseCode: string;
  issuerResponseMessage: string;
  avsResult?: string;
  cvvResult?: string;
  timestamp: string;
  amount: number;
  currency: string;
  orderId: string;
}

export interface CaptureRequest {
  pspReference: string;
  amount?: number;
  currency?: string;
}

export interface CaptureResponse {
  status: 'CAPTURED' | 'FAILED';
  pspReference: string;
  captureReference: string;
  amount: number;
  currency: string;
  timestamp: string;
}

export interface RefundRequest {
  pspReference: string;
  amount?: number;
  currency?: string;
  reason?: string;
}

export interface RefundResponse {
  status: 'REFUNDED' | 'FAILED';
  pspReference: string;
  refundReference: string;
  amount: number;
  currency: string;
  timestamp: string;
}

export interface Transaction {
  pspReference: string;
  orderId: string;
  type: 'AUTHORIZATION' | 'CAPTURE' | 'REFUND';
  status: string;
  amount: number;
  currency: string;
  networkToken: string;
  timestamp: string;
  authorizationCode?: string;
  issuerResponseCode: string;
  // Campos BSV
  bsvDestinationAddress?: string;
  bsvTxId?: string;
  bsvAmount?: number;
  bsvExchangeRate?: number;
  bsvStatus?: 'PENDING' | 'SENT' | 'FAILED';
  bsvTimestamp?: string;
  bsvFee?: number;
  bsvError?: string;
}

export type IssuerResponseCode =
  | '00'  // Approved
  | '05'  // Do not honor
  | '14'  // Invalid card
  | '51'  // Insufficient funds
  | '54'  // Expired card
  | '57'  // Transaction not permitted
  | '61'  // Exceeds withdrawal limit
  | '91'  // Issuer unavailable
  | '96'; // System error
