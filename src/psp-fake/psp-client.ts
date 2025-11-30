import {
  AuthorizationRequest,
  AuthorizationResponse,
  CaptureRequest,
  CaptureResponse,
  RefundRequest,
  RefundResponse,
  Transaction,
} from './types.js';
import { AuthorizationEngine } from './authorization-rules.js';
import { TransactionStore } from './transaction-store.js';
import { BSVWalletClient } from '../bsv-wallet/wallet-client.js';
import { BSVPriceService } from '../bsv-wallet/price-service.js';
import { BSVTransactionLogger } from '../bsv-wallet/transaction-logger.js';
import { validateBSVDestination } from '../bsv-wallet/utils.js';

export class FakePSP {
  private authEngine: AuthorizationEngine;
  private transactionStore: TransactionStore;
  private bsvWallet: BSVWalletClient | null = null;
  private priceService: BSVPriceService | null = null;
  private bsvLogger: BSVTransactionLogger | null = null;

  constructor() {
    this.authEngine = new AuthorizationEngine();
    this.transactionStore = new TransactionStore();
  }

  private initializeBSVServices() {
    if (!this.bsvWallet) {
      this.bsvWallet = new BSVWalletClient();
      this.priceService = new BSVPriceService();
      this.bsvLogger = new BSVTransactionLogger();
    }
  }

  private generatePspReference(): string {
    return `PSP-${Date.now()}-${Math.random().toString(36).substring(2, 11).toUpperCase()}`;
  }

  async authorize(request: AuthorizationRequest): Promise<AuthorizationResponse> {
    const existing = this.transactionStore.getByOrderId(request.orderId);
    if (existing) {
      throw new Error(`Duplicate order ID: ${request.orderId}`);
    }

    // Validar BSV destination address en merchantId
    let bsvDestinationAddress: string | undefined;
    try {
      const network = (process.env.BSV_NETWORK as 'mainnet' | 'testnet') || 'mainnet';
      bsvDestinationAddress = validateBSVDestination(request.merchantId, network);
      console.error(`[PSP] BSV destination validated: ${bsvDestinationAddress}`);
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Invalid BSV address';
      console.error(`[PSP] BSV validation failed: ${errorMsg}`);

      // Rechazar la transacción si la validación BSV falla
      const pspReference = this.generatePspReference();
      const timestamp = new Date().toISOString();

      const transaction: Transaction = {
        pspReference,
        orderId: request.orderId,
        type: 'AUTHORIZATION',
        status: 'DECLINED',
        amount: request.amount,
        currency: request.currency,
        networkToken: request.networkToken,
        timestamp,
        issuerResponseCode: '57',
        bsvError: errorMsg,
      };

      this.transactionStore.save(transaction);

      return {
        status: 'DECLINED',
        pspReference,
        issuerResponseCode: '57',
        issuerResponseMessage: errorMsg,
        avsResult: 'N',
        cvvResult: 'N',
        timestamp,
        amount: request.amount,
        currency: request.currency,
        orderId: request.orderId,
      };
    }

    const decision = this.authEngine.decide(request);

    const pspReference = this.generatePspReference();
    const timestamp = new Date().toISOString();

    const transaction: Transaction = {
      pspReference,
      orderId: request.orderId,
      type: 'AUTHORIZATION',
      status: decision.approved ? 'AUTHORIZED' : 'DECLINED',
      amount: request.amount,
      currency: request.currency,
      networkToken: request.networkToken,
      timestamp,
      authorizationCode: decision.authorizationCode,
      issuerResponseCode: decision.responseCode,
      bsvDestinationAddress,
    };

    this.transactionStore.save(transaction);

    const response: AuthorizationResponse = {
      status: decision.approved ? 'AUTHORIZED' : 'DECLINED',
      pspReference,
      authorizationCode: decision.authorizationCode,
      issuerResponseCode: decision.responseCode,
      issuerResponseMessage: decision.responseMessage,
      avsResult: decision.approved ? 'M' : 'N',
      cvvResult: decision.approved ? 'M' : 'N',
      timestamp,
      amount: request.amount,
      currency: request.currency,
      orderId: request.orderId,
    };

    return response;
  }

  async capture(request: CaptureRequest): Promise<CaptureResponse> {
    const transaction = this.transactionStore.get(request.pspReference);

    if (!transaction) {
      throw new Error(`Transaction not found: ${request.pspReference}`);
    }

    if (transaction.status !== 'AUTHORIZED') {
      throw new Error(
        `Cannot capture transaction with status: ${transaction.status}`
      );
    }

    if (this.transactionStore.isCaptured(request.pspReference)) {
      throw new Error(`Transaction already captured: ${request.pspReference}`);
    }

    const captureAmount = request.amount || transaction.amount;

    if (captureAmount > transaction.amount) {
      throw new Error(
        `Capture amount (${captureAmount}) exceeds authorized amount (${transaction.amount})`
      );
    }

    // ========== ENVÍO BSV ==========
    let bsvTxId: string | undefined;
    let bsvAmount: number | undefined;
    let bsvExchangeRate: number | undefined;
    let bsvFee: number | undefined;
    let bsvStatus: 'PENDING' | 'SENT' | 'FAILED' = 'PENDING';
    let bsvError: string | undefined;
    const bsvTimestamp = new Date().toISOString();

    if (transaction.bsvDestinationAddress) {
      try {
        console.error(`[PSP] Iniciando envío BSV para capture ${request.pspReference}`);

        // Verificar modo de operación
        const testMode = process.env.BSV_TEST_MODE || 'EMULATION';
        const testAmountSats = parseInt(process.env.BSV_TEST_AMOUNT_SATS || '100', 10);

        if (testMode === 'EMULATION') {
          // MODO EMULACIÓN: Todo simulado, no envía BSV real
          bsvAmount = testAmountSats / 100000000;
          bsvExchangeRate = 0;
          bsvTxId = 'SIMULATED-TX-' + Date.now() + '-' + Math.random().toString(36).substring(2, 10).toUpperCase();
          bsvFee = 0.00000218; // Fee simulado
          bsvStatus = 'SENT';

          console.error(`[PSP] 🎭 MODO EMULACIÓN ACTIVADO`);
          console.error(`[PSP] Simulando envío de ${testAmountSats} satoshis (${bsvAmount} BSV)`);
          console.error(`[PSP] Monto original: $${captureAmount} USD (ignorado)`);
          console.error(`[PSP] ⚠️  NO se envió BSV real - Solo simulación`);
          console.error(`[PSP] TXID simulado: ${bsvTxId}`);

        } else if (testMode === 'true') {
          // MODO DE PRUEBAS: Monto fijo en satoshis - BSV REAL
          // Inicializar servicios BSV
          this.initializeBSVServices();

          bsvAmount = testAmountSats / 100000000; // Convertir satoshis a BSV
          bsvExchangeRate = 0; // No aplica en modo pruebas

          console.error(`[PSP] 🧪 MODO DE PRUEBAS ACTIVADO`);
          console.error(`[PSP] Enviando monto fijo: ${testAmountSats} satoshis (${bsvAmount} BSV)`);
          console.error(`[PSP] Monto original de la transacción: $${captureAmount} USD (ignorado)`);

          // Enviar pago BSV con monto fijo
          const paymentResult = await this.bsvWallet!.sendPayment({
            toAddress: transaction.bsvDestinationAddress,
            amount: bsvAmount,
            description: `TEST: Capture for order ${transaction.orderId} (fixed ${testAmountSats} sats)`,
          });

          bsvTxId = paymentResult.txid;
          bsvFee = paymentResult.fee;
          bsvStatus = 'SENT';

          console.error(`[PSP] BSV enviado exitosamente. TXID: ${bsvTxId}`);
        } else {
          // MODO PRODUCCIÓN: Conversión USD a BSV - BSV REAL
          // Inicializar servicios BSV
          this.initializeBSVServices();
          // MODO PRODUCCIÓN: Conversión USD a BSV
          console.error(`[PSP] 💼 MODO PRODUCCIÓN - Conversión USD/BSV`);

          // Obtener precio BSV
          const bsvPrice = await this.priceService!.getBSVPrice();
          bsvExchangeRate = bsvPrice;

          // Convertir USD a BSV (asumiendo que amount está en USD)
          bsvAmount = captureAmount / bsvPrice;

          console.error(`[PSP] Conversión: $${captureAmount} USD = ${bsvAmount} BSV (rate: $${bsvPrice})`);

          // Enviar pago BSV
          const paymentResult = await this.bsvWallet!.sendPayment({
            toAddress: transaction.bsvDestinationAddress,
            amount: bsvAmount,
            description: `Capture for order ${transaction.orderId}`,
          });

          bsvTxId = paymentResult.txid;
          bsvFee = paymentResult.fee;
          bsvStatus = 'SENT';

          console.error(`[PSP] BSV enviado exitosamente. TXID: ${bsvTxId}`);
        }

        // Loguear en archivo
        await this.bsvLogger!.logCapture({
          pspReference: request.pspReference,
          bsvTxId,
          amountUSD: captureAmount,
          amountBSV: bsvAmount,
          exchangeRate: bsvExchangeRate,
          destinationAddress: transaction.bsvDestinationAddress,
        });

      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : 'Unknown BSV error';
        bsvStatus = 'FAILED';
        bsvError = errorMsg;

        console.error(`[PSP] BSV payment failed: ${errorMsg}`);

        // Actualizar transacción con error BSV
        const failedTx: Transaction = {
          ...transaction,
          bsvStatus,
          bsvError,
          bsvTimestamp,
        };
        this.transactionStore.save(failedTx);

        // Rechazar el capture si BSV falla (transaccional)
        throw new Error(`BSV payment failed, capture rejected: ${errorMsg}`);
      }
    } else {
      console.error(`[PSP] No BSV destination address found for ${request.pspReference}`);
    }

    // ========== COMPLETAR CAPTURE ==========
    this.transactionStore.markAsCaptured(request.pspReference);

    const captureTransaction: Transaction = {
      pspReference: request.pspReference,
      orderId: transaction.orderId,
      type: 'CAPTURE',
      status: 'CAPTURED',
      amount: captureAmount,
      currency: request.currency || transaction.currency,
      networkToken: transaction.networkToken,
      timestamp: new Date().toISOString(),
      issuerResponseCode: '00',
      bsvDestinationAddress: transaction.bsvDestinationAddress,
      bsvTxId,
      bsvAmount,
      bsvExchangeRate,
      bsvStatus,
      bsvTimestamp,
      bsvFee,
      bsvError,
    };

    this.transactionStore.save(captureTransaction);

    return {
      status: 'CAPTURED',
      pspReference: request.pspReference,
      captureReference: this.generatePspReference(),
      amount: captureAmount,
      currency: request.currency || transaction.currency,
      timestamp: new Date().toISOString(),
    };
  }

  async refund(request: RefundRequest): Promise<RefundResponse> {
    const transaction = this.transactionStore.get(request.pspReference);

    if (!transaction) {
      throw new Error(`Transaction not found: ${request.pspReference}`);
    }

    if (!this.transactionStore.isCaptured(request.pspReference)) {
      throw new Error(
        `Cannot refund transaction that has not been captured: ${request.pspReference}`
      );
    }

    const refundAmount = request.amount || transaction.amount;

    if (!this.transactionStore.canRefund(request.pspReference, refundAmount)) {
      const refunded = this.transactionStore.getRefundedAmount(
        request.pspReference
      );
      throw new Error(
        `Refund amount exceeds available amount. Authorized: ${transaction.amount}, Already refunded: ${refunded}, Requested: ${refundAmount}`
      );
    }

    // ========== LOGGING BSV (NO SE DEVUELVE) ==========
    if (transaction.bsvTxId) {
      // Inicializar servicios BSV si no están inicializados
      this.initializeBSVServices();

      console.error(`[PSP] Refund registrado (BSV no será devuelto): ${transaction.bsvTxId}`);

      const refundBsvAmount = transaction.bsvExchangeRate
        ? refundAmount / transaction.bsvExchangeRate
        : undefined;

      await this.bsvLogger!.logRefund({
        pspReference: request.pspReference,
        originalBsvTxId: transaction.bsvTxId,
        refundAmountUSD: refundAmount,
        refundAmountBSV: refundBsvAmount,
        reason: request.reason,
      });
    }

    this.transactionStore.addRefund(request.pspReference, refundAmount);

    const refundTransaction: Transaction = {
      pspReference: request.pspReference,
      orderId: transaction.orderId,
      type: 'REFUND',
      status: 'REFUNDED',
      amount: refundAmount,
      currency: request.currency || transaction.currency,
      networkToken: transaction.networkToken,
      timestamp: new Date().toISOString(),
      issuerResponseCode: '00',
    };

    this.transactionStore.save(refundTransaction);

    return {
      status: 'REFUNDED',
      pspReference: request.pspReference,
      refundReference: this.generatePspReference(),
      amount: refundAmount,
      currency: request.currency || transaction.currency,
      timestamp: new Date().toISOString(),
    };
  }

  getTransaction(pspReference: string): Transaction | undefined {
    return this.transactionStore.get(pspReference);
  }

  getTransactionByOrderId(orderId: string): Transaction | undefined {
    return this.transactionStore.getByOrderId(orderId);
  }

  getAllTransactions(): Transaction[] {
    return this.transactionStore.listAll();
  }

  getStats() {
    const all = this.transactionStore.listAll();
    const authorized = all.filter((tx) => tx.status === 'AUTHORIZED').length;
    const declined = all.filter((tx) => tx.status === 'DECLINED').length;
    const captured = all.filter((tx) => tx.status === 'CAPTURED').length;
    const refunded = all.filter((tx) => tx.status === 'REFUNDED').length;

    return {
      total: all.length,
      authorized,
      declined,
      captured,
      refunded,
    };
  }
}
