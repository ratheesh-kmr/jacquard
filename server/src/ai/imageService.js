import { GoogleGenAI } from '@google/genai';

export function getImageProviderStatus() {
  const hasKey = Boolean(process.env.GEMINI_API_KEY);
  return {
    available: hasKey,
    reason: hasKey ? null : 'Image generation requires GEMINI_API_KEY in server/.env.',
  };
}

export async function generateImage({ prompt }) {
  const status = getImageProviderStatus();
  if (!status.available) {
    const err = new Error(status.reason);
    err.status = 501;
    throw err;
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const model = process.env.GEMINI_IMAGE_MODEL || 'imagen-3.0-generate-002';
  const resp = await ai.models.generateImages({
    model,
    prompt,
    config: { numberOfImages: 1, outputMimeType: 'image/png' },
  });

  const img = resp?.generatedImages?.[0]?.image?.imageBytes;
  if (!img) {
    throw new Error('No image returned from Gemini Imagen API');
  }
  return {
    mimeType: 'image/png',
    dataUrl: `data:image/png;base64,${img}`,
  };
}
