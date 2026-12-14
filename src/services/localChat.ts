/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ChatMessage {
  role: "system" | "user";
  content: string;
}

export interface LocalChatBody {
  model: string;
  messages: ChatMessage[];
  stream: false;
}

export interface LocalChatRequest {
  url: string;
  method: "POST";
  headers: Record<string, string>;
  body: LocalChatBody;
}

/** OpenAI-compatible chat completions URL for a resident base (no path, no trailing slash required). */
export function chatCompletionsUrl(baseUrl: string): string {
  const trimmed = baseUrl.trim().replace(/\/+$/, "");
  return `${trimmed}/v1/chat/completions`;
}

/**
 * Request shape for a sovereign local endpoint.
 * Authorization is omitted unless a non-empty bearer token is provided.
 */
export function buildLocalChatRequest(options: {
  prompt: string;
  baseUrl: string;
  apiKey?: string;
  model?: string;
  systemPrompt: string;
}): LocalChatRequest {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  const key = options.apiKey?.trim();
  if (key) {
    headers.Authorization = `Bearer ${key}`;
  }

  return {
    url: chatCompletionsUrl(options.baseUrl),
    method: "POST",
    headers,
    body: {
      model: options.model?.trim() || "local",
      messages: [
        { role: "system", content: options.systemPrompt },
        { role: "user", content: options.prompt },
      ],
      stream: false,
    },
  };
}
