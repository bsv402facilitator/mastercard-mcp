import { MastercardConfig } from './types.js';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

// Load .env file (silently to avoid stdout pollution in MCP server)
// Suppress dotenv output by setting the env var before calling config
process.env.DOTENV_CONFIG_QUIET = 'true';
dotenv.config();

export function loadConfig(): MastercardConfig {
  const consumerKey = process.env.MASTERCARD_CONSUMER_KEY;
  const keystorePath = process.env.MASTERCARD_KEYSTORE_PATH;
  const keystorePassword = process.env.MASTERCARD_KEYSTORE_PASSWORD;
  const apiBaseUrl = process.env.MASTERCARD_API_BASE_URL || 'https://sandbox.api.mastercard.com';
  const encryptionCertPath = process.env.MDES_ENCRYPTION_CERT_PATH;

  if (!consumerKey || !keystorePath || !keystorePassword || !encryptionCertPath) {
    throw new Error(
      'Missing required environment variables. Please check .env file:\n' +
      '- MASTERCARD_CONSUMER_KEY\n' +
      '- MASTERCARD_KEYSTORE_PATH\n' +
      '- MASTERCARD_KEYSTORE_PASSWORD\n' +
      '- MDES_ENCRYPTION_CERT_PATH'
    );
  }

  if (!fs.existsSync(keystorePath)) {
    throw new Error(`Keystore file not found: ${keystorePath}`);
  }

  if (!fs.existsSync(encryptionCertPath)) {
    throw new Error(`Encryption certificate not found: ${encryptionCertPath}`);
  }

  return {
    consumerKey,
    keystorePath: path.resolve(keystorePath),
    keystorePassword,
    apiBaseUrl,
    encryptionCertPath: path.resolve(encryptionCertPath),
  };
}
