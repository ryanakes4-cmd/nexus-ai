/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Sovereign residents. Each persona is bound to one OpenAI-compatible
 * endpoint on the owner's tailnet. Queen and Jamie share a host.
 *
 * Phase 2: point `avatar.src` at a .vrm and set `avatar.format` to "vrm".
 * ResidentAvatar already branches on format, so a VRM loader can replace
 * mountVrmAvatar without changing this config shape.
 */

export type ResidentId = "queen" | "jamie" | "chimera";

export type AvatarFormat = "glb" | "vrm";

export interface ResidentAvatar {
  /** "glb" is the phase-1 placeholder. "vrm" is reserved for the phase-2 loader. */
  format: AvatarFormat;
  src: string;
}

export interface Resident {
  id: ResidentId;
  name: string;
  /** Origin only, for example http://100.106.48.80:8082. The chat path is appended later. */
  baseUrl: string;
  /** Passthrough model id. These servers serve one model each. */
  model: string;
  avatar: ResidentAvatar;
  accent: string;
  caption: string;
}

export interface ResidentEnv {
  VITE_QUEEN_URL?: string;
  VITE_JAMIE_URL?: string;
  VITE_CHIMERA_URL?: string;
  VITE_LOCAL_MODEL?: string;
  VITE_QUEEN_MODEL?: string;
  VITE_JAMIE_MODEL?: string;
  VITE_CHIMERA_MODEL?: string;
  VITE_LOCAL_API_KEY?: string;
}

export const RESIDENT_DEFAULTS = {
  queen: "http://100.106.48.80:8082",
  jamie: "http://100.106.48.80:8082",
  chimera: "http://100.106.48.80:8083",
  model: "local",
} as const;

function cleanUrl(value: string | undefined, fallback: string): string {
  const trimmed = value?.trim();
  if (!trimmed) return fallback.replace(/\/+$/, "");
  return trimmed.replace(/\/+$/, "");
}

function cleanModel(value: string | undefined, fallback: string): string {
  const trimmed = value?.trim();
  return trimmed || fallback;
}

export function resolveResidents(env: ResidentEnv = {}): Resident[] {
  const queenUrl = cleanUrl(env.VITE_QUEEN_URL, RESIDENT_DEFAULTS.queen);
  // Jamie lives on Queen's host unless a dedicated URL is set.
  const jamieUrl = cleanUrl(env.VITE_JAMIE_URL, queenUrl);
  const chimeraUrl = cleanUrl(env.VITE_CHIMERA_URL, RESIDENT_DEFAULTS.chimera);
  const model = cleanModel(env.VITE_LOCAL_MODEL, RESIDENT_DEFAULTS.model);

  return [
    {
      id: "queen",
      name: "Queen",
      baseUrl: queenUrl,
      model: cleanModel(env.VITE_QUEEN_MODEL, model),
      avatar: { format: "glb", src: "/avatars/queen.glb" },
      accent: "#a78bfa",
      caption: "Crystal sovereign",
    },
    {
      id: "jamie",
      name: "Jamie",
      baseUrl: jamieUrl,
      model: cleanModel(env.VITE_JAMIE_MODEL, model),
      avatar: { format: "glb", src: "/avatars/jamie.glb" },
      accent: "#22d3ee",
      caption: "Shares Queen's mesh",
    },
    {
      id: "chimera",
      name: "Chimera",
      baseUrl: chimeraUrl,
      model: cleanModel(env.VITE_CHIMERA_MODEL, model),
      avatar: { format: "glb", src: "/avatars/chimera.glb" },
      accent: "#fb923c",
      caption: "Separate channel",
    },
  ];
}

function readViteEnv(): ResidentEnv {
  const env = import.meta.env;
  if (!env) return {};
  return {
    VITE_QUEEN_URL: env.VITE_QUEEN_URL,
    VITE_JAMIE_URL: env.VITE_JAMIE_URL,
    VITE_CHIMERA_URL: env.VITE_CHIMERA_URL,
    VITE_LOCAL_MODEL: env.VITE_LOCAL_MODEL,
    VITE_QUEEN_MODEL: env.VITE_QUEEN_MODEL,
    VITE_JAMIE_MODEL: env.VITE_JAMIE_MODEL,
    VITE_CHIMERA_MODEL: env.VITE_CHIMERA_MODEL,
    VITE_LOCAL_API_KEY: env.VITE_LOCAL_API_KEY,
  };
}

export const RESIDENTS: readonly Resident[] = resolveResidents(readViteEnv());

export function getResident(id: ResidentId): Resident {
  const resident = RESIDENTS.find((item) => item.id === id);
  if (!resident) {
    throw new Error(`Unknown resident: ${id}`);
  }
  return resident;
}

export function residentHostLabel(baseUrl: string): string {
  try {
    const url = new URL(baseUrl);
    return url.port ? `${url.hostname}:${url.port}` : url.hostname;
  } catch {
    return baseUrl;
  }
}
