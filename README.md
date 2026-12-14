# Nexus AI

Sovereign command center for the owner's local residents. The dashboard talks to OpenAI-compatible endpoints on the private tailnet. Google Gemini is still available, and it is no longer required to boot or chat.

## Run locally

**Prerequisites:** Node.js, and a machine that can reach the tailnet addresses below. This app calls those hosts from the browser. It does not proxy them.

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env.local` if you need to override the defaults. The same template is in `env.example`.
3. Start the dashboard: `npm run dev`

No `GEMINI_API_KEY` is required unless you switch the provider to Gemini in Configuration.

The default resident endpoints are:

| Resident | Base URL | Chat URL |
| --- | --- | --- |
| Queen | `http://100.106.48.80:8082` | `http://100.106.48.80:8082/v1/chat/completions` |
| Jamie | `http://100.106.48.80:8082` (same host as Queen) | `http://100.106.48.80:8082/v1/chat/completions` |
| Chimera | `http://100.106.48.80:8083` | `http://100.106.48.80:8083/v1/chat/completions` |

Override them with `VITE_QUEEN_URL`, `VITE_JAMIE_URL`, and `VITE_CHIMERA_URL`. If Jamie's URL is left unset, Jamie follows Queen's URL. Each request is:

```json
{
  "model": "local",
  "messages": [
    { "role": "system", "content": "..." },
    { "role": "user", "content": "..." }
  ],
  "stream": false
}
```

`model` defaults to `"local"` (`VITE_LOCAL_MODEL`, or `VITE_QUEEN_MODEL` / `VITE_JAMIE_MODEL` / `VITE_CHIMERA_MODEL` for one resident). The header is `Content-Type: application/json`. `Authorization: Bearer` is added only when `VITE_LOCAL_API_KEY` or the Configuration token is set.

Run the dashboard over `http://` on a machine that is on the tailnet. The browser must be allowed to call the resident origin (CORS). These addresses are not reachable from outside the tailnet.

## Switching provider and resident

- **Resident.** The command-center header has Queen / Jamie / Chimera. The Active Fleet list selects the same resident. The choice is stored in `localStorage` under `nexus_resident`. Queen is the default, on port 8082.
- **Provider.** Configuration → AI Provider. `local` is the default and posts to the selected resident. `gemini` and `minimax` remain optional cloud overrides and need their own API keys. Those keys stay in `localStorage`.

## Placeholder avatars

`public/avatars/` holds one `.glb` per resident:

- `queen.glb` — violet crystal
- `jamie.glb` — cyan sphere
- `chimera.glb` — copper cube

The side panel loads the selected file with `<model-viewer>` (auto-rotate and camera controls) and captions it with the resident's name. Regenerate the placeholders with:

```bash
node scripts/generate-placeholder-avatars.mjs
```

## Phase 2 — real VRM avatars

`src/services/residents.ts` stores an avatar spec (`format` + `src`) so a richer avatar can replace a placeholder without changing call sites. `src/components/ResidentAvatar.tsx` renders `glb` through model-viewer. When `format` is `"vrm"`, it calls `mountVrmAvatar()`, which is the seam for a VRM loader such as `@pixiv/three-vrm`. Drop the `.vrm` files in `public/avatars/`, point the resident at them, and implement that function.

## Checks

```bash
npm run lint
npm test
npm run build
```
