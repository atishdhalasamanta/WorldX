import OpenAI from "openai";

/**
 * Returns an OpenAI client instance configured with the appropriate
 * API key and base URL (supporting OpenAI, NVIDIA NIM, and any OpenAI-compatible provider).
 */
export function getOpenAIClient(): OpenAI | null {
  const apiKey =
    process.env.OPENAI_API_KEY?.trim() ||
    process.env.NVIDIA_API_KEY?.trim();

  if (!apiKey) {
    return null;
  }

  // If NVIDIA_API_KEY is present without OPENAI_BASE_URL, use NVIDIA NIM endpoint
  const baseURL =
    process.env.OPENAI_BASE_URL?.trim() ||
    (process.env.NVIDIA_API_KEY ? "https://integrate.api.nvidia.com/v1" : undefined);

  return new OpenAI({
    apiKey,
    baseURL,
  });
}

/**
 * Proxy / lazy-loaded openai instance for backwards compatibility.
 * Throws only when a method is called if no provider is configured.
 */
export const openai = new Proxy({} as OpenAI, {
  get(_target, prop) {
    const client = getOpenAIClient();
    if (!client) {
      throw new Error(
        "[openai] No AI translation key configured. Set OPENAI_API_KEY or NVIDIA_API_KEY in .env.local."
      );
    }
    const val = (client as unknown as Record<string | symbol, unknown>)[prop];
    if (typeof val === "function") {
      return val.bind(client);
    }
    return val;
  },
});
