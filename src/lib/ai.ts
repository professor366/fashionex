import { STYLIST_SYSTEM_INSTRUCTION } from "./constants";
import type { UserPreferences } from "./auth";

export type AiProvider = "gemini" | "openai";

export class AiNotConfiguredError extends Error {
  code = "AI_NOT_CONFIGURED";
  constructor(message?: string) {
    super(
      message ||
        "No live AI API key is configured on this server. Add GEMINI_API_KEY or OPENAI_API_KEY to .env.local to enable real AI vision analysis, styling recommendations, and outfit visualization."
    );
    this.name = "AiNotConfiguredError";
  }
}

export class AiRequestError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.name = "AiRequestError";
    this.status = status;
  }
}

export interface AiStatus {
  configured: boolean;
  provider: AiProvider | null;
  visionModel: string | null;
  imageModel: string | null;
  message: string;
}

export function getAiStatus(): AiStatus {
  const preferred = process.env.AI_PROVIDER?.toLowerCase();
  const hasGemini = Boolean(process.env.GEMINI_API_KEY);
  const hasOpenAi = Boolean(process.env.OPENAI_API_KEY);

  if ((preferred === "gemini" || !preferred) && hasGemini) {
    return {
      configured: true,
      provider: "gemini",
      visionModel: process.env.GEMINI_VISION_MODEL || "gemini-2.5-flash",
      imageModel: process.env.GEMINI_IMAGE_MODEL || "imagen-3.0-generate-002",
      message: "Live Google Gemini Vision & Imagen integration active.",
    };
  }
  if ((preferred === "openai" || !preferred) && hasOpenAi) {
    return {
      configured: true,
      provider: "openai",
      visionModel: process.env.OPENAI_VISION_MODEL || "gpt-4o-mini",
      imageModel: process.env.OPENAI_IMAGE_MODEL || "gpt-image-1",
      message: "Live OpenAI Vision & Image Generation integration active.",
    };
  }
  if (hasGemini) {
    return {
      configured: true,
      provider: "gemini",
      visionModel: process.env.GEMINI_VISION_MODEL || "gemini-2.5-flash",
      imageModel: process.env.GEMINI_IMAGE_MODEL || "imagen-3.0-generate-002",
      message: "Live Google Gemini Vision & Imagen integration active.",
    };
  }
  if (hasOpenAi) {
    return {
      configured: true,
      provider: "openai",
      visionModel: process.env.OPENAI_VISION_MODEL || "gpt-4o-mini",
      imageModel: process.env.OPENAI_IMAGE_MODEL || "gpt-image-1",
      message: "Live OpenAI Vision & Image Generation integration active.",
    };
  }

  return {
    configured: false,
    provider: null,
    visionModel: null,
    imageModel: null,
    message:
      "AI features require a live GEMINI_API_KEY or OPENAI_API_KEY in the server environment. Fashionex never displays fake AI ratings or hardcoded styling scores.",
  };
}

function extractJsonObject(raw: string): unknown {
  const trimmed = raw.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new AiRequestError("The AI model returned an unexpected format. Please try again.");
  }
  return JSON.parse(candidate.slice(start, end + 1));
}

async function callStructuredAi(params: {
  prompt: string;
  image?: { buffer: Buffer; mimeType: string };
}): Promise<{ data: unknown; provider: AiProvider; model: string }> {
  const status = getAiStatus();
  if (!status.configured || !status.provider || !status.visionModel) {
    throw new AiNotConfiguredError();
  }

  if (status.provider === "gemini") {
    const apiKey = process.env.GEMINI_API_KEY!;
    const model = status.visionModel;
    const parts: Array<Record<string, unknown>> = [{ text: params.prompt }];
    if (params.image) {
      parts.push({
        inline_data: {
          mime_type: params.image.mimeType,
          data: params.image.buffer.toString("base64"),
        },
      });
    }

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: STYLIST_SYSTEM_INSTRUCTION }],
          },
          contents: [{ role: "user", parts }],
          generationConfig: {
            temperature: 0.45,
            responseMimeType: "application/json",
          },
        }),
      }
    );

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new AiRequestError(
        `Gemini API request failed (${res.status}). ${errText.slice(0, 220)}`,
        res.status >= 400 && res.status < 500 ? 400 : 502
      );
    }

    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw new AiRequestError("Gemini returned an empty response. Please try another photo.");
    }
    return { data: extractJsonObject(text), provider: "gemini", model };
  }

  // OpenAI
  const apiKey = process.env.OPENAI_API_KEY!;
  const model = status.visionModel;
  const userContent: Array<Record<string, unknown>> = [{ type: "text", text: params.prompt }];
  if (params.image) {
    userContent.push({
      type: "image_url",
      image_url: {
        url: `data:${params.image.mimeType};base64,${params.image.buffer.toString("base64")}`,
      },
    });
  }

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.45,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: STYLIST_SYSTEM_INSTRUCTION },
        { role: "user", content: userContent },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new AiRequestError(
      `OpenAI API request failed (${res.status}). ${errText.slice(0, 220)}`,
      res.status >= 400 && res.status < 500 ? 400 : 502
    );
  }

  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = json.choices?.[0]?.message?.content;
  if (!text) {
    throw new AiRequestError("OpenAI returned an empty response. Please try another photo.");
  }
  return { data: extractJsonObject(text), provider: "openai", model };
}

export interface OutfitRatingAnalysis {
  overallScore: number;
  confidenceLevel: "high" | "medium" | "low";
  unidentifiedItems: string[];
  breakdown: {
    top: { item: string; score: number; feedback: string };
    bottom: { item: string; score: number; feedback: string };
    shoes: { item: string; score: number; feedback: string };
    accessories: { item: string; score: number; feedback: string };
    colorCombination: { score: number; feedback: string };
    overallCoordination: { score: number; feedback: string };
    occasionSuitability: { score: number; feedback: string };
  };
  whatLooksGood: string[];
  whatDoesntMatch: string[];
  whatShouldBeChanged: string[];
  howToImprove: string[];
  alternativeCombinations: Array<{ title: string; items: string[]; whyItWorks: string }>;
  stylistNote: string;
}

export async function analyzeOutfitImage(params: {
  imageBuffer: Buffer;
  mimeType: string;
  occasion: string;
  notes?: string;
  userPreferences?: UserPreferences;
}): Promise<{ analysis: OutfitRatingAnalysis; provider: AiProvider; model: string }> {
  const prompt = `Analyze the outfit in this uploaded photo strictly and honestly as a luxury fashion stylist.
Occasion requested by user: ${params.occasion || "Everyday / Smart Casual"}
Additional user note: ${params.notes || "None"}
User preferences (if available): ${JSON.stringify(params.userPreferences || {})}

If any item (shoes, pants/skirt, accessories, shirt/top) is NOT visible, blurry, cropped, or uncertain, DO NOT hallucinate it. Set its "item" to "Not clearly visible", lower "confidenceLevel", and explain it in "unidentifiedItems".

Return valid JSON matching this exact structure:
{
  "overallScore": number (0.0 to 10.0, one decimal place),
  "confidenceLevel": "high" | "medium" | "low",
  "unidentifiedItems": string[],
  "breakdown": {
    "top": { "item": string, "score": number, "feedback": string },
    "bottom": { "item": string, "score": number, "feedback": string },
    "shoes": { "item": string, "score": number, "feedback": string },
    "accessories": { "item": string, "score": number, "feedback": string },
    "colorCombination": { "score": number, "feedback": string },
    "overallCoordination": { "score": number, "feedback": string },
    "occasionSuitability": { "score": number, "feedback": string }
  },
  "whatLooksGood": string[],
  "whatDoesntMatch": string[],
  "whatShouldBeChanged": string[],
  "howToImprove": string[],
  "alternativeCombinations": [
    { "title": string, "items": string[], "whyItWorks": string }
  ],
  "stylistNote": string
}`;

  const result = await callStructuredAi({
    prompt,
    image: { buffer: params.imageBuffer, mimeType: params.mimeType },
  });

  return {
    analysis: result.data as OutfitRatingAnalysis,
    provider: result.provider,
    model: result.model,
  };
}

export interface RecommendedOutfit {
  title: string;
  stylePersonality: string;
  occasion: string;
  colorPalette: string[];
  pieces: Array<{ category: string; item: string; note: string }>;
  whyItWorks: string;
  budgetTip: string;
  visualizationPrompt: string;
}

export async function recommendOutfits(params: {
  presentation: string;
  ageRange: string;
  bodyProportions?: string;
  favoriteColors: string[];
  stylePreferences: string[];
  budget: string;
  occasion: string;
  weather: string;
  location: string;
  culturalNotes?: string;
}): Promise<{ outfits: RecommendedOutfit[]; stylistSummary: string; provider: AiProvider; model: string }> {
  const prompt = `Create 3 complete, realistic, culturally mindful outfit recommendations based on this client profile:
${JSON.stringify(params, null, 2)}

Return valid JSON matching this exact structure:
{
  "stylistSummary": string,
  "outfits": [
    {
      "title": string,
      "stylePersonality": string,
      "occasion": string,
      "colorPalette": string[],
      "pieces": [{ "category": string, "item": string, "note": string }],
      "whyItWorks": string,
      "budgetTip": string,
      "visualizationPrompt": string (detailed fashion photography prompt describing the flatlay or lookbook outfit without text/watermarks)
    }
  ]
}`;

  const result = await callStructuredAi({ prompt });
  const parsed = result.data as { stylistSummary: string; outfits: RecommendedOutfit[] };
  return {
    stylistSummary: parsed.stylistSummary || "",
    outfits: Array.isArray(parsed.outfits) ? parsed.outfits : [],
    provider: result.provider,
    model: result.model,
  };
}

export async function generateOutfitCombinations(params: {
  selectedCategories: string[];
  stylePersonality: string;
  occasion: string;
  season: string;
  budget: string;
  colors: string[];
  notes?: string;
}): Promise<{ outfits: RecommendedOutfit[]; stylingNotes: string; provider: AiProvider; model: string }> {
  const prompt = `Design 3 distinct, trend-aware, wearable outfit combinations that prominently feature these selected clothing & accessory categories:
Selected categories: ${params.selectedCategories.join(", ")}
Style personality: ${params.stylePersonality}
Occasion: ${params.occasion}
Season: ${params.season}
Budget tier: ${params.budget}
Preferred colors: ${params.colors.join(", ") || "Neutral black, white, soft lavender"}
Additional notes: ${params.notes || "None"}

Return valid JSON matching this exact structure:
{
  "stylingNotes": string,
  "outfits": [
    {
      "title": string,
      "stylePersonality": string,
      "occasion": string,
      "colorPalette": string[],
      "pieces": [{ "category": string, "item": string, "note": string }],
      "whyItWorks": string,
      "budgetTip": string,
      "visualizationPrompt": string
    }
  ]
}`;

  const result = await callStructuredAi({ prompt });
  const parsed = result.data as { stylingNotes: string; outfits: RecommendedOutfit[] };
  return {
    stylingNotes: parsed.stylingNotes || "",
    outfits: Array.isArray(parsed.outfits) ? parsed.outfits : [],
    provider: result.provider,
    model: result.model,
  };
}

export async function suggestFromWardrobe(params: {
  items: Array<{ id: string; name: string; category: string; color: string; season: string; notes?: string | null }>;
  occasion: string;
  season: string;
  stylePersonality: string;
}): Promise<{ outfits: RecommendedOutfit[]; missingPiecesAdvice: string; provider: AiProvider; model: string }> {
  const prompt = `Build 3 complete outfits using ONLY the garments currently owned in the user's digital wardrobe below. Do not invent items they do not own inside "pieces" — if a key item (like formal shoes or outerwear) is missing, mention it cleanly in "missingPiecesAdvice".

Owned wardrobe items:
${JSON.stringify(params.items, null, 2)}

Target occasion: ${params.occasion}
Season: ${params.season}
Preferred style vibe: ${params.stylePersonality}

Return valid JSON matching this exact structure:
{
  "missingPiecesAdvice": string,
  "outfits": [
    {
      "title": string,
      "stylePersonality": string,
      "occasion": string,
      "colorPalette": string[],
      "pieces": [{ "category": string, "item": string, "note": string }],
      "whyItWorks": string,
      "budgetTip": string,
      "visualizationPrompt": string
    }
  ]
}`;

  const result = await callStructuredAi({ prompt });
  const parsed = result.data as { missingPiecesAdvice: string; outfits: RecommendedOutfit[] };
  return {
    missingPiecesAdvice: parsed.missingPiecesAdvice || "",
    outfits: Array.isArray(parsed.outfits) ? parsed.outfits : [],
    provider: result.provider,
    model: result.model,
  };
}

export async function visualizeOutfitImage(params: {
  prompt: string;
}): Promise<{ buffer: Buffer; mimeType: string; provider: AiProvider; model: string }> {
  const status = getAiStatus();
  if (!status.configured || !status.provider || !status.imageModel) {
    throw new AiNotConfiguredError(
      "Outfit visualization requires GEMINI_API_KEY (Imagen) or OPENAI_API_KEY (gpt-image-1) configured on the server."
    );
  }

  const editorialPrompt = `Luxury high-fashion studio editorial lookbook photograph, crisp alabaster minimalist background, soft natural daylight, black white and subtle soft purple accents, sharp fabric textures, zero text, zero watermarks: ${params.prompt}`;

  if (status.provider === "gemini") {
    const apiKey = process.env.GEMINI_API_KEY!;
    const model = status.imageModel;
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:predict`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          instances: [{ prompt: editorialPrompt }],
          parameters: { sampleCount: 1, aspectRatio: "3:4" },
        }),
      }
    );

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new AiRequestError(
        `Gemini Imagen generation failed (${res.status}). ${errText.slice(0, 220)}`,
        res.status >= 400 && res.status < 500 ? 400 : 502
      );
    }

    const json = (await res.json()) as {
      predictions?: Array<{ bytesBase64Encoded?: string; mimeType?: string }>;
    };
    const b64 = json.predictions?.[0]?.bytesBase64Encoded;
    const mimeType = json.predictions?.[0]?.mimeType || "image/png";
    if (!b64) {
      throw new AiRequestError("Imagen did not return an image. Check model access for your API key.");
    }
    return { buffer: Buffer.from(b64, "base64"), mimeType, provider: "gemini", model };
  }

  // OpenAI image generation
  const apiKey = process.env.OPENAI_API_KEY!;
  const model = status.imageModel;
  const res = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      prompt: editorialPrompt,
      size: "1024x1536",
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new AiRequestError(
      `OpenAI image generation failed (${res.status}). ${errText.slice(0, 220)}`,
      res.status >= 400 && res.status < 500 ? 400 : 502
    );
  }

  const json = (await res.json()) as {
    data?: Array<{ b64_json?: string; url?: string }>;
  };
  const first = json.data?.[0];
  if (first?.b64_json) {
    return { buffer: Buffer.from(first.b64_json, "base64"), mimeType: "image/png", provider: "openai", model };
  }
  if (first?.url) {
    const imgRes = await fetch(first.url);
    const arr = await imgRes.arrayBuffer();
    return {
      buffer: Buffer.from(arr),
      mimeType: imgRes.headers.get("content-type") || "image/png",
      provider: "openai",
      model,
    };
  }
  throw new AiRequestError("OpenAI did not return generated image data.");
}
