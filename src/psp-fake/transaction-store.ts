import { Transaction } from './types.js';

export class TransactionStore {
  private transactions: Map<string, Transaction> = new Map();
  private capturedTransactions: Set<string> = new Set();
  private refundedTransactions: Map<string, number> = new Map();

  save(transaction: Transaction): void {
    this.transactions.set(transaction.pspReference, transaction);
  }

  get(pspReference: string): Transaction | undefined {
    return this.transactions.get(pspReference);
  }

  getByOrderId(orderId: string): Transaction | undefined {
    return Array.from(this.transactions.values()).find(
      (tx) => tx.orderId === orderId
    );
  }

  markAsCaptured(pspReference: string): void {
    this.capturedTransactions.add(pspReference);
  }

  isCaptured(pspReference: string): boolean {
    return this.capturedTransactions.has(pspReference);
  }

  addRefund(pspReference: string, amount: number): void {
    const currentRefunded = this.refundedTransactions.get(pspReference) || 0;
    this.refundedTransactions.set(pspReference, currentRefunded + amount);
  }

  getRefundedAmount(pspReference: string): number {
    return this.refundedTransactions.get(pspReference) || 0;
  }

  canRefund(pspReference: string, amount: number): boolean {
    const transaction = this.get(pspReference);
    if (!transaction) {
      return false;
    }

    if (!this.isCaptured(pspReference)) {
      return false;
    }

    const refundedAmount = this.getRefundedAmount(pspReference);
    return refundedAmount + amount <= transaction.amount;
  }

  listAll(): Transaction[] {
    return Array.from(this.transactions.values());
  }

  listByStatus(status: string): Transaction[] {
    return this.listAll().filter((tx) => tx.status === status);
  }

  clear(): void {
    this.transactions.clear();
    this.capturedTransactions.clear();
    this.refundedTransactions.clear();
  }

  count(): number {
    return this.transactions.size;
  }
}
