'use client';

import { useEffect, useMemo, useState, type ComponentType } from 'react';
import { CornerDownLeft, Search } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';

export interface CommandItem {
  id: string;
  label: string;
  hint?: string;
  group: string;
  icon?: ComponentType<{ className?: string }>;
  onSelect: () => void;
}

export function CommandPalette({
  open,
  onOpenChange,
  items,
  placeholder = 'Jump to a view, website, or action...',
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: CommandItem[];
  placeholder?: string;
}) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        (item.hint?.toLowerCase().includes(q) ?? false)
    );
  }, [items, query]);

  const groups = useMemo(() => {
    const map = new Map<string, CommandItem[]>();
    for (const item of filtered) {
      const list = map.get(item.group) ?? [];
      list.push(item);
      map.set(item.group, list);
    }
    return Array.from(map.entries());
  }, [filtered]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="p-0 gap-0 max-w-lg overflow-hidden">
        <DialogTitle className="sr-only">Command menu</DialogTitle>
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-border pr-10">
          <Search className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden="true" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholder}
            autoFocus
            className="border-0 shadow-none h-7 px-0 text-[13px] focus-visible:ring-0"
          />
        </div>

        <div className="max-h-72 overflow-y-auto py-2">
          {groups.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              No matching commands for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            groups.map(([group, groupItems]) => (
              <div key={group} className="mb-2 last:mb-0">
                <div className="px-4 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-muted-foreground">
                  {group}
                </div>
                {groupItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onOpenChange(false);
                        item.onSelect();
                      }}
                      className="w-full px-4 py-2 flex items-center justify-between gap-3 text-left text-xs hover:bg-muted transition-colors"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        {Icon && (
                          <Icon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        )}
                        <span className="font-medium text-foreground truncate">
                          {item.label}
                        </span>
                      </span>
                      <span className="flex items-center gap-2 shrink-0">
                        {item.hint && (
                          <span className="font-mono text-[10px] text-muted-foreground">
                            {item.hint}
                          </span>
                        )}
                        <CornerDownLeft className="h-3 w-3 text-muted-foreground/60" />
                      </span>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        <div className="px-4 py-2 border-t border-border bg-muted/50 flex items-center justify-between text-[10px] font-mono text-muted-foreground">
          <span>Click or press Enter to navigate</span>
          <span>ESC to close</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
