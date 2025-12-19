
import { GoogleGenAI, Type } from "@google/genai";
import { VerificationResult } from "../types";

// Fix: Use process.env.API_KEY directly for initialization as per guidelines
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function verifyWithGemini(
  imageBase64: string, 
  description: string
): Promise<VerificationResult> {
  // Fix: Upgraded to gemini-3-pro-preview for complex hazard validation and multimodal reasoning
  const model = 'gemini-3-pro-preview';

  const systemInstruction = `You are a Crisis Validator for an emergency response app. Analyze the provided image and user description.
  1. Determine if there is a visible hazard (Fire, Flood, Accident, Roadblock, etc.).
  2. Check if the image matches the user's description.
  3. Rate the severity from 1 to 10.
  4. Categorize the hazard.
  
  Return strictly JSON in this format: 
  { 
    "verified": boolean, 
    "severity": number, 
    "category": "Fire" | "Flood" | "Accident" | "Roadblock" | "Other", 
    "summary": "Short 1-sentence summary of the hazard" 
  }`;

  const prompt = `User Description: ${description}`;

  const response = await ai.models.generateContent({
    model,
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: 'image/jpeg',
            data: imageBase64.split(',')[1] || imageBase64,
          }
        },
        { text: prompt }
      ]
    },
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          verified: { 
            type: Type.BOOLEAN,
            description: "Whether the AI confirms the presence of a hazard."
          },
          severity: { 
            type: Type.NUMBER,
            description: "Impact level from 1 (low) to 10 (catastrophic)."
          },
          category: { 
            type: Type.STRING,
            description: "Type of hazard identified.",
            enum: ['Fire', 'Flood', 'Accident', 'Roadblock', 'Other']
          },
          summary: { 
            type: Type.STRING,
            description: "A concise summary of the visual evidence."
          }
        },
        required: ['verified', 'severity', 'category', 'summary']
      }
    }
  });

  // Fix: Access response.text property directly (not as a method) and handle undefined
  const text = response.text;
  if (!text) {
    throw new Error("AI verification failed: No response content received from the model.");
  }

  try {
    const data = JSON.parse(text);
    return data as VerificationResult;
  } catch (error) {
    console.error("Failed to parse Gemini response", error);
    throw new Error("AI verification failed to produce valid JSON data.");
  }
}