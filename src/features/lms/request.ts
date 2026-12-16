export class LmsRequestError extends Error {
  constructor(message: string, public readonly status: number) { super(message); }
}

export async function requestLms<T>(url: string, options: RequestInit = {}, fallback = "The request could not be completed. Try again."): Promise<T> {
  try {
    const response = await fetch(url, { ...options, signal: options.signal ?? AbortSignal.timeout(12_000) });
    if (response.status === 204) return undefined as T;
    const body = await response.json().catch(() => null);
    if (!response.ok || !body) throw new LmsRequestError(body?.error || fallback, response.status);
    return body as T;
  } catch (error) {
    if (error instanceof LmsRequestError) throw error;
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    throw new LmsRequestError(timedOut ? "The connection timed out. Try again." : fallback, 0);
  }
}
