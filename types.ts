
export enum EntryType {
  EXPENSE = 'EXPENSE',
  INCOME = 'INCOME',
  TRANSFER = 'TRANSFER',
  UNKNOWN = 'UNKNOWN'
}

export type CurrencyCode = 'USD' | 'PKR' | 'AED' | 'EUR' | 'GBP';

export interface FinancialEntry {
  id: string;
  rawText: string;
  amount: number | null; // This is the value in the user's MAIN currency
  category: string;
  type: EntryType;
  timestamp: number;
  isSynced: boolean;
  // New currency fields
  originalAmount?: number | null;
  originalCurrency?: string;
  exchangeRate?: number;
}

export interface AIProcessingResult {
  amount: number | null;
  category: string;
  type: EntryType;
  summary: string;
  currency?: string;
}
