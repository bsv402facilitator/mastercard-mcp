import { z } from 'zod';

export const luhnCheck = (cardNumber: string): boolean => {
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

export const isMastercard = (cardNumber: string): boolean => {
  const cleanNumber = cardNumber.replace(/\D/g, '');
  const firstDigits = cleanNumber.substring(0, 2);
  const firstDigit = cleanNumber[0];

  return (
    (firstDigits >= '51' && firstDigits <= '55') ||
    (firstDigits >= '22' && firstDigits <= '27') ||
    firstDigit === '2'
  ) && cleanNumber.length === 16;
};

export const tokenizationRequestSchema = z.object({
  cardNumber: z
    .string()
    .min(13)
    .max(19)
    .refine((val) => /^\d+$/.test(val.replace(/\s/g, '')), {
      message: 'Card number must contain only digits',
    })
    .refine((val) => luhnCheck(val.replace(/\s/g, '')), {
      message: 'Invalid card number (failed Luhn check)',
    })
    .refine((val) => isMastercard(val.replace(/\s/g, '')), {
      message: 'Only Mastercard cards are supported',
    }),
  expiryMonth: z
    .string()
    .regex(/^(0[1-9]|1[0-2])$/, 'Month must be 01-12'),
  expiryYear: z
    .string()
    .regex(/^\d{2}$/, 'Year must be 2 digits (YY format)')
    .refine((val) => {
      const year = parseInt('20' + val, 10);
      const currentYear = new Date().getFullYear();
      return year >= currentYear && year <= currentYear + 20;
    }, 'Card expiry year is invalid'),
  cvv: z
    .string()
    .regex(/^\d{3}$/, 'CVV must be 3 digits'),
  amount: z.number().positive().optional(),
  currency: z.string().length(3).optional().default('USD'),
});

export type ValidatedTokenizationRequest = z.infer<typeof tokenizationRequestSchema>;
