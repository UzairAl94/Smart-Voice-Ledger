
import React, { useState, useEffect, useCallback } from 'react';
import { FinancialEntry, CurrencyCode } from './types';
import { storageService } from './services/storageService';
import EntryCard from './components/EntryCard';
import VoiceRecorder from './components/VoiceRecorder';

const App: React.FC = () => {
  const [entries, setEntries] = useState<FinancialEntry[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [mainCurrency, setMainCurrency] = useState<CurrencyCode>('USD');
  const [showSettings, setShowSettings] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    const savedEntries = storageService.getEntries();
    const savedSettings = storageService.getSettings();
    setEntries(savedEntries);
    setMainCurrency(savedSettings.mainCurrency);
    setIsLoaded(true);
  }, []);

  const handleNewEntry = useCallback((entry: FinancialEntry) => {
    setEntries(prev => [entry, ...prev]);
    storageService.saveEntry(entry);
    if ('vibrate' in navigator) navigator.vibrate(50);
  }, []);

  const handleDeleteEntry = (id: string) => {
    setEntries(prev => prev.filter(e => e.id !== id));
    storageService.deleteEntry(id);
    if ('vibrate' in navigator) navigator.vibrate(10);
  };

  const handleResetData = () => {
    if (confirmReset) {
      storageService.clearAll();
      setEntries([]);
      setShowSettings(false);
      setConfirmReset(false);
      if ('vibrate' in navigator) navigator.vibrate([50, 50, 50]);
    } else {
      setConfirmReset(true);
      // Reset confirmation state after 3 seconds if not clicked
      setTimeout(() => setConfirmReset(false), 3000);
    }
  };

  const handleCurrencyChange = (code: CurrencyCode) => {
    setMainCurrency(code);
    storageService.saveSettings({ mainCurrency: code });
  };

  const totalBalance = entries.reduce((acc, curr) => {
    if (curr.amount === null) return acc;
    if (curr.type === 'INCOME') return acc + curr.amount;
    if (curr.type === 'EXPENSE') return acc - curr.amount;
    return acc;
  }, 0);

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

  // Reset confirm state when modal closes
  useEffect(() => {
    if (!showSettings) setConfirmReset(false);
  }, [showSettings]);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col max-w-lg mx-auto shadow-2xl relative overflow-hidden">
      {/* Header */}
      <header className="bg-indigo-600 text-white pt-10 pb-16 px-6 sticky top-0 z-10 shadow-xl rounded-b-[2.5rem]">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-2xl font-black tracking-tighter">FINANCE<span className="text-indigo-300">VOICE</span></h1>
            <p className="text-indigo-200 text-[10px] font-bold tracking-widest uppercase">Smart Audio Journal</p>
          </div>
          <button 
            onClick={() => setShowSettings(true)}
            className="bg-white/10 hover:bg-white/20 transition-colors p-2.5 rounded-2xl backdrop-blur-lg"
          >
             <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </button>
        </div>
        
        <div className="bg-white/10 backdrop-blur-xl rounded-3xl p-6 border border-white/20 shadow-inner">
          <p className="text-white/60 text-[11px] font-bold uppercase tracking-widest mb-1">Captured Value ({mainCurrency})</p>
          <div className="flex items-baseline space-x-2">
            <span className="text-4xl font-black">{getCurrencySymbol(mainCurrency)}{totalBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            <span className="text-xs text-white/40 bg-white/5 px-2 py-1 rounded-full font-bold">NET</span>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 overflow-y-auto px-6 py-8 pb-48 -mt-8 relative z-0">
        <div className="flex justify-between items-center mb-6 px-1">
          <h2 className="text-slate-900 font-bold text-lg">Timeline</h2>
          <div className="flex items-center space-x-2">
            <span className="text-[10px] font-black text-slate-400 bg-slate-100 px-2 py-1 rounded-md">{entries.length} LOGS</span>
          </div>
        </div>

        {entries.length === 0 && isLoaded ? (
          <div className="flex flex-col items-center justify-center h-64 text-slate-300 animate-in fade-in zoom-in duration-500">
            <div className="bg-white p-8 rounded-full shadow-sm mb-6 border border-slate-50">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </svg>
            </div>
            <p className="text-center text-sm font-medium max-w-[200px] leading-relaxed">
              Nothing captured yet. Tap the button and speak.
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            {entries.map(entry => (
              <EntryCard 
                key={entry.id} 
                entry={entry} 
                onDelete={handleDeleteEntry}
                mainCurrency={mainCurrency}
              />
            ))}
          </div>
        )}
      </main>

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 z-[60] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-6 animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-sm rounded-3xl shadow-2xl overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <h3 className="font-bold text-lg text-slate-800">Settings</h3>
              <button onClick={() => setShowSettings(false)} className="p-2 text-slate-400 hover:text-slate-600">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-6 space-y-6">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Main Currency</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['USD', 'PKR', 'AED', 'EUR', 'GBP'] as CurrencyCode[]).map(code => (
                    <button
                      key={code}
                      onClick={() => handleCurrencyChange(code)}
                      className={`py-3 rounded-xl text-sm font-bold border-2 transition-all ${mainCurrency === code ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-100 text-slate-600 hover:border-slate-200'}`}
                    >
                      {code}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Data Management</label>
                <button 
                  onClick={handleResetData}
                  className={`w-full py-4 font-bold rounded-xl border transition-all flex items-center justify-center gap-2
                    ${confirmReset 
                      ? 'bg-red-600 text-white border-red-600 hover:bg-red-700' 
                      : 'bg-rose-50 text-rose-600 border-rose-100 hover:bg-rose-100'
                    }`}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                  {confirmReset ? 'Tap Again to Confirm Delete' : 'Reset All Records'}
                </button>
              </div>
            </div>
            <div className="p-6 bg-slate-50 border-t border-slate-100 text-center">
              <p className="text-xs text-slate-400 font-medium">FinanceVoice v1.1.0</p>
            </div>
          </div>
        </div>
      )}

      {/* Voice Interface */}
      <VoiceRecorder onNewEntry={handleNewEntry} mainCurrency={mainCurrency} />

      {/* Offline Status */}
      {!navigator.onLine && (
        <div className="fixed top-0 left-0 right-0 bg-rose-500 text-white text-[10px] font-bold text-center py-1 z-[100] uppercase tracking-widest shadow-md">
          Offline - Real-time processing limited
        </div>
      )}
    </div>
  );
};

export default App;
