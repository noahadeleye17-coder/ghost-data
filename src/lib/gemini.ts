import "server-only";
import { ApiError, GoogleGenAI } from "@google/genai";

/** Tried in order. If one is busy (503) or rate-limited (429), move to the next. */
export function geminiModels(): string[] {
  return (process.env.GEMINI_MODELS ?? "gemini-3.8-flash,gemini-3.5-flash,gemini-3.5-flash-lite")
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);
}

export function isBusy(err: unknown): boolean {
  return err instanceof ApiError && (err.status === 429 || err.status === 503 || err.status === 500);
}

/** Null if GEMINI_API_KEY isn't set. Callers fall back to something sensible. */
export function geminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("GEMINI_API_KEY is not set");
    return null;
  }
  return new GoogleGenAI({ apiKey });
}
