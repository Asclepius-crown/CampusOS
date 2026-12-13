const DEFAULT_FETCH_TIMEOUT_MS = 15_000;

/**
 * Resolves `rawUrl` (optionally against `baseUrl`) and accepts only HTTP(S) URLs,
 * optionally constrained to exact or subdomain matches in `allowedHosts`.
 */
export function normalizeSafeHttpUrl(
  rawUrl: string,
  baseUrl?: string,
  allowedHosts?: readonly string[],
): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const parsed = baseUrl ? new URL(trimmed, baseUrl) : new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }

    if (allowedHosts && allowedHosts.length > 0) {
      const host = parsed.hostname.toLowerCase();
      const allowed = allowedHosts.some((candidate) => {
        const normalized = candidate.toLowerCase();
        return host === normalized || host.endsWith(`.${normalized}`);
      });
      if (!allowed) return null;
    }

    return parsed.href;
  } catch {
    return null;
  }
}

export async function fetchWithTimeout(
  url: string,
  options: RequestInit & { timeoutMs?: number } = {},
): Promise<Response> {
  const { timeoutMs = DEFAULT_FETCH_TIMEOUT_MS, signal: externalSignal, ...init } = options;
  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => {
    controller.abort(externalSignal?.reason);
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort(externalSignal.reason);
    } else {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (error) {
    if (timedOut) {
      throw new Error("Request timed out. Please try again.");
    }
    throw error;
  } finally {
    clearTimeout(timer);
    externalSignal?.removeEventListener("abort", onExternalAbort);
  }
}

/**
 * Strips executable markup (`<script>`, embedded objects, inline event handlers,
 * and `javascript:`/`vbscript:`/`data:text/html` URLs) from static HTML fragments
 * before rendering them inside a JS-disabled, CSP-restricted WebView.
 */
export function sanitizeStaticHtml(rawHtml: string): string {
  return rawHtml
    .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, "")
    .replace(/<\/?script\b[^>]*>/gi, "")
    .replace(/<(iframe|object|embed|base|meta|form)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<\/?(iframe|object|embed|base|meta|form)\b[^>]*\/?>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(
      /\b(href|src|action|formaction)\s*=\s*(["'])\s*(?:javascript|vbscript|data\s*:\s*text\/html):[\s\S]*?\2/gi,
      '$1="#"',
    )
    .replace(
      /\b(href|src|action|formaction)\s*=\s*(?:javascript|vbscript|data\s*:\s*text\/html):[^\s>]*/gi,
      '$1="#"',
    );
}
