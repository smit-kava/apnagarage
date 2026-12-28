export type SupportedLanguage = 'en' | 'gu' | 'hi';

const cache = new Map<string, string>();

async function fetchWithTimeout(url: string, ms = 3500): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function translateToLanguage(
  text: string,
  targetLang: SupportedLanguage
): Promise<string> {
  const trimmed = text.trim();
  if (!trimmed) return '';

  const key = `${targetLang}:${trimmed}`;
  const cached = cache.get(key);
  if (cached) return cached;

  // Primary: Google Translate endpoint (server-side, no browser CORS)
  try {
    const gUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetLang}&dt=t&q=${encodeURIComponent(
      trimmed
    )}`;
    const res = await fetchWithTimeout(gUrl);
    if (res.ok) {
      const data = (await res.json()) as unknown[];
      const segments = Array.isArray(data?.[0]) ? (data[0] as unknown[][]) : [];
      const result = segments
        .map((part) => (typeof part?.[0] === 'string' ? part[0] : ''))
        .join('')
        .trim();
      if (result) {
        cache.set(key, result);
        return result;
      }
    }
  } catch {
    // Fall through to secondary provider
  }

  // Fallback: MyMemory API
  try {
    const mUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
      trimmed
    )}&langpair=en|${targetLang}`;
    const res = await fetchWithTimeout(mUrl);
    if (res.ok) {
      const data = (await res.json()) as {
        responseData?: { translatedText?: string };
      };
      const result = data?.responseData?.translatedText?.trim();
      if (result) {
        cache.set(key, result);
        return result;
      }
    }
  } catch {
    // Fall back to original text
  }

  return trimmed;
}
