export interface BSVConfig {
  privateKey: string;
  sourceAddress: string;
  network: 'mainnet' | 'testnet';
  feeRate: number;
}

export interface BSVPaymentRequest {
  toAddress: string;
  amount: number;  // En BSV
  description?: string;
}

export interface BSVPaymentResult {
  txid: string;
  amount: number;
  fee: number;
  rawTx: string;
  timestamp: string;
}

export interface BSVPriceData {
  bsvUsdPrice: number;
  source: 'coingecko' | 'cache';
  timestamp: string;
}

export interface UTXO {
  txid: string;
  vout: number;
  satoshis: number;
  scriptPubKey: string;
}
