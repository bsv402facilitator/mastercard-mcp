import OAuth from 'oauth-1.0a';
import crypto from 'crypto';
import fs from 'fs';
import { execSync } from 'child_process';
import path from 'path';
import { MastercardConfig } from './types.js';

export class MastercardAuth {
  private oauth: OAuth;
  private consumerKey: string;
  private signingKey: string;

  constructor(config: MastercardConfig) {
    this.consumerKey = config.consumerKey;

    // Extraer la clave privada del archivo .p12
    const p12Content = fs.readFileSync(config.keystorePath);

    try {
      // Intentar extraer la clave privada usando la contraseña
      const keystoreDir = path.dirname(config.keystorePath);
      const privateKeyPath = path.join(keystoreDir, 'signing-private-key.pem');

      // Verificar si ya existe la clave extraída
      if (!fs.existsSync(privateKeyPath)) {
        execSync(
          `openssl pkcs12 -in "${config.keystorePath}" -passin pass:"${config.keystorePassword}" -nocerts -nodes -out "${privateKeyPath}"`,
          { stdio: 'pipe' }
        );
      }

      this.signingKey = fs.readFileSync(privateKeyPath, 'utf8');
    } catch (error) {
      console.error('Error extracting private key from .p12:', error);
      throw new Error('Failed to extract signing key from keystore');
    }

    this.oauth = new OAuth({
      consumer: {
        key: this.consumerKey,
        secret: config.keystorePassword,
      },
      signature_method: 'RSA-SHA256',
      hash_function: (baseString: string, key: string) => {
        return this.signRSA(baseString);
      },
    });
  }

  private signRSA(baseString: string): string {
    const sign = crypto.createSign('RSA-SHA256');
    sign.update(baseString);
    sign.end();

    const signature = sign.sign(this.signingKey);

    return signature.toString('base64');
  }

  getAuthHeader(url: string, method: string, body?: any): string {
    const requestData = {
      url,
      method,
    };

    const oauthData = this.oauth.authorize(requestData, {
      key: this.consumerKey,
      secret: '',
    });

    // Agregar body hash si hay body (requerido por Mastercard)
    if (body) {
      const bodyString = typeof body === 'string' ? body : JSON.stringify(body);
      const bodyHash = crypto
        .createHash('sha256')
        .update(bodyString, 'utf8')
        .digest('base64');

      oauthData.oauth_body_hash = bodyHash;
    }

    return this.oauth.toHeader(oauthData)['Authorization'];
  }
}
