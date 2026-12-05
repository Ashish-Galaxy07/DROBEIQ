import "server-only";

import { GoogleGenAI, Type, type Schema } from "@google/genai";
import { OCCASIONS, OUTFIT_SLOTS, SEASONS } from "@/types/database";

const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const GEMINI_TIMEOUT_MS = 20_000;

function sanitizeErrorReason(rawMessage: string): string {
  return rawMessage
    .replace(/AIza[0-9A-Za-z_-]+/g, "[REDACTED_KEY]")
    .replace(/AQ\.[0-9A-Za-z._-]+/g, "[REDACTED_KEY]")
    .replace(/Bearer\s+[0-9A-Za-z._-]+/gi, "Bearer [REDACTED]")
    .replace(/([?&]key=)[^&\s]+/gi, "$1[REDACTED]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 300);
}

function getSanitizedGeminiError(error: unknown): {
  name: string;
  status: number | null;
  reason: string;
} {
  if (!(error instanceof Error)) {
    return {
      name: "UnknownError",
      status: null,
      reason: "Non-Error exception thrown by Gemini SDK.",
    };
  }

  const record = error as Error & { status?: unknown; statusCode?: unknown };
  const rawStatus =
    typeof record.status === "number"
      ? record.status
      : typeof record.statusCode === "number"
        ? record.statusCode
        : null;

  return {
    name: error.name || "Error",
    status: rawStatus,
    reason: sanitizeErrorReason(error.message || "Unknown Gemini error."),
  };
}

export function getGeminiConfig() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;

  return {
    apiKey: apiKey || null,
    model,
  };
}

export function isGeminiConfigured(): boolean {
  const { apiKey } = getGeminiConfig();
  return Boolean(apiKey && !apiKey.includes("your-gemini-api-key"));
}

const STYLIST_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  required: ["reply", "suggestedOutfits", "wardrobeGaps"],
  properties: {
    reply: {
      type: Type.STRING,
      description:
        "Warm, concise editorial styling answer tailored to the user's request and owned wardrobe.",
    },
    suggestedOutfits: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: [
          "title",
          "occasion",
          "season",
          "topId",
          "bottomId",
          "footwearId",
          "explanation",
          "whyItWorks",
        ],
        properties: {
          title: { type: Type.STRING },
          occasion: { type: Type.STRING, enum: [...OCCASIONS] },
          season: { type: Type.STRING, enum: [...SEASONS] },
          topId: { type: Type.STRING },
          bottomId: { type: Type.STRING },
          footwearId: { type: Type.STRING },
          outerwearId: { type: Type.STRING, nullable: true },
          accessoryId: { type: Type.STRING, nullable: true },
          explanation: { type: Type.STRING },
          whyItWorks: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
      },
    },
    outfitFeedback: {
      type: Type.OBJECT,
      nullable: true,
      required: ["outfitId", "strengths", "improvements", "swapSuggestions"],
      properties: {
        outfitId: { type: Type.STRING },
        strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
        improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
        swapSuggestions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            required: ["slot", "suggestedItemId", "reason"],
            properties: {
              slot: { type: Type.STRING, enum: [...OUTFIT_SLOTS] },
              suggestedItemId: { type: Type.STRING },
              reason: { type: Type.STRING },
            },
          },
        },
      },
    },
    wardrobeGaps: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
};

export async function generateStylistJson({
  prompt,
  systemInstruction,
}: {
  prompt: string;
  systemInstruction: string;
}): Promise<{ text: string; model: string }> {
  const { apiKey, model } = getGeminiConfig();
  if (!apiKey || apiKey.includes("your-gemini-api-key")) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  const ai = new GoogleGenAI({ apiKey });

  let response;
  try {
    response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: STYLIST_RESPONSE_SCHEMA,
        temperature: 0.4,
        maxOutputTokens: 1600,
        abortSignal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
      },
    });
  } catch (error) {
    console.error("[AI Stylist] Gemini API call failed:", {
      model,
      ...getSanitizedGeminiError(error),
    });
    throw error;
  }

  const text = response.text?.trim();
  if (!text) {
    console.error("[AI Stylist] Gemini API returned empty candidate text:", {
      model,
    });
    throw new Error("Gemini returned an empty response.");
  }

  return { text, model };
}
