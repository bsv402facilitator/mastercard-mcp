import { MastercardAuth } from './auth.js';
import { FieldLevelEncryption } from './encryption.js';
import { MastercardConfig, TokenizationRequest, TokenizationResponse } from './types.js';

export class MdesClient {
  private config: MastercardConfig;
  private auth: MastercardAuth;
  private encryption: FieldLevelEncryption;

  constructor(config: MastercardConfig) {
    this.config = config;
    this.auth = new MastercardAuth(config);
    this.encryption = new FieldLevelEncryption(config.encryptionCertPath);
  }

  async tokenize(request: TokenizationRequest): Promise<TokenizationResponse> {
    const encryptedPayload = this.encryption.encryptCardData({
      accountNumber: request.cardNumber,
      expiryMonth: request.expiryMonth,
      expiryYear: request.expiryYear,
      securityCode: request.cvv,
    });

    const requestBody = {
      cardAccountData: {
        accountNumber: encryptedPayload.encryptedData.accountNumber,
        securityCode: encryptedPayload.encryptedData.securityCode,
        expiryMonth: request.expiryMonth,
        expiryYear: request.expiryYear,
      },
      encryptionMetaData: {
        publicKeyFingerprint: encryptedPayload.publicKeyFingerprint,
        encryptedKey: encryptedPayload.encryptedKey,
        oaepHashingAlgorithm: encryptedPayload.oaepHashingAlgorithm,
        iv: encryptedPayload.iv,
      },
      tokenizationAuthenticationValue: this.generateTAV(),
      consumerLanguage: 'en',
      taskId: this.generateTaskId(),
    };

    if (request.amount && request.currency) {
      Object.assign(requestBody, {
        transactionAmount: {
          transactionAmount: request.amount,
          transactionCurrencyCode: request.currency,
        },
      });
    }

    const url = `${this.config.apiBaseUrl}/mdes/digitization/static/1/0/tokenize`;
    const authHeader = this.auth.getAuthHeader(url, 'POST', requestBody);

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authHeader,
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Mastercard API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();

    return this.parseTokenizationResponse(data);
  }

  private parseTokenizationResponse(data: any): TokenizationResponse {
    return {
      tokenUniqueReference: data.tokenUniqueReference || '',
      networkToken: data.tokenInfo?.tokenNumber || '',
      tokenExpiry: {
        month: data.tokenInfo?.tokenExpiry?.month || '',
        year: data.tokenInfo?.tokenExpiry?.year || '',
      },
      cryptogram: data.authenticationMethods?.cryptogram?.value || '',
      eci: data.authenticationMethods?.cryptogram?.eci || '',
      paymentAccountReference: data.paymentAccountReference || '',
      status: data.tokenizationStatus || 'UNKNOWN',
    };
  }

  private generateTAV(): string {
    return Math.random().toString(36).substring(2, 15);
  }

  private generateTaskId(): string {
    return `TASK-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  }
}
