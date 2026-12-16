import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.js';
import { AIUsage } from '../models/AIUsage.js';

const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
const DEFAULT_GROK_MODEL = 'grok-3-mini';
const GROK_API_URL = 'https://api.x.ai/v1/chat/completions';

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

function extractJsonText(rawText) {
  const trimmed = String(rawText || '').trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*\n?([\s\S]*?)\n?```$/i);
  if (fenceMatch) return fenceMatch[1].trim();
  return trimmed;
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

export function isAiMockMode(runtimeEnv = env) {
  if (runtimeEnv.NODE_ENV === 'test') return true;
  if (runtimeEnv.AI_MOCK === 'true') return true;
  return !runtimeEnv.GEMINI_API_KEY && !runtimeEnv.GROK_API_KEY;
}

async function runWithRetries(attemptFn) {
  let rateLimitAttempts = 0;
  let parseAttempts = 0;
  let lastError = null;

  while (parseAttempts < 2) {
    try {
      return await attemptFn();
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
  throw lastError;
}

async function callGemini({ apiKey, model, prompt, systemInstruction, maxOutputTokens, schema, GeminiClient = GoogleGenAI }) {
  const ai = new GeminiClient({ apiKey });
  return runWithRetries(async () => {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        maxOutputTokens,
      },
    });
    const rawText = extractJsonText(response.text || '');
    const usage = response.usageMetadata || {};
    const parsedJson = JSON.parse(rawText);
    const validated = schema.parse(parsedJson);
    return {
      validated,
      inputTokens: usage.promptTokenCount || 0,
      outputTokens: usage.candidatesTokenCount || 0,
    };
  });
}

async function callGrok({ apiKey, model, prompt, systemInstruction, maxOutputTokens, schema, fetchImpl = fetch }) {
  return runWithRetries(async () => {
    const res = await fetchImpl(GROK_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemInstruction },
          { role: 'user', content: prompt },
        ],
        response_format: { type: 'json_object' },
        max_tokens: maxOutputTokens,
        temperature: 0.7,
      }),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      const err = new Error(`Grok API error (${res.status}): ${errBody.slice(0, 300)}`);
      err.status = res.status;
      throw err;
    }

    const payload = await res.json();
    const rawText = extractJsonText(payload.choices?.[0]?.message?.content || '');
    const parsedJson = JSON.parse(rawText);
    const validated = schema.parse(parsedJson);
    const usage = payload.usage || {};
    return {
      validated,
      inputTokens: usage.prompt_tokens || 0,
      outputTokens: usage.completion_tokens || 0,
    };
  });
}

export async function generateStructured({
  feature,
  userId,
  prompt,
  schema,
  mockFn,
  systemInstruction = 'You are an expert brand content strategist. Respond ONLY with valid JSON matching the requested schema.',
  maxOutputTokens = 8192,
  allowFallback = true,
  _overrides = null,
}) {
  const runtimeEnv = _overrides?.env || env;
  const geminiModel = runtimeEnv.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;
  const grokModel = runtimeEnv.GROK_MODEL || DEFAULT_GROK_MODEL;

  if (isAiMockMode(runtimeEnv)) {
    const mockResult = await mockFn();
    const validated = schema.parse(mockResult);
    await logUsage({ userId, feature, model: `${geminiModel} (mock)`, status: 'mock' });
    return { data: validated, mock: true, model: geminiModel };
  }

  let lastError = null;

  if (runtimeEnv.GEMINI_API_KEY) {
    try {
      const res = await callGemini({
        apiKey: runtimeEnv.GEMINI_API_KEY,
        model: geminiModel,
        prompt,
        systemInstruction,
        maxOutputTokens,
        schema,
        GeminiClient: _overrides?.GeminiClient || GoogleGenAI,
      });
      await logUsage({
        userId,
        feature,
        model: geminiModel,
        inputTokens: res.inputTokens,
        outputTokens: res.outputTokens,
        status: 'success',
      });
      return {
        data: res.validated,
        mock: false,
        provider: 'gemini',
        model: geminiModel,
        inputTokens: res.inputTokens,
        outputTokens: res.outputTokens,
      };
    } catch (err) {
      lastError = err;
      await logUsage({
        userId,
        feature,
        model: geminiModel,
        status: 'error',
        errorMessage: err?.message || 'Gemini generation failed',
      });
    }
  }

  if (runtimeEnv.GROK_API_KEY) {
    try {
      const res = await callGrok({
        apiKey: runtimeEnv.GROK_API_KEY,
        model: grokModel,
        prompt,
        systemInstruction,
        maxOutputTokens,
        schema,
        fetchImpl: _overrides?.fetchImpl || fetch,
      });
      await logUsage({
        userId,
        feature,
        model: grokModel,
        inputTokens: res.inputTokens,
        outputTokens: res.outputTokens,
        status: 'success',
      });
      return {
        data: res.validated,
        mock: false,
        provider: 'grok',
        fallbackFrom: runtimeEnv.GEMINI_API_KEY ? 'gemini' : undefined,
        model: grokModel,
        inputTokens: res.inputTokens,
        outputTokens: res.outputTokens,
      };
    } catch (err) {
      lastError = err;
      await logUsage({
        userId,
        feature,
        model: grokModel,
        status: 'error',
        errorMessage: err?.message || 'Grok fallback failed',
      });
    }
  }

  if (allowFallback && mockFn) {
    const mockResult = await mockFn();
    const validated = schema.parse(mockResult);
    return { data: validated, mock: true, fallback: true, model: geminiModel, error: lastError?.message };
  }
  throw lastError;
}
