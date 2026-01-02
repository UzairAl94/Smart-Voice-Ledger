
import React, { useState, useRef } from 'react';
import { GoogleGenAI, Modality } from "@google/genai";
import { FinancialEntry, EntryType, CurrencyCode } from '../types';
import { currencyService } from '../services/currencyService';

interface VoiceRecorderProps {
  onNewEntry: (entry: FinancialEntry) => void;
  mainCurrency: CurrencyCode;
}

// Audio Helpers
function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function createBlob(data: Float32Array): any {
  const l = data.length;
  const int16 = new Int16Array(l);
  for (let i = 0; i < l; i++) {
    int16[i] = data[i] * 32768;
  }
  return {
    data: encode(new Uint8Array(int16.buffer)),
    mimeType: 'audio/pcm;rate=16000',
  };
}

const VoiceRecorder: React.FC<VoiceRecorderProps> = ({ onNewEntry, mainCurrency }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const sessionRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const startLiveSession = async () => {
    try {
      setLiveTranscript('');
      setIsRecording(true);
      
      const apiKey = process.env.API_KEY;
      if (!apiKey) {
        throw new Error("API Key is missing in environment.");
      }

      const ai = new GoogleGenAI({ apiKey });
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      audioContextRef.current = audioContext;

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: {
          onopen: () => {
            const source = audioContext.createMediaStreamSource(stream);
            const scriptProcessor = audioContext.createScriptProcessor(4096, 1, 1);
            
            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const pcmBlob = createBlob(inputData);
              sessionPromise.then((session) => {
                session.sendRealtimeInput({ media: pcmBlob });
              }).catch(err => console.error("Real-time send error:", err));
            };
            
            source.connect(scriptProcessor);
            scriptProcessor.connect(audioContext.destination);
          },
          onmessage: async (message: any) => {
            if (message.serverContent?.inputTranscription) {
              const text = message.serverContent.inputTranscription.text;
              if (text) {
                  setLiveTranscript(prev => prev + ' ' + text);
              }
            }
          },
          onerror: (e: any) => console.error('Live session error:', e),
          onclose: () => console.log('Live session closed'),
        },
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
        },
      });

      sessionRef.current = await sessionPromise;
    } catch (err) {
      console.error("Session start failed:", err);
      setIsRecording(false);
      alert("Microphone or session error. Please check permissions and connection.");
    }
  };

  const stopLiveSession = async () => {
    setIsRecording(false);
    setIsProcessing(true);
    
    if (sessionRef.current) {
      try { sessionRef.current.close(); } catch (e) {}
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
    }
    if (audioContextRef.current) {
      await audioContextRef.current.close().catch(() => {});
    }

    if (liveTranscript.trim()) {
      await finalizeEntry(liveTranscript);
    } else {
      setIsProcessing(false);
    }
  };

  const finalizeEntry = async (text: string) => {
    try {
      const apiKey = process.env.API_KEY;
      if (!apiKey) throw new Error("API Key missing");

      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Analyze this financial transcript: "${text}". 
        Extract details in JSON format.
        Your output MUST be a valid JSON object.
        
        Fields:
        1. amount (number or null)
        2. category (one word string)
        3. type (one of: EXPENSE, INCOME, TRANSFER)
        4. summary (clean transcription).
        5. currency (ISO code e.g., USD, PKR, AED, EUR). If the user does not specify a currency, assume it is "${mainCurrency}".
        `,
        config: {
          responseMimeType: "application/json",
        }
      });
      
      const result = JSON.parse(response.text || '{}');
      
      const detectedCurrency = result.currency || mainCurrency;
      const originalAmount = typeof result.amount === 'number' ? result.amount : null;
      let finalAmount = originalAmount;
      let exchangeRate = 1;

      // Perform conversion if currencies match valid codes and differ
      if (originalAmount && detectedCurrency !== mainCurrency) {
        try {
          exchangeRate = await currencyService.getExchangeRate(detectedCurrency, mainCurrency);
          finalAmount = originalAmount * exchangeRate;
        } catch (err) {
          console.warn("Currency conversion failed, using original amount", err);
        }
      }

      onNewEntry({
        id: crypto.randomUUID(),
        rawText: result.summary || text,
        amount: finalAmount,
        category: result.category || 'Uncategorized',
        type: (Object.values(EntryType) as string[]).includes(result.type) ? result.type as EntryType : EntryType.UNKNOWN,
        timestamp: Date.now(),
        isSynced: false,
        originalAmount: originalAmount,
        originalCurrency: detectedCurrency,
        exchangeRate: exchangeRate
      });
    } catch (e) {
      console.error("AI finalization error:", e);
      onNewEntry({
        id: crypto.randomUUID(),
        rawText: text,
        amount: null,
        category: 'Uncategorized',
        type: EntryType.UNKNOWN,
        timestamp: Date.now(),
        isSynced: false
      });
    } finally {
      setIsProcessing(false);
      setLiveTranscript('');
    }
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 p-6 pointer-events-none z-50">
      <div className="max-w-md mx-auto flex flex-col items-center pointer-events-auto">
        
        {(isRecording || liveTranscript) && (
          <div className="mb-6 w-full bg-white/90 backdrop-blur-xl border border-indigo-100 rounded-2xl p-4 shadow-2xl animate-in slide-in-from-bottom-4 duration-300">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-left">Live Recording</span>
            </div>
            <p className="text-slate-700 text-sm leading-relaxed italic min-h-[1.5rem]">
              {liveTranscript || 'Start speaking...'}
            </p>
          </div>
        )}

        {isProcessing && (
          <div className="mb-4 flex items-center bg-indigo-600 text-white px-5 py-2.5 rounded-full text-xs font-bold shadow-lg animate-bounce">
            <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Saving Log...
          </div>
        )}

        <div className="relative">
          {isRecording && (
            <div className="absolute inset-0 rounded-full border-4 border-indigo-200 pulse-animation scale-150"></div>
          )}
          <button
            onClick={isRecording ? stopLiveSession : startLiveSession}
            disabled={isProcessing}
            className={`
              relative w-24 h-24 rounded-full flex items-center justify-center shadow-2xl transition-all duration-300 transform active:scale-90 z-10
              ${isRecording ? 'bg-red-500 shadow-red-200' : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200'}
              ${isProcessing ? 'opacity-50 grayscale cursor-not-allowed' : ''}
            `}
          >
            {isRecording ? (
              <div className="w-10 h-10 bg-white rounded-xl shadow-inner"></div>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-white" viewBox="0 0 20 20" fill="currentColor">
                <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM7 9a3 3 0 116 0v2a3 3 0 11-6 0V9z" clipRule="evenodd" />
              </svg>
            )}
          </button>
        </div>
        
        <p className="mt-4 text-slate-500 text-xs font-bold uppercase tracking-widest opacity-70">
          {isRecording ? 'Stop' : 'Tap and Speak'}
        </p>
      </div>
    </div>
  );
};

export default VoiceRecorder;
