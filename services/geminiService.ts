
import { GoogleGenAI, Type } from "@google/genai";
import { AIProcessingResult, EntryType } from "../types";

export const processVoiceEntry = async (audioBase64: string, mimeType: string): Promise<AIProcessingResult> => {
  const apiKey = process.env.API_KEY;
  const ai = new GoogleGenAI({ apiKey });
  const model = 'gemini-3-flash-preview';
  
  const prompt = `Analyze this audio recording of a financial transaction. 
  Extract the following information in JSON format:
  1. amount: The numerical value mentioned (e.g., 50.00). Use null if not found.
  2. category: A short one-word or two-word category (e.g., Food, Transport, Rent, Salary).
  3. type: One of 'EXPENSE', 'INCOME', 'TRANSFER', or 'UNKNOWN'.
  4. summary: A short, clean transcription of what was said (e.g., "Bought coffee for 5 dollars").`;

  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        parts: [
          { inlineData: { data: audioBase64, mimeType } },
          { text: prompt }
        ]
      }
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          amount: { type: Type.NUMBER },
          category: { type: Type.STRING },
          type: { 
            type: Type.STRING,
            enum: ['EXPENSE', 'INCOME', 'TRANSFER', 'UNKNOWN']
          },
          summary: { type: Type.STRING }
        },
        required: ["amount", "category", "type", "summary"]
      }
    }
  });

  try {
    const result = JSON.parse(response.text || '{}');
    return result as AIProcessingResult;
  } catch (error) {
    console.error("Failed to parse AI response", error);
    return {
      amount: null,
      category: "Uncategorized",
      type: EntryType.UNKNOWN,
      summary: "Could not process audio clearly"
    };
  }
};
