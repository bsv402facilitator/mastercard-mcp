import { AuthorizationRequest, IssuerResponseCode } from './types.js';

export interface AuthorizationDecision {
  approved: boolean;
  responseCode: IssuerResponseCode;
  responseMessage: string;
  authorizationCode?: string;
}

export class AuthorizationEngine {
  private generateAuthCode(): string {
    return 'A' + Math.random().toString(36).substring(2, 8).toUpperCase();
  }

  decide(request: AuthorizationRequest): AuthorizationDecision {
    const { networkToken, amount, tokenExpiry } = request;
    const lastDigit = parseInt(networkToken.slice(-1), 10);
    const lastTwoDigits = parseInt(networkToken.slice(-2), 10);

    if (!this.isCardValid(tokenExpiry)) {
      return {
        approved: false,
        responseCode: '54',
        responseMessage: 'Expired card',
      };
    }

    if (lastDigit === 0) {
      return {
        approved: false,
        responseCode: '14',
        responseMessage: 'Invalid card number',
      };
    }

    if (lastDigit === 1) {
      return {
        approved: false,
        responseCode: '05',
        responseMessage: 'Do not honor',
      };
    }

    if (lastDigit === 2) {
      return {
        approved: false,
        responseCode: '91',
        responseMessage: 'Issuer or switch inoperative',
      };
    }

    if (amount > 10000) {
      return {
        approved: false,
        responseCode: '61',
        responseMessage: 'Exceeds withdrawal amount limit',
      };
    }

    if (amount > 5000 && lastTwoDigits % 3 === 0) {
      return {
        approved: false,
        responseCode: '51',
        responseMessage: 'Insufficient funds',
      };
    }

    if (amount < 0.5) {
      return {
        approved: false,
        responseCode: '57',
        responseMessage: 'Transaction not permitted to cardholder',
      };
    }

    return {
      approved: true,
      responseCode: '00',
      responseMessage: 'Approved',
      authorizationCode: this.generateAuthCode(),
    };
  }

  private isCardValid(expiry: { month: string; year: string }): boolean {
    const now = new Date();
    const currentYear = now.getFullYear() % 100;
    const currentMonth = now.getMonth() + 1;

    const expiryYear = parseInt(expiry.year, 10);
    const expiryMonth = parseInt(expiry.month, 10);

    if (expiryYear < currentYear) {
      return false;
    }

    if (expiryYear === currentYear && expiryMonth < currentMonth) {
      return false;
    }

    return true;
  }
}
