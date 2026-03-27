import { GoogleGenAI, Type } from "@google/genai";
import { Area } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function detectAreaFromAddress(address: string, areas: Area[]): Promise<string | null> {
  if (!address || areas.length === 0) return null;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Given the address: "${address}", and the following list of areas: ${JSON.stringify(areas.map(a => ({ id: a.id, area: a.area, district: a.district })))}, identify the most likely area ID. Return ONLY the ID as a string. If no match is found, return "null".`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.STRING,
          description: "The ID of the matched area or 'null'",
        },
      },
    });

    const result = response.text.trim().replace(/['"]/g, '');
    return result === "null" ? null : result;
  } catch (error) {
    console.error("AI Area Detection Error:", error);
    return null;
  }
}

export async function suggestAddress(input: string): Promise<string[]> {
  if (input.length < 3) return [];

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Suggest 5 likely full addresses in Bangladesh based on the partial input: "${input}". Return as a JSON array of strings.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
      },
    });

    return JSON.parse(response.text);
  } catch (error) {
    console.error("AI Address Suggestion Error:", error);
    return [];
  }
}
