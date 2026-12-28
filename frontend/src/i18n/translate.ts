import type { Language } from '../i18n/resources';

const translationCache = new Map<string, string>();

/**
 * Translates user-entered text (e.g. shop name or address) into the selected UI language.
 * Falls back gracefully to the original text if offline or rate-limited.
 */
export async function translateText(
  text: string,
  targetLang: Language
): Promise<string> {
  const trimmed = text.trim();
  if (!trimmed) return '';

  const cacheKey = `${targetLang}:${trimmed}`;
  const cached = translationCache.get(cacheKey);
  if (cached) return cached;

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 3500);

  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetLang}&dt=t&q=${encodeURIComponent(
      trimmed
    )}`;
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) return trimmed;

    const data = (await response.json()) as unknown[];
    const segments = Array.isArray(data?.[0]) ? (data[0] as unknown[][]) : [];
    const translated = segments
      .map((part) => (typeof part?.[0] === 'string' ? part[0] : ''))
      .join('')
      .trim();

    const result = translated || trimmed;
    translationCache.set(cacheKey, result);
    return result;
  } catch {
    return trimmed;
  } finally {
    window.clearTimeout(timeoutId);
  }
}
