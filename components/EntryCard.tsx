
import React from 'react';
import { FinancialEntry, EntryType, CurrencyCode } from '../types';

interface EntryCardProps {
  entry: FinancialEntry;
  onDelete: (id: string) => void;
  mainCurrency: CurrencyCode;
}

const EntryCard: React.FC<EntryCardProps> = ({ entry, onDelete, mainCurrency }) => {
  const getBadgeColor = (type: EntryType) => {
    switch (type) {
      case EntryType.INCOME: return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      case EntryType.EXPENSE: return 'bg-rose-50 text-rose-700 border-rose-100';
      case EntryType.TRANSFER: return 'bg-sky-50 text-sky-700 border-sky-100';
      default: return 'bg-slate-50 text-slate-700 border-slate-100';
    }
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const hasConversion = entry.originalCurrency && entry.originalCurrency !== mainCurrency && entry.exchangeRate && entry.exchangeRate !== 1;

  const getCurrencySymbol = (code: string) => {
    switch(code) {
        case 'USD': return '$';
        case 'EUR': return '€';
        case 'GBP': return '£';
        case 'PKR': return 'Rs';
        case 'AED': return 'AED';
        default: return code;
    }
  };

  const formatExchangeRate = (rate: number) => {
    // For very small rates (like PKR to USD), we need more precision
    if (rate < 0.001) return rate.toFixed(6);
    if (rate < 1) return rate.toFixed(4);
    return rate.toFixed(2);
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 mb-4 active:bg-slate-50 transition-colors">
      <div className="flex justify-between items-start mb-3">
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border uppercase tracking-wider ${getBadgeColor(entry.type)}`}>
          {entry.type}
        </span>
        <button 
          onPointerDown={(e) => {
            e.preventDefault();
            onDelete(entry.id);
          }}
          className="p-2 -mr-2 text-slate-300 hover:text-rose-500 transition-colors rounded-full active:bg-rose-50"
          aria-label="Delete entry"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
        </button>
      </div>
      
      <div className="flex justify-between items-end gap-4">
        <div className="flex-1 min-w-0">
          <p className="text-slate-800 font-semibold text-base leading-snug mb-1 truncate capitalize">
            {entry.rawText || 'Empty Note'}
          </p>
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center text-[11px] font-medium text-slate-400">
                <span className="text-indigo-500 uppercase">{entry.category}</span>
                <span className="mx-2">•</span>
                <span>{formatDate(entry.timestamp)}</span>
            </div>
            
            {hasConversion && (
               <div className="text-[10px] text-slate-400 font-medium">
                  Orig: {getCurrencySymbol(entry.originalCurrency!)} {entry.originalAmount?.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})} @ {formatExchangeRate(entry.exchangeRate || 0)}
               </div>
            )}
          </div>
        </div>
        
        <div className="text-right flex-shrink-0">
          <p className={`text-xl font-extrabold tracking-tight ${entry.type === EntryType.INCOME ? 'text-emerald-600' : 'text-slate-900'}`}>
            {entry.amount !== null ? `${getCurrencySymbol(mainCurrency)}${entry.amount.toFixed(2)}` : '—'}
          </p>
        </div>
      </div>
    </div>
  );
};

export default EntryCard;
