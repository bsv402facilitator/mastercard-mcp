import fs from 'fs/promises';
import path from 'path';

interface BSVLogEntry {
  type: 'CAPTURE' | 'REFUND';
  pspReference: string;
  timestamp: string;
  [key: string]: any;
}

export class BSVTransactionLogger {
  private logPath: string;

  constructor() {
    this.logPath = process.env.BSV_LOG_PATH || './logs/bsv-transactions.json';
  }

  async logCapture(data: {
    pspReference: string;
    bsvTxId: string;
    amountUSD: number;
    amountBSV: number;
    exchangeRate: number;
    destinationAddress: string;
  }): Promise<void> {
    const logEntry: BSVLogEntry = {
      type: 'CAPTURE',
      timestamp: new Date().toISOString(),
      ...data,
    };

    await this.writeLog(logEntry);
  }

  async logRefund(data: {
    pspReference: string;
    originalBsvTxId?: string;
    refundAmountUSD: number;
    refundAmountBSV?: number;
    reason?: string;
  }): Promise<void> {
    const logEntry: BSVLogEntry = {
      type: 'REFUND',
      timestamp: new Date().toISOString(),
      note: 'BSV no devuelto, solo registrado',
      ...data,
    };

    await this.writeLog(logEntry);
  }

  private async writeLog(entry: BSVLogEntry): Promise<void> {
    try {
      let logs: BSVLogEntry[] = [];

      try {
        const content = await fs.readFile(this.logPath, 'utf-8');
        logs = JSON.parse(content);
      } catch {
        await fs.mkdir(path.dirname(this.logPath), { recursive: true });
      }

      logs.push(entry);
      await fs.writeFile(this.logPath, JSON.stringify(logs, null, 2));

      console.error(`[BSV Logger] ${entry.type} registrado: ${entry.pspReference}`);

    } catch (error) {
      console.error(`[BSV Logger] Error al escribir log: ${error}`);
    }
  }
}
