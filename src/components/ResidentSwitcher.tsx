/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { cn } from "../lib/cn";
import { RESIDENTS, type ResidentId } from "../services/residents";

export function ResidentSwitcher({
  value,
  onChange,
}: {
  value: ResidentId;
  onChange: (id: ResidentId) => void;
}) {
  return (
    <div
      className="flex p-0.5 bg-slate-950 border border-nexus-border rounded-lg"
      role="radiogroup"
      aria-label="Resident"
    >
      {RESIDENTS.map((resident) => {
        const active = resident.id === value;
        return (
          <button
            key={resident.id}
            type="button"
            role="radio"
            aria-checked={active}
            title={`${resident.name} · ${resident.baseUrl}`}
            onClick={() => onChange(resident.id)}
            className={cn(
              "px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md transition-all focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-nexus-accent",
              active ? "text-slate-950" : "text-nexus-muted hover:text-white"
            )}
            style={
              active
                ? { backgroundColor: resident.accent, boxShadow: `0 0 12px ${resident.accent}66` }
                : undefined
            }
          >
            {resident.name}
          </button>
        );
      })}
    </div>
  );
}
