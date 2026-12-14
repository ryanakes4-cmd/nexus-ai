/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_QUEEN_URL?: string;
  readonly VITE_JAMIE_URL?: string;
  readonly VITE_CHIMERA_URL?: string;
  readonly VITE_LOCAL_MODEL?: string;
  readonly VITE_QUEEN_MODEL?: string;
  readonly VITE_JAMIE_MODEL?: string;
  readonly VITE_CHIMERA_MODEL?: string;
  readonly VITE_LOCAL_API_KEY?: string;
}

declare module "@google/model-viewer";
