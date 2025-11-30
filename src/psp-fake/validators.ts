import { z } from 'zod';
import { isValidBSVAddress } from '../bsv-wallet/utils.js';

const luhnCheck = (cardNumber: string): boolean => {
  const digits = cardNumber.replace(/\D/g, '');
  let sum = 0;
  let isEven = false;

  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = parseInt(digits[i], 10);

    if (isEven) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }

    sum += digit;
    isEven = !isEven;
  }

  return sum % 10 === 0;
};

const isMastercardToken = (token: string): boolean => {
  const cleanToken = token.replace(/\D/g, '');
  const firstDigits = cleanToken.substring(0, 2);
  const firstDigit = cleanToken[0];

  return (
    ((firstDigits >= '51' && firstDigits <= '55') ||
      (firstDigits >= '22' && firstDigits <= '27') ||
      firstDigit === '2') &&
    cleanToken.length === 16
  );
};

export const authorizationRequestSchema = z.object({
  networkToken: z
    .string()
    .min(13)
    .max(19)
    .refine((val) => /^\d+$/.test(val.replace(/\s/g, '')), {
      message: 'Network token must contain only digits',
    })
    .refine((val) => luhnCheck(val.replace(/\s/g, '')), {
      message: 'Invalid network token (failed Luhn check)',
    })
    .refine((val) => isMastercardToken(val.replace(/\s/g, '')), {
      message: 'Only Mastercard tokens are supported',
    }),
  cryptogram: z
    .string()
    .min(10, 'Cryptogram too short')
    .max(200, 'Cryptogram too long'),
  eci: z
    .string()
    .regex(/^\d{2}$/, 'ECI must be 2 digits')
    .refine((val) => ['05', '07'].includes(val), {
      message: 'ECI must be 05 or 07 for EMV tokens',
    }),
  tokenExpiry: z.object({
    month: z.string().regex(/^(0[1-9]|1[0-2])$/, 'Month must be 01-12'),
    year: z.string().regex(/^\d{2}$/, 'Year must be 2 digits'),
  }),
  amount: z.number().positive('Amount must be positive'),
  currency: z
    .string()
    .length(3, 'Currency must be 3 characters')
    .toUpperCase(),
  orderId: z.string().min(1, 'Order ID is required'),
  merchantId: z
    .string()
    .min(26)
    .max(35)
    .refine(
      (val) => isValidBSVAddress(val, (process.env.BSV_NETWORK as 'mainnet' | 'testnet') || 'mainnet'),
      { message: 'merchantId must contain a valid BSV address' }
    ),
});

export const captureRequestSchema = z.object({
  pspReference: z.string().min(1, 'PSP reference is required'),
  amount: z.number().positive().optional(),
  currency: z.string().length(3).toUpperCase().optional(),
});

export const refundRequestSchema = z.object({
  pspReference: z.string().min(1, 'PSP reference is required'),
  amount: z.number().positive().optional(),
  currency: z.string().length(3).toUpperCase().optional(),
  reason: z.string().max(255).optional(),
});

export type ValidatedAuthorizationRequest = z.infer<typeof authorizationRequestSchema>;
export type ValidatedCaptureRequest = z.infer<typeof captureRequestSchema>;
export type ValidatedRefundRequest = z.infer<typeof refundRequestSchema>;
