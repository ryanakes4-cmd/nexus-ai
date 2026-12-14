/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI } from "@google/genai";
import { buildLocalChatRequest } from "./localChat";
import { RESIDENTS } from "./residents";

// Cache instances per API key
const instances: Record<string, any> = {};

const GEMINI_SYSTEM_PROMPT = `You are Nexus, a high-performance AI command center assistant. 
Your goal is to help the user navigate their agentic workbench and perform tasks.
Be concise, technical, and professional. 
Maintain the "Sleek Interface" persona: sharp, efficient, and slightly futuristic.`;

const MINIMAX_SYSTEM_PROMPT = `You are Nexus, a high-performance AI command center assistant. 
Your goal is to help the user navigate their agentic workbench and perform tasks.
Be concise, technical, and professional.`;

export function localSystemPrompt(residentName: string): string {
  return `${GEMINI_SYSTEM_PROMPT}
You are speaking through the ${residentName} resident on the owner's private mesh. Address the operator directly.`;
}

export type AiProvider = "local" | "gemini" | "minimax";

export function getGemini(apiKey?: string) {
  const finalKey = apiKey || process.env.GEMINI_API_KEY;
  if (!finalKey) throw new Error("API_KEY_MISSING");
  if (!instances[finalKey]) {
    instances[finalKey] = new GoogleGenAI({ apiKey: finalKey });
  }
  return instances[finalKey];
}

async function callMiniMax(prompt: string, apiKey: string, model: string = "minimax-m2.7") {
  const response = await fetch("https://api.minimax.chat/v1/text/chatcompletion_v2", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: model,
      messages: [
        {
          role: "system",
          content: MINIMAX_SYSTEM_PROMPT
        },
        {
          role: "user",
          content: prompt
        }
      ]
    })
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error?.message || `MiniMax API Error: ${response.status}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

async function callLocal(
  prompt: string,
  options: { baseUrl: string; apiKey?: string; model?: string; residentName?: string }
) {
  const request = buildLocalChatRequest({
    prompt,
    baseUrl: options.baseUrl,
    apiKey: options.apiKey,
    model: options.model,
    systemPrompt: localSystemPrompt(options.residentName || "Queen"),
  });

  const response = await fetch(request.url, {
    method: request.method,
    headers: request.headers,
    body: JSON.stringify(request.body),
  });

  if (!response.ok) {
    const raw = await response.text();
    let message = `Local endpoint error: ${response.status}`;
    if (raw.trim()) {
      try {
        const errorData = JSON.parse(raw);
        message = errorData.error?.message || errorData.message || message;
      } catch {
        message = raw.trim().slice(0, 280);
      }
    }
    throw new Error(message);
  }

  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || content.length === 0) {
    throw new Error("Local endpoint returned an empty completion.");
  }
  return content;
}

export interface ProcessCommandOptions {
  /** Defaults to the sovereign local mesh. Gemini and MiniMax stay opt-in. */
  provider?: AiProvider;
  apiKey?: string;
  model?: string;
  baseUrl?: string;
  residentName?: string;
}

export async function processCommand(prompt: string, options: ProcessCommandOptions = {}) {
  const provider = options.provider ?? "local";
  const { apiKey, model } = options;

  try {
    if (provider === "local") {
      const queen = RESIDENTS.find((resident) => resident.id === "queen");
      return await callLocal(prompt, {
        baseUrl: options.baseUrl || queen?.baseUrl || "http://100.106.48.80:8082",
        apiKey,
        model,
        residentName: options.residentName || queen?.name || "Queen",
      });
    }

    if (provider === "minimax") {
      if (!apiKey) throw new Error("API_KEY_MISSING");
      return await callMiniMax(prompt, apiKey, model);
    }

    // Gemini remains available, but it is no longer the default.
    const ai = getGemini(apiKey);
    const genModel = ai.getGenerativeModel({
      model: model || "gemini-2.0-flash",
      systemInstruction: GEMINI_SYSTEM_PROMPT,
    });

    const result = await genModel.generateContent(prompt);
    return result.response.text();
  } catch (error: unknown) {
    console.error("AI Error:", error);
    const message = error instanceof Error ? error.message : "Failed to process command.";
    if (message === "API_KEY_MISSING") {
      return "Critical: No API Key found. Please configure your API_KEY in the Settings module.";
    }
    return `System Error: ${message}`;
  }
}
