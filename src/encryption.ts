import crypto from 'crypto';
import fs from 'fs';
import { CardData, EncryptedPayload } from './types.js';

export class FieldLevelEncryption {
  private publicKey: string;
  private publicKeyFingerprint: string;
  private certificate: string;

  constructor(certPath: string) {
    this.certificate = fs.readFileSync(certPath, 'utf8');
    // Extraer la clave pública del certificado
    this.publicKey = crypto.createPublicKey(this.certificate).export({
      type: 'spki',
      format: 'pem'
    }) as string;
    this.publicKeyFingerprint = this.computeFingerprint(this.certificate);
  }

  private computeFingerprint(publicKey: string): string {
    const cert = publicKey.replace(/-----BEGIN CERTIFICATE-----/, '')
      .replace(/-----END CERTIFICATE-----/, '')
      .replace(/\s/g, '');

    const hash = crypto.createHash('sha256');
    hash.update(Buffer.from(cert, 'base64'));
    return hash.digest('hex');
  }

  encryptCardData(cardData: CardData): EncryptedPayload {
    const iv = crypto.randomBytes(16);

    const sessionKey = crypto.randomBytes(32);

    const cipher = crypto.createCipheriv('aes-256-cbc', sessionKey, iv);

    const dataToEncrypt = JSON.stringify({
      accountNumber: cardData.accountNumber,
      securityCode: cardData.securityCode,
    });

    let encrypted = cipher.update(dataToEncrypt, 'utf8', 'base64');
    encrypted += cipher.final('base64');

    const encryptedKey = crypto.publicEncrypt(
      {
        key: this.publicKey,
        padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
        oaepHash: 'sha256',
      },
      sessionKey
    );

    return {
      encryptedData: {
        accountNumber: encrypted.substring(0, encrypted.length / 2),
        securityCode: encrypted.substring(encrypted.length / 2),
      },
      publicKeyFingerprint: this.publicKeyFingerprint,
      encryptedKey: encryptedKey.toString('base64'),
      oaepHashingAlgorithm: 'SHA256',
      iv: iv.toString('base64'),
    };
  }
}
