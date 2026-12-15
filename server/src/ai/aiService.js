import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.js';
import { AIUsage } from '../models/AIUsage.js';

const DEFAULT_MODEL = 'gemini-2.5-flash';

function estimateCost(inputTokens, outputTokens) {
  return Number(((inputTokens * 0.15 + outputTokens * 0.6) / 1_000_000).toFixed(6));
}

function isRateLimitError(err) {
  const msg = String(err?.message || err || '');
  return err?.status === 429 || err?.code === 429 || msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED');
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function logUsage({ userId, feature, model, inputTokens = 0, outputTokens = 0, status, errorMessage = '' }) {
  try {
    await AIUsage.create({
      userId: userId || null,
      feature,
      model,
      inputTokens,
      outputTokens,
      costUsd: status === 'mock' ? 0 : estimateCost(inputTokens, outputTokens),
      status,
      errorMessage: errorMessage.slice(0, 500),
    });
  } catch {
    // Never fail the request because of usage logging
  }
}

export function isAiMockMode() {
  return env.NODE_ENV === 'test' || env.AI_MOCK === 'true' || !env.GEMINI_API_KEY;
}

export async function generateStructured({
  feature,
  userId,
  prompt,
  schema,
  mockFn,
  systemInstruction = 'You are an expert brand content strategist. Respond ONLY with valid JSON matching the requested schema.',
}) {
  const model = env.GEMINI_MODEL || DEFAULT_MODEL;

  if (isAiMockMode()) {
    const mockResult = await mockFn();
    const validated = schema.parse(mockResult);
    await logUsage({ userId, feature, model: `${model} (mock)`, status: 'mock' });
    return { data: validated, mock: true, model };
  }

  const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  let lastError = null;
  let rateLimitAttempts = 0;
  let parseAttempts = 0;

  while (parseAttempts < 2) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
        },
      });

      const rawText = response.text || '';
      const usage = response.usageMetadata || {};
      const inputTokens = usage.promptTokenCount || 0;
      const outputTokens = usage.candidatesTokenCount || 0;

      const parsedJson = JSON.parse(rawText);
      const validated = schema.parse(parsedJson);

      await logUsage({ userId, feature, model, inputTokens, outputTokens, status: 'success' });
      return { data: validated, mock: false, model, inputTokens, outputTokens };
    } catch (err) {
      lastError = err;
      if (isRateLimitError(err) && rateLimitAttempts < 2) {
        rateLimitAttempts += 1;
        await sleep(500 * Math.pow(2, rateLimitAttempts - 1));
        continue;
      }
      parseAttempts += 1;
      if (parseAttempts >= 2) break;
    }
  }

  await logUsage({
    userId,
    feature,
    model,
    status: 'error',
    errorMessage: lastError?.message || 'AI generation failed',
  });
  if (mockFn) {
    const mockResult = await mockFn();
    const validated = schema.parse(mockResult);
    return { data: validated, mock: true, fallback: true, model, error: lastError?.message };
  }
  throw lastError;
}
