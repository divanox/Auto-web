'use client';

import { PERMISSION_GROUPS, type Permission } from '@autoweb/core';

interface PermissionMatrixProps {
  selected: readonly Permission[];
  onChange: (next: Permission[]) => void;
  /** Optional ceiling: permissions outside this set are disabled. */
  ceiling?: readonly Permission[];
  title?: string;
}

export function PermissionMatrix({
  selected,
  onChange,
  ceiling,
  title,
}: PermissionMatrixProps) {
  const selectedSet = new Set(selected);
  const ceilingSet = ceiling ? new Set(ceiling) : null;

  function toggle(key: Permission) {
    const next = new Set(selected);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    onChange(Array.from(next));
  }

  return (
    <div className="flex flex-col gap-3">
      {title && <span className="text-sm font-semibold text-slate-900">{title}</span>}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {PERMISSION_GROUPS.map((group) => (
          <fieldset
            key={group.label}
            className="rounded-md border border-slate-200 bg-slate-50/70 p-3 flex flex-col gap-2"
          >
            <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-slate-600">
              {group.label}
            </legend>
            {group.items.map((item) => {
              const allowed = !ceilingSet || ceilingSet.has(item.key);
              const checked = selectedSet.has(item.key);
              return (
                <label
                  key={item.key}
                  className={`flex items-start gap-2 text-xs ${
                    allowed ? 'cursor-pointer text-slate-800' : 'cursor-not-allowed text-slate-400'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={!allowed}
                    onChange={() => toggle(item.key)}
                    className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-[#0037B0] focus:ring-[#0037B0]"
                  />
                  <span>
                    {item.label}
                    <span className="block font-mono text-[10px] text-slate-500">
                      {item.key}
                    </span>
                  </span>
                </label>
              );
            })}
          </fieldset>
        ))}
      </div>
    </div>
  );
}
