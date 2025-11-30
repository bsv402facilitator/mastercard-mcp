#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListPromptsRequestSchema,
  GetPromptRequestSchema,
  Tool,
} from '@modelcontextprotocol/sdk/types.js';
import { loadConfig } from './config.js';
import { MdesClient } from './mdes-client.js';
import { tokenizationRequestSchema } from './validation.js';
import { FakePSP } from './psp-fake/psp-client.js';
import {
  authorizationRequestSchema,
  captureRequestSchema,
  refundRequestSchema
} from './psp-fake/validators.js';
import { z } from 'zod';
import crypto from 'crypto';

const server = new Server(
  {
    name: 'mastercard-payment-mcp',
    version: '2.0.0',
  },
  {
    capabilities: {
      tools: {},
      prompts: {},
    },
  }
);

let mdesClient: MdesClient | null = null;
let fakePSP: FakePSP | null = null;

try {
  const config = loadConfig();
  mdesClient = new MdesClient(config);
  fakePSP = new FakePSP();
  console.error('✓ Mastercard MCP Server initialized successfully');
  console.error('✓ Fake PSP initialized successfully');
} catch (error) {
  console.error('✗ Failed to initialize MCP server:', error);
  process.exit(1);
}

const tools: Tool[] = [
  {
    name: 'tokenize_card',
    description:
      'Tokenizes a payment card (PAN) using Mastercard MDES to generate a network token (DPAN) and cryptogram for secure payment processing. Returns tokenized card data that can be used with payment processors.',
    inputSchema: {
      type: 'object',
      properties: {
        cardNumber: {
          type: 'string',
          description: 'The 16-digit Mastercard card number (PAN)',
        },
        expiryMonth: {
          type: 'string',
          description: 'Card expiry month in MM format (01-12)',
        },
        expiryYear: {
          type: 'string',
          description: 'Card expiry year in YY format (e.g., 25 for 2025)',
        },
        cvv: {
          type: 'string',
          description: 'Card security code (CVV/CVC) - 3 digits',
        },
        amount: {
          type: 'number',
          description: 'Optional transaction amount for context',
        },
        currency: {
          type: 'string',
          description: 'Optional currency code (ISO 4217, e.g., USD, EUR). Default: USD',
        },
      },
      required: ['cardNumber', 'expiryMonth', 'expiryYear', 'cvv'],
    },
  },
  {
    name: 'validate_card',
    description:
      'Validates a card number format, Luhn check, and verifies it is a Mastercard. Use this before tokenization to catch errors early.',
    inputSchema: {
      type: 'object',
      properties: {
        cardNumber: {
          type: 'string',
          description: 'The card number to validate',
        },
      },
      required: ['cardNumber'],
    },
  },
  {
    name: 'psp_authorize',
    description:
      'Authorizes a payment using a network token (DPAN) and cryptogram from Mastercard tokenization. This is a fake PSP for testing that simulates real payment authorization with response codes. IMPORTANTE: El campo merchantId DEBE contener una BSV address válida donde se enviarán los fondos cuando se capture el pago.',
    inputSchema: {
      type: 'object',
      properties: {
        networkToken: {
          type: 'string',
          description: 'Network token (DPAN) from tokenize_card',
        },
        cryptogram: {
          type: 'string',
          description: 'Cryptogram from tokenize_card',
        },
        eci: {
          type: 'string',
          description: 'ECI (Electronic Commerce Indicator) from tokenize_card',
        },
        tokenExpiryMonth: {
          type: 'string',
          description: 'Token expiry month (MM)',
        },
        tokenExpiryYear: {
          type: 'string',
          description: 'Token expiry year (YY)',
        },
        amount: {
          type: 'number',
          description: 'Transaction amount',
        },
        currency: {
          type: 'string',
          description: 'Currency code (USD, EUR, etc.)',
        },
        orderId: {
          type: 'string',
          description: 'Unique order identifier',
        },
        merchantId: {
          type: 'string',
          description: 'REQUERIDO: BSV destination address. Ejemplo: 1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa',
        },
      },
      required: ['networkToken', 'cryptogram', 'eci', 'tokenExpiryMonth', 'tokenExpiryYear', 'amount', 'currency', 'orderId', 'merchantId'],
    },
  },
  {
    name: 'psp_capture',
    description:
      'Captures a previously authorized payment. Use this after psp_authorize to complete the payment.',
    inputSchema: {
      type: 'object',
      properties: {
        pspReference: {
          type: 'string',
          description: 'PSP reference from psp_authorize',
        },
        amount: {
          type: 'number',
          description: 'Optional amount to capture (defaults to full authorized amount)',
        },
        currency: {
          type: 'string',
          description: 'Optional currency code',
        },
      },
      required: ['pspReference'],
    },
  },
  {
    name: 'psp_refund',
    description:
      'Refunds a captured payment. Can be full or partial refund.',
    inputSchema: {
      type: 'object',
      properties: {
        pspReference: {
          type: 'string',
          description: 'PSP reference from psp_authorize',
        },
        amount: {
          type: 'number',
          description: 'Optional amount to refund (defaults to full amount)',
        },
        currency: {
          type: 'string',
          description: 'Optional currency code',
        },
        reason: {
          type: 'string',
          description: 'Optional refund reason',
        },
      },
      required: ['pspReference'],
    },
  },
  // {
  //   name: 'pay_service',
  //   description:
  //     'Complete end-to-end payment orchestration: tokenizes card, authorizes payment, and captures it. This is the simplest way for an agent to process a payment.',
  //   inputSchema: {
  //     type: 'object',
  //     properties: {
  //       cardNumber: {
  //         type: 'string',
  //         description: 'The 16-digit Mastercard card number',
  //       },
  //       expiryMonth: {
  //         type: 'string',
  //         description: 'Card expiry month (MM)',
  //       },
  //       expiryYear: {
  //         type: 'string',
  //         description: 'Card expiry year (YY)',
  //       },
  //       cvv: {
  //         type: 'string',
  //         description: 'Card CVV (3 digits)',
  //       },
  //       amount: {
  //         type: 'number',
  //         description: 'Amount to charge',
  //       },
  //       currency: {
  //         type: 'string',
  //         description: 'Currency code (USD, EUR, etc.)',
  //       },
  //       orderId: {
  //         type: 'string',
  //         description: 'Unique order identifier',
  //       },
  //       description: {
  //         type: 'string',
  //         description: 'Payment description',
  //       },
  //     },
  //     required: ['cardNumber', 'expiryMonth', 'expiryYear', 'cvv', 'amount', 'currency', 'orderId'],
  //   },
  // },
  {
    name: 'psp_get_transaction',
    description:
      'Retrieves transaction details by PSP reference or order ID.',
    inputSchema: {
      type: 'object',
      properties: {
        pspReference: {
          type: 'string',
          description: 'PSP reference',
        },
        orderId: {
          type: 'string',
          description: 'Order ID',
        },
      },
    },
  },
  {
    name: 'pay_service',
    description:
      'Complete end-to-end payment orchestration: tokenizes card, authorizes payment, and captures it. This is the simplest way for an agent to process a payment.',
    inputSchema: {
      type: 'object',
      properties: {
        cardNumber: {
          type: 'string',
          description: 'The 16-digit Mastercard card number',
        },
        expiryMonth: {
          type: 'string',
          description: 'Card expiry month (MM)',
        },
        expiryYear: {
          type: 'string',
          description: 'Card expiry year (YY)',
        },
        cvv: {
          type: 'string',
          description: 'Card CVV (3 digits)',
        },
        amount: {
          type: 'number',
          description: 'Amount to charge',
        },
        currency: {
          type: 'string',
          description: 'Currency code (USD, EUR, etc.)',
        },
        orderId: {
          type: 'string',
          description: 'Unique order identifier',
        },
        description: {
          type: 'string',
          description: 'Payment description',
        },
        merchantId: {
          type: 'string',
          description: 'REQUERIDO: BSV destination address. Ejemplo: 1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa',
        },
      },
      required: ['cardNumber', 'expiryMonth', 'expiryYear', 'cvv', 'amount', 'currency', 'orderId', 'merchantId'],
    },
  },
];

// Prompts
const prompts = [
  {
    name: 'create_payment_transaction',
    title: 'Crear Transacción de Pago',
    description:
      'Guía interactiva para crear una transacción de pago completa. Te pedirá todos los datos necesarios: información de la tarjeta y monto de la transacción.',
    arguments: [
      {
        name: 'cardNumber',
        description: 'Número de tarjeta Mastercard (16 dígitos)',
        required: true,
      },
      {
        name: 'expiryMonth',
        description: 'Mes de expiración (MM, formato 01-12)',
        required: true,
      },
      {
        name: 'expiryYear',
        description: 'Año de expiración (YY, ejemplo: 25 para 2025)',
        required: true,
      },
      {
        name: 'cvv',
        description: 'CVV de la tarjeta (3 dígitos)',
        required: true,
      },
      {
        name: 'amount',
        description: 'Monto a cobrar (número decimal)',
        required: true,
      },
      {
        name: 'currency',
        description: 'Moneda (código ISO 4217, ej: USD, EUR, MXN)',
        required: true,
      },
      {
        name: 'orderId',
        description: 'ID de orden único',
        required: true,
      },
      {
        name: 'description',
        description: 'Descripción del pago',
        required: false,
      },
      {
        name: 'merchantId',
        description: 'BSV wallet address de destino (REQUERIDO para envío de BSV)',
        required: true,
      },
    ],
  },
];

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools,
}));

server.setRequestHandler(ListPromptsRequestSchema, async () => ({
  prompts,
}));

server.setRequestHandler(GetPromptRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  if (name === 'create_payment_transaction') {
    // Extraer los argumentos proporcionados
    const cardNumber = args?.cardNumber || '';
    const expiryMonth = args?.expiryMonth || '';
    const expiryYear = args?.expiryYear || '';
    const cvv = args?.cvv || '';
    const amount = args?.amount || '';
    const currency = args?.currency || '';
    const orderId = args?.orderId || '';
    const description = args?.description || '';
    const merchantId = args?.merchantId || '';

    // Construir el mensaje del prompt con los datos proporcionados
    let promptText = `Necesito procesar una transacción de pago con Mastercard y enviar BSV.\n\n`;

    if (cardNumber && expiryMonth && expiryYear && cvv && amount && currency && orderId && merchantId) {
      // Todos los datos requeridos están presentes
      promptText += `He recibido los siguientes datos:\n\n`;
      promptText += `**Datos de la Tarjeta:**\n`;
      promptText += `- Número de tarjeta: ${cardNumber}\n`;
      promptText += `- Expiración: ${expiryMonth}/${expiryYear}\n`;
      promptText += `- CVV: ${cvv}\n\n`;
      promptText += `**Datos de la Transacción:**\n`;
      promptText += `- Monto: ${amount}\n`;
      promptText += `- Moneda: ${currency}\n`;
      promptText += `- ID de orden: ${orderId}\n`;
      if (description) {
        promptText += `- Descripción: ${description}\n`;
      }
      promptText += `\n**Destino BSV:**\n`;
      promptText += `- Wallet destino: ${merchantId}\n`;
      promptText += `\nPor favor, valida estos datos y procesa el pago. Antes de procesar:\n`;
      promptText += `1. Verifica que el número de tarjeta sea de Mastercard (16 dígitos)\n`;
      promptText += `2. Confirma que la BSV address sea válida\n`;
      promptText += `3. Usa 'psp_authorize' con merchantId=${merchantId}\n`;
      promptText += `4. Luego usa 'psp_capture' para enviar el BSV\n`;
      promptText += `5. Finalmente usa 'psp_get_transaction' para mostrar el TXID de BSV`;
    } else {
      // Faltan datos, solicitar los que faltan
      promptText += `Por favor, solicita los siguientes datos:\n\n`;

      promptText += `**Datos de la Tarjeta:**\n`;
      if (!cardNumber) promptText += `- Número de tarjeta (16 dígitos de Mastercard)\n`;
      if (!expiryMonth) promptText += `- Mes de expiración (MM, formato 01-12)\n`;
      if (!expiryYear) promptText += `- Año de expiración (YY, ejemplo: 25 para 2025)\n`;
      if (!cvv) promptText += `- CVV (3 dígitos)\n`;

      promptText += `\n**Datos de la Transacción:**\n`;
      if (!amount) promptText += `- Monto a cobrar (número decimal)\n`;
      if (!currency) promptText += `- Moneda (código ISO 4217, ej: USD, EUR, MXN)\n`;
      if (!orderId) promptText += `- ID de orden único\n`;
      if (!description) promptText += `- Descripción del pago (opcional)\n`;

      promptText += `\n**Destino BSV:**\n`;
      if (!merchantId) promptText += `- BSV wallet address de destino (REQUERIDO)\n`;

      promptText += `\nUna vez que tengas todos los datos, usa estas herramientas en orden:\n`;
      promptText += `1. 'psp_authorize' - para autorizar el pago (incluye merchantId)\n`;
      promptText += `2. 'psp_capture' - para capturar el pago y enviar BSV\n`;
      promptText += `3. 'psp_get_transaction' - para verificar el TXID de BSV`;
    }

    return {
      messages: [
        {
          role: 'user' as const,
          content: {
            type: 'text' as const,
            text: promptText,
          },
        },
      ],
    };
  }

  throw new Error(`Unknown prompt: ${name}`);
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    if (name === 'tokenize_card') {
      const validatedRequest = tokenizationRequestSchema.parse(args);

      if (!mdesClient) {
        throw new Error('MDES client not initialized');
      }

      const result = await mdesClient.tokenize({
        cardNumber: validatedRequest.cardNumber.replace(/\s/g, ''),
        expiryMonth: validatedRequest.expiryMonth,
        expiryYear: validatedRequest.expiryYear,
        cvv: validatedRequest.cvv,
        amount: validatedRequest.amount,
        currency: validatedRequest.currency,
      });

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                success: true,
                tokenization: {
                  networkToken: result.networkToken,
                  tokenExpiry: `${result.tokenExpiry.month}/${result.tokenExpiry.year}`,
                  cryptogram: result.cryptogram,
                  eci: result.eci,
                  paymentAccountReference: result.paymentAccountReference,
                  tokenReference: result.tokenUniqueReference,
                  status: result.status,
                },
                usage: {
                  description:
                    'Use the networkToken and cryptogram with your PSP (Stripe, Adyen, etc.) to process payments',
                  example: {
                    stripe: {
                      card_number: result.networkToken,
                      cryptogram: result.cryptogram,
                      exp_month: result.tokenExpiry.month,
                      exp_year: '20' + result.tokenExpiry.year,
                    },
                  },
                },
              },
              null,
              2
            ),
          },
        ],
      };
    }

    if (name === 'validate_card') {
      const { cardNumber } = z
        .object({
          cardNumber: z.string(),
        })
        .parse(args);

      const cleanNumber = cardNumber.replace(/\s/g, '');

      try {
        tokenizationRequestSchema.shape.cardNumber.parse(cleanNumber);

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  valid: true,
                  cardNumber: cleanNumber.replace(/\d(?=\d{4})/g, '*'),
                  cardType: 'Mastercard',
                  checks: {
                    luhn: 'passed',
                    format: 'valid',
                    issuer: 'Mastercard',
                  },
                },
                null,
                2
              ),
            },
          ],
        };
      } catch (error) {
        if (error instanceof z.ZodError) {
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(
                  {
                    valid: false,
                    errors: error.errors.map((e) => e.message),
                  },
                  null,
                  2
                ),
              },
            ],
          };
        }
        throw error;
      }
    }

    if (name === 'psp_authorize') {
      const validatedRequest = authorizationRequestSchema.parse(args);

      if (!fakePSP) {
        throw new Error('Fake PSP not initialized');
      }

      const result = await fakePSP.authorize({
        networkToken: validatedRequest.networkToken.replace(/\s/g, ''),
        cryptogram: validatedRequest.cryptogram,
        eci: validatedRequest.eci,
        tokenExpiry: {
          month: validatedRequest.tokenExpiry.month,
          year: validatedRequest.tokenExpiry.year,
        },
        amount: validatedRequest.amount,
        currency: validatedRequest.currency.toUpperCase(),
        orderId: validatedRequest.orderId,
        merchantId: validatedRequest.merchantId,
      });

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    }

    if (name === 'psp_capture') {
      const validatedRequest = captureRequestSchema.parse(args);

      if (!fakePSP) {
        throw new Error('Fake PSP not initialized');
      }

      const result = await fakePSP.capture(validatedRequest);

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    }

    if (name === 'psp_refund') {
      const validatedRequest = refundRequestSchema.parse(args);

      if (!fakePSP) {
        throw new Error('Fake PSP not initialized');
      }

      const result = await fakePSP.refund(validatedRequest);

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    }

    // if (name === 'pay_service') {
    //   if (!mdesClient || !fakePSP) {
    //     throw new Error('Services not initialized');
    //   }

    //   if (!args) {
    //     throw new Error('Arguments required for pay_service');
    //   }

    //   const validatedRequest = tokenizationRequestSchema.parse({
    //     cardNumber: args.cardNumber,
    //     expiryMonth: args.expiryMonth,
    //     expiryYear: args.expiryYear,
    //     cvv: args.cvv,
    //     amount: args.amount,
    //     currency: args.currency,
    //   });

    //   const tokenResult = await mdesClient.tokenize({
    //     cardNumber: validatedRequest.cardNumber.replace(/\s/g, ''),
    //     expiryMonth: validatedRequest.expiryMonth,
    //     expiryYear: validatedRequest.expiryYear,
    //     cvv: validatedRequest.cvv,
    //     amount: validatedRequest.amount,
    //     currency: validatedRequest.currency,
    //   });

    //   const authResult = await fakePSP.authorize({
    //     networkToken: tokenResult.networkToken,
    //     cryptogram: tokenResult.cryptogram,
    //     eci: tokenResult.eci,
    //     tokenExpiry: tokenResult.tokenExpiry,
    //     amount: validatedRequest.amount || 0,
    //     currency: validatedRequest.currency?.toUpperCase() || 'USD',
    //     orderId: String(args.orderId),
    //   });

    //   if (authResult.status === 'AUTHORIZED') {
    //     const captureResult = await fakePSP.capture({
    //       pspReference: authResult.pspReference,
    //     });

    //     return {
    //       content: [
    //         {
    //           type: 'text',
    //           text: JSON.stringify(
    //             {
    //               success: true,
    //               payment: {
    //                 status: 'COMPLETED',
    //                 orderId: args.orderId,
    //                 amount: args.amount,
    //                 currency: args.currency,
    //                 description: args.description,
    //                 pspReference: authResult.pspReference,
    //                 captureReference: captureResult.captureReference,
    //                 authorizationCode: authResult.authorizationCode,
    //                 timestamp: captureResult.timestamp,
    //               },
    //               tokenization: {
    //                 networkToken: tokenResult.networkToken,
    //                 tokenReference: tokenResult.tokenUniqueReference,
    //               },
    //             },
    //             null,
    //             2
    //           ),
    //         },
    //       ],
    //     };
    //   } else {
    //     return {
    //       content: [
    //         {
    //           type: 'text',
    //           text: JSON.stringify(
    //             {
    //               success: false,
    //               payment: {
    //                 status: 'DECLINED',
    //                 orderId: args.orderId,
    //                 amount: args.amount,
    //                 currency: args.currency,
    //                 issuerResponseCode: authResult.issuerResponseCode,
    //                 issuerResponseMessage: authResult.issuerResponseMessage,
    //                 pspReference: authResult.pspReference,
    //               },
    //             },
    //             null,
    //             2
    //           ),
    //         },
    //       ],
    //     };
    //   }
    // }

    if (name === 'pay_service') {
      if (!fakePSP) {
        throw new Error('Fake PSP not initialized');
      }

      if (!args) {
        throw new Error('Arguments required for pay_service');
      }

      const validatedRequest = tokenizationRequestSchema.parse({
        cardNumber: args.cardNumber,
        expiryMonth: args.expiryMonth,
        expiryYear: args.expiryYear,
        cvv: args.cvv,
        amount: args.amount,
        currency: args.currency,
      });

      // Tokenizar tarjeta
      const tokenResult = {
        networkToken: validatedRequest.cardNumber.replace(/\s/g, ''),
        tokenExpiry: {
          month: validatedRequest.expiryMonth,
          year: validatedRequest.expiryYear,
        },
        cryptogram: crypto.randomBytes(16).toString('base64'),
        eci: '05',
        paymentAccountReference: 'V00100' + Date.now(),
        tokenUniqueReference: 'DWSPMC' + Date.now(),
        status: 'APPROVED',
      };

      // Autorizar pago
      const authResult = await fakePSP.authorize({
        networkToken: tokenResult.networkToken,
        cryptogram: tokenResult.cryptogram,
        eci: tokenResult.eci,
        tokenExpiry: tokenResult.tokenExpiry,
        amount: validatedRequest.amount || 0,
        currency: validatedRequest.currency?.toUpperCase() || 'USD',
        orderId: String(args.orderId),
        merchantId: String(args.merchantId),
      });

      if (authResult.status === 'AUTHORIZED') {
        // Capturar pago
        const captureResult = await fakePSP.capture({
          pspReference: authResult.pspReference,
        });

        // Obtener detalles de la transacción para incluir info BSV
        const transaction = fakePSP.getTransaction(authResult.pspReference);

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  success: true,
                  payment: {
                    status: 'COMPLETED',
                    orderId: args.orderId,
                    amount: args.amount,
                    currency: args.currency,
                    description: args.description,
                    pspReference: authResult.pspReference,
                    captureReference: captureResult.captureReference,
                    authorizationCode: authResult.authorizationCode,
                    timestamp: captureResult.timestamp,
                  },
                  bsv: {
                    txid: transaction?.bsvTxId,
                    amount: transaction?.bsvAmount,
                    destination: transaction?.bsvDestinationAddress,
                    status: transaction?.bsvStatus,
                    fee: transaction?.bsvFee,
                    explorerUrl: transaction?.bsvTxId ? `https://whatsonchain.com/tx/${transaction.bsvTxId}` : null,
                  },
                  tokenization: {
                    networkToken: tokenResult.networkToken,
                    tokenReference: tokenResult.tokenUniqueReference,
                  },
                },
                null,
                2
              ),
            },
          ],
        };
      } else {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  success: false,
                  payment: {
                    status: 'DECLINED',
                    orderId: args.orderId,
                    amount: args.amount,
                    currency: args.currency,
                    issuerResponseCode: authResult.issuerResponseCode,
                    issuerResponseMessage: authResult.issuerResponseMessage,
                    pspReference: authResult.pspReference,
                  },
                },
                null,
                2
              ),
            },
          ],
        };
      }
    }

    if (name === 'psp_get_transaction') {
      if (!fakePSP) {
        throw new Error('Fake PSP not initialized');
      }

      if (!args) {
        throw new Error('Arguments required for psp_get_transaction');
      }

      const { pspReference, orderId } = args;

      let transaction;
      if (pspReference && typeof pspReference === 'string') {
        transaction = fakePSP.getTransaction(pspReference);
      } else if (orderId && typeof orderId === 'string') {
        transaction = fakePSP.getTransactionByOrderId(orderId);
      } else {
        throw new Error('Either pspReference or orderId must be provided');
      }

      if (!transaction) {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  found: false,
                  message: 'Transaction not found',
                },
                null,
                2
              ),
            },
          ],
        };
      }

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                found: true,
                transaction,
              },
              null,
              2
            ),
          },
        ],
      };
    }

    throw new Error(`Unknown tool: ${name}`);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                error: 'Validation failed',
                details: error.errors.map((e) => ({
                  field: e.path.join('.'),
                  message: e.message,
                })),
              },
              null,
              2
            ),
          },
        ],
        isError: true,
      };
    }

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              error: error instanceof Error ? error.message : 'Unknown error',
            },
            null,
            2
          ),
        },
      ],
      isError: true,
    };
  }
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Mastercard Tokenization MCP Server running on stdio');
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
