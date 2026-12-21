'use client';

import { PERMISSION_GROUPS, type Permission } from '@autoweb/core';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';

interface PermissionMatrixProps {
  selected: readonly Permission[];
  onChange: (next: Permission[]) => void;
  /** Optional ceiling: permissions outside this set are disabled. */
  ceiling?: readonly Permission[];
  title?: string;
  variant?: 'checkbox' | 'switch';
  columns?: 1 | 2 | 3;
}

export function PermissionMatrix({
  selected,
  onChange,
  ceiling,
  title,
  variant = 'checkbox',
  columns = 3,
}: PermissionMatrixProps) {
  const selectedSet = new Set(selected);
  const ceilingSet = ceiling ? new Set(ceiling) : null;

  function toggle(key: Permission) {
    const next = new Set(selected);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    onChange(Array.from(next));
  }

  const gridClass =
    columns === 1
      ? 'grid grid-cols-1 gap-3'
      : columns === 2
        ? 'grid grid-cols-1 md:grid-cols-2 gap-3'
        : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3';

  return (
    <div className="flex flex-col gap-3">
      {title && (
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-foreground">{title}</span>
          <Badge variant="secondary" className="font-mono">
            {selectedSet.size} enabled
          </Badge>
        </div>
      )}
      <div className={gridClass}>
        {PERMISSION_GROUPS.map((group) => (
          <div
            key={group.label}
            className="rounded border border-border bg-background p-3.5 flex flex-col gap-2.5"
          >
            <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted-foreground pb-1.5 border-b border-border">
              {group.label}
            </div>
            <div className="flex flex-col gap-2">
              {group.items.map((item) => {
                const allowed = !ceilingSet || ceilingSet.has(item.key);
                const checked = selectedSet.has(item.key);
                return (
                  <label
                    key={item.key}
                    className={`flex items-center justify-between gap-3 text-xs ${
                      allowed
                        ? 'cursor-pointer text-foreground'
                        : 'cursor-not-allowed text-muted-foreground opacity-60'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      {variant === 'checkbox' && (
                        <Checkbox
                          checked={checked}
                          disabled={!allowed}
                          onCheckedChange={() => toggle(item.key)}
                          className="mt-0.5"
                        />
                      )}
                      <span className="min-w-0">
                        <span className="block font-medium leading-tight">{item.label}</span>
                        <span className="block font-mono text-[10px] text-muted-foreground truncate">
                          {item.key}
                        </span>
                      </span>
                    </div>
                    {variant === 'switch' && (
                      <Switch
                        checked={checked}
                        disabled={!allowed}
                        onCheckedChange={() => toggle(item.key)}
                      />
                    )}
                  </label>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
