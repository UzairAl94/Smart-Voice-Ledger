
import { FinancialEntry, CurrencyCode } from '../types';

const STORAGE_KEY = 'finance_voice_entries';
const SETTINGS_KEY = 'finance_voice_settings';

interface AppSettings {
  mainCurrency: CurrencyCode;
}

const DEFAULT_SETTINGS: AppSettings = {
  mainCurrency: 'USD'
};

export const storageService = {
  getEntries: (): FinancialEntry[] => {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return [];
    try {
      return JSON.parse(data);
    } catch {
      return [];
    }
  },

  saveEntry: (entry: FinancialEntry): void => {
    const entries = storageService.getEntries();
    const updated = [entry, ...entries];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  },

  updateEntry: (id: string, updates: Partial<FinancialEntry>): void => {
    const entries = storageService.getEntries();
    const updated = entries.map(e => e.id === id ? { ...e, ...updates } : e);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  },

  deleteEntry: (id: string): void => {
    const entries = storageService.getEntries();
    const updated = entries.filter(e => e.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  },

  clearAll: (): void => {
    localStorage.removeItem(STORAGE_KEY);
  },

  // Settings Methods
  getSettings: (): AppSettings => {
    const data = localStorage.getItem(SETTINGS_KEY);
    if (!data) return DEFAULT_SETTINGS;
    try {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(data) };
    } catch {
      return DEFAULT_SETTINGS;
    }
  },

  saveSettings: (settings: AppSettings): void => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }
};
