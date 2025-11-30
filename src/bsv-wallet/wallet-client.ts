import { PrivateKey, Transaction, P2PKH, Script } from '@bsv/sdk';
import axios from 'axios';
import { BSVConfig, BSVPaymentRequest, BSVPaymentResult, UTXO } from './types.js';
import { loadBSVConfig } from './config.js';

export class BSVWalletClient {
  private config: BSVConfig;
  private privateKey: PrivateKey;
  private baseUrl: string;

  constructor() {
    this.config = loadBSVConfig();
    this.privateKey = PrivateKey.fromWif(this.config.privateKey);

    // WhatsOnChain API endpoints
    this.baseUrl = this.config.network === 'mainnet'
      ? 'https://api.whatsonchain.com/v1/bsv/main'
      : 'https://api.whatsonchain.com/v1/bsv/test';
  }

  /**
   * Obtiene los UTXOs disponibles de la address de origen
   */
  async getUTXOs(): Promise<UTXO[]> {
    try {
      const url = `${this.baseUrl}/address/${this.config.sourceAddress}/unspent`;
      console.error(`[BSV Wallet] Obteniendo UTXOs de: ${url}`);

      const response = await axios.get(url, { timeout: 10000 });
      const utxos = response.data;

      if (!Array.isArray(utxos)) {
        throw new Error('Respuesta inválida de WhatsOnChain API');
      }

      // Mapear formato WhatsOnChain a nuestro formato
      const mappedUtxos: UTXO[] = utxos.map((utxo: any) => ({
        txid: utxo.tx_hash,
        vout: utxo.tx_pos,
        satoshis: utxo.value,
        scriptPubKey: utxo.script || '',
      }));

      console.error(`[BSV Wallet] ${mappedUtxos.length} UTXOs encontrados`);
      return mappedUtxos;

    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Error desconocido';
      console.error(`[BSV Wallet] Error obteniendo UTXOs: ${errorMsg}`);
      throw new Error(`Failed to fetch UTXOs: ${errorMsg}`);
    }
  }

  /**
   * Obtiene el balance de la wallet
   */
  async getBalance(): Promise<number> {
    try {
      const url = `${this.baseUrl}/address/${this.config.sourceAddress}/balance`;
      const response = await axios.get(url, { timeout: 10000 });

      const confirmed = response.data.confirmed || 0;
      const unconfirmed = response.data.unconfirmed || 0;

      console.error(`[BSV Wallet] Balance: ${confirmed} satoshis (${unconfirmed} unconfirmed)`);
      return confirmed;

    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Error desconocido';
      console.error(`[BSV Wallet] Error obteniendo balance: ${errorMsg}`);
      throw new Error(`Failed to fetch balance: ${errorMsg}`);
    }
  }

  /**
   * Crea y firma una transacción BSV
   */
  async createTransaction(request: BSVPaymentRequest): Promise<Transaction> {
    const amountSatoshis = Math.floor(request.amount * 100000000); // BSV a satoshis

    console.error(`[BSV Wallet] Creando TX: ${request.amount} BSV (${amountSatoshis} satoshis) -> ${request.toAddress}`);

    // Obtener UTXOs
    const utxos = await this.getUTXOs();
    if (utxos.length === 0) {
      throw new Error('No UTXOs available for spending');
    }

    // Seleccionar UTXOs (simple: usar el primero que sea suficiente, o combinar varios)
    let totalInput = 0;
    const selectedUtxos: UTXO[] = [];

    for (const utxo of utxos) {
      selectedUtxos.push(utxo);
      totalInput += utxo.satoshis;

      // Estimación simple de fee: inputs + outputs
      const estimatedFee = (selectedUtxos.length * 150 + 2 * 34) * this.config.feeRate;

      if (totalInput >= amountSatoshis + estimatedFee) {
        break;
      }
    }

    // Calcular fee exacto
    const estimatedFee = (selectedUtxos.length * 150 + 2 * 34) * this.config.feeRate;
    const totalRequired = amountSatoshis + estimatedFee;

    if (totalInput < totalRequired) {
      throw new Error(
        `Insufficient funds. Required: ${totalRequired} sats, Available: ${totalInput} sats`
      );
    }

    const changeSatoshis = totalInput - totalRequired;

    console.error(`[BSV Wallet] Input: ${totalInput}, Output: ${amountSatoshis}, Change: ${changeSatoshis}, Fee: ${estimatedFee}`);

    // Crear transacción usando BSV SDK
    const tx = new Transaction();

    // Agregar inputs
    for (const utxo of selectedUtxos) {
      // Obtener la transacción anterior para el input
      const prevTxRaw = await this.getRawTransaction(utxo.txid);
      const prevTx = Transaction.fromHex(prevTxRaw);

      tx.addInput({
        sourceTransaction: prevTx,
        sourceOutputIndex: utxo.vout,
        unlockingScriptTemplate: new P2PKH().unlock(this.privateKey),
      });
    }

    // Output principal: enviar a destinatario
    tx.addOutput({
      lockingScript: new P2PKH().lock(request.toAddress),
      satoshis: amountSatoshis,
    });

    // Output de cambio: devolver a nuestra address
    if (changeSatoshis > 546) { // Dust limit
      tx.addOutput({
        lockingScript: new P2PKH().lock(this.config.sourceAddress),
        satoshis: changeSatoshis,
      });
    }

    // Firmar la transacción
    await tx.sign();

    console.error(`[BSV Wallet] Transacción creada y firmada: ${tx.id('hex')}`);
    return tx;
  }

  /**
   * Obtiene una transacción en formato raw hex
   */
  async getRawTransaction(txid: string): Promise<string> {
    try {
      const url = `${this.baseUrl}/tx/${txid}/hex`;
      const response = await axios.get(url, { timeout: 10000 });
      return response.data;
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Error desconocido';
      throw new Error(`Failed to fetch raw transaction ${txid}: ${errorMsg}`);
    }
  }

  /**
   * Transmite una transacción a la red BSV
   */
  async broadcastTransaction(tx: Transaction): Promise<string> {
    try {
      const rawTx = tx.toHex();
      const url = `${this.baseUrl}/tx/raw`;

      console.error(`[BSV Wallet] Broadcasting TX: ${tx.id('hex')}`);

      const response = await axios.post(
        url,
        { txhex: rawTx },
        {
          timeout: 10000,
          headers: { 'Content-Type': 'application/json' },
        }
      );

      const txid = response.data;
      console.error(`[BSV Wallet] TX broadcast successful: ${txid}`);

      return txid;

    } catch (error: any) {
      const errorMsg = error.response?.data || error.message || 'Error desconocido';
      console.error(`[BSV Wallet] Broadcast failed: ${JSON.stringify(errorMsg)}`);
      throw new Error(`Transaction broadcast failed: ${errorMsg}`);
    }
  }

  /**
   * Envía un pago BSV (crea, firma y transmite)
   */
  async sendPayment(request: BSVPaymentRequest): Promise<BSVPaymentResult> {
    const timestamp = new Date().toISOString();

    try {
      // Crear y firmar transacción
      const tx = await this.createTransaction(request);

      // Broadcast
      const txid = await this.broadcastTransaction(tx);

      // Calcular fee real
      const inputs = tx.inputs.reduce((sum, input) => {
        const prevOut = input.sourceTransaction?.outputs[input.sourceOutputIndex];
        return sum + (prevOut?.satoshis || 0);
      }, 0);

      const outputs = tx.outputs.reduce((sum, output) => sum + (output.satoshis || 0), 0);
      const fee = inputs - outputs;

      return {
        txid,
        amount: request.amount,
        fee: fee / 100000000, // satoshis a BSV
        rawTx: tx.toHex(),
        timestamp,
      };

    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Error desconocido';
      console.error(`[BSV Wallet] Payment failed: ${errorMsg}`);
      throw new Error(`BSV payment failed: ${errorMsg}`);
    }
  }
}
