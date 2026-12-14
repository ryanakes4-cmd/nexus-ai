/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef } from "react";
import type { Resident } from "../services/residents";

/**
 * Phase 2 seam. Mount a VRM into `host` and return a dispose function.
 * Placeholder residents stay on glTF, so this only runs when
 * `resident.avatar.format` is "vrm".
 */
export function mountVrmAvatar(host: HTMLElement, src: string): () => void {
  host.dataset.vrmSrc = src;
  host.replaceChildren();
  const note = document.createElement("p");
  note.className = "px-6 text-center text-[10px] font-mono uppercase tracking-widest text-nexus-muted";
  note.textContent = "VRM loader lands in phase 2";
  host.appendChild(note);
  return () => {
    host.replaceChildren();
    delete host.dataset.vrmSrc;
  };
}

function GlbAvatar({ src, name }: { src: string; name: string }) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;

    import("@google/model-viewer").then(() => {
      if (cancelled) return;
      let viewer = host.querySelector("model-viewer");
      if (!viewer) {
        viewer = document.createElement("model-viewer");
        viewer.setAttribute("auto-rotate", "");
        viewer.setAttribute("camera-controls", "");
        viewer.setAttribute("shadow-intensity", "1");
        viewer.setAttribute("exposure", "1.2");
        viewer.setAttribute("interaction-prompt", "none");
        viewer.setAttribute("touch-action", "pan-y");
        viewer.style.width = "100%";
        viewer.style.height = "100%";
        viewer.style.background = "transparent";
        host.replaceChildren(viewer);
      }
      viewer.setAttribute("alt", `${name} avatar`);
      viewer.setAttribute("src", src);
    });

    return () => {
      cancelled = true;
    };
  }, [src, name]);

  return <div ref={hostRef} className="h-full w-full" />;
}

function VrmAvatar({ resident }: { resident: Resident }) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    return mountVrmAvatar(host, resident.avatar.src);
  }, [resident.avatar.src]);

  return <div ref={hostRef} className="flex h-full w-full items-center justify-center" />;
}

export function ResidentAvatar({ resident }: { resident: Resident }) {
  if (resident.avatar.format === "vrm") {
    return <VrmAvatar resident={resident} />;
  }
  return <GlbAvatar src={resident.avatar.src} name={resident.name} />;
}
