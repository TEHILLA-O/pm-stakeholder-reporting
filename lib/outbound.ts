export async function outbound(
  url: string,
  init: RequestInit = {},
  options: { timeoutMs?: number; attempts?: number } = {},
): Promise<Response> {
  const attempts = Math.max(1, options.attempts ?? 1);
  const timeoutMs = options.timeoutMs ?? 15_000;
  let lastError: Error | null = null;
  let lastResponse: Response | null = null;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
      if ((response.status === 429 || response.status >= 500) && attempt < attempts) {
        lastResponse = response;
        await wait(200 * attempt);
        continue;
      }
      return response;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error("The outbound call failed.");
      if (attempt < attempts) await wait(200 * attempt);
    }
  }
  if (lastResponse) return lastResponse;
  throw lastError ?? new Error("The outbound call failed.");
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
