import { GoogleGenAI } from '@google/genai';

const DEFAULT_MODEL = 'gemini-helium';
const DEFAULT_FAST_MODEL = 'gemini-3.5-flash-lite';

let client: GoogleGenAI | null = null;
let cachedKey = '';

function getClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || '';
  if (!apiKey) return null;
  if (!client || cachedKey !== apiKey) {
    cachedKey = apiKey;
    client = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return client;
}

// Simple in-memory rate limiter (per user, sliding 1 min window)
const rateMap = new Map<string, number[]>();
export function allowAiRequest(userId: string, maxPerMin = 40): boolean {
  const now = Date.now();
  const windowMs = 60_000;
  const hits = (rateMap.get(userId) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= maxPerMin) return false;
  hits.push(now);
  rateMap.set(userId, hits);
  return true;
}

// Strip markdown fences if model wraps JSON
function extractJsonString(raw: string): string {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) return fenceMatch[1].trim();
  const firstBrace = trimmed.indexOf('{');
  const firstBracket = trimmed.indexOf('[');
  if (firstBrace === -1 && firstBracket === -1) return trimmed;
  const start = firstBrace === -1 ? firstBracket : firstBracket === -1 ? firstBrace : Math.min(firstBrace, firstBracket);
  return trimmed.slice(start);
}

async function withBackoff<T>(fn: () => Promise<T>, maxTries = 3): Promise<T> {
  let lastErr: unknown;
  for (let i = 0; i < maxTries; i++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastErr = err;
      const msg = String((err as { message?: string })?.message || err);
      const retryable = /429|503|RESOURCE_EXHAUSTED|UNAVAILABLE|timeout/i.test(msg);
      if (!retryable || i === maxTries - 1) throw err;
      await new Promise((r) => setTimeout(r, 1000 * Math.pow(2, i)));
    }
  }
  throw lastErr;
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

export async function generateStructuredJson<T>(opts: {
  prompt: string;
  systemInstruction?: string;
  schema: Record<string, unknown>;
  model?: string;
  useFast?: boolean;
  thinkingLevel?: 'minimal' | 'low' | 'medium';
  image?: { mimeType: string; data: string };
  timeoutMs?: number;
}): Promise<T> {
  const ai = getClient();
  if (!ai) {
    throw new Error('GEMINI_NOT_CONFIGURED');
  }
  const model = opts.model || (opts.useFast ? DEFAULT_FAST_MODEL : DEFAULT_MODEL);
  const input = opts.image
    ? [
        { type: 'image' as const, mime_type: opts.image.mimeType, data: opts.image.data },
        { type: 'text' as const, text: opts.prompt },
      ]
    : opts.prompt;

  const call = async (extraNote = '') => {
    const reqPromise = ai.interactions.create({
      model,
      input: extraNote
        ? (typeof input === 'string' ? `${input}\n\n${extraNote}` : [...input, { type: 'text' as const, text: extraNote }])
        : input,
      system_instruction: opts.systemInstruction,
      generation_config: opts.thinkingLevel ? { thinking_level: opts.thinkingLevel } : undefined,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: opts.schema,
      },
    });
    if (!opts.timeoutMs) return reqPromise;
    return await Promise.race([
      reqPromise,
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('GEMINI_TIMEOUT')), opts.timeoutMs),
      ),
    ]);
  };

  const interaction = await withBackoff(() => call(), 2);
  const raw = interaction.output_text?.trim() || '';
  try {
    return JSON.parse(extractJsonString(raw)) as T;
  } catch {
    const repaired = await call('Return ONLY valid JSON matching the requested schema. No extra prose.');
    const raw2 = repaired.output_text?.trim() || '';
    return JSON.parse(extractJsonString(raw2)) as T;
  }
}

export async function generateGroundedSummary(opts: {
  prompt: string;
  systemInstruction?: string;
  model?: string;
  timeoutMs?: number;
}): Promise<{ text: string; sources: Array<{ title: string; url: string }> }> {
  const ai = getClient();
  if (!ai) {
    throw new Error('GEMINI_NOT_CONFIGURED');
  }
  const model = opts.model || DEFAULT_MODEL;
  const reqPromise = ai.interactions.create({
    model,
    input: opts.prompt,
    system_instruction: opts.systemInstruction,
    generation_config: { thinking_level: 'low' },
    store: false,
  });
  const interaction = opts.timeoutMs
    ? await Promise.race([
        reqPromise,
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('GEMINI_TIMEOUT')), opts.timeoutMs),
        ),
      ])
    : await reqPromise;

  const text = interaction.output_text?.trim() || '';
  return { text, sources: [] };
}
