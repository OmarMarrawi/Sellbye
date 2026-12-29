"use client";

import { useMemo, useState } from "react";
import { ChevronRight } from "lucide-react";
import type { CategoryDTO } from "@/lib/types";
import { useCategoryName } from "@/hooks/use-i18n";
import { cn } from "@/lib/utils";

/**
 * Collapsible category tree.
 *
 * A plain `<Select>` flattens the 154 categories into one endless list where
 * the three levels are only visible by indentation. This picker keeps the tree
 * a tree: every top-level category expands and collapses, so the list stays
 * short and the user navigates the hierarchy instead of scrolling past it.
 *
 * Props keep it usable from both the post-ad form and the search filters.
 */
export function CategoryTreePicker({
  categories,
  value,
  onSelect,
  placeholder,
  allowAll,
  allLabel,
  emptyLabel,
  showCounts = false,
  maxHeight = "22rem",
  className,
  expandLabel = "Expand",
  collapseLabel = "Collapse",
  hint = "",
}: {
  categories: CategoryDTO[] | undefined;
  /** Selected value: the category `path` (or `slug` for top level). */
  value: string;
  onSelect: (value: string) => void;
  placeholder?: string;
  /** Adds an "all categories" row at the top and treats "" as selected. */
  allowAll?: boolean;
  allLabel?: string;
  emptyLabel?: string;
  showCounts?: boolean;
  maxHeight?: string;
  className?: string;
  expandLabel?: string;
  collapseLabel?: string;
  /** One-line hint above the tree: expand first, then pick. */
  hint?: string;
}) {
  const categoryName = useCategoryName();
  const [open, setOpen] = useState<Record<string, boolean>>({});

  const roots = categories ?? [];

  /* The label of the current selection, searched through the whole tree. */
  const selectedLabel = useMemo(() => {
    if (!value) return "";
    const walk = (nodes: CategoryDTO[]): string | null => {
      for (const n of nodes) {
        if ((n.path || n.slug) === value) return categoryName(n.slug, n.name, n.names);
        const hit = walk(n.children ?? []);
        if (hit) return hit;
      }
      return null;
    };
    return walk(roots) ?? "";
  }, [value, roots, categoryName]);

  /* Only the user's own toggles decide what is open. Selecting a category
     closes everything, which is what `choose` below does. */
  const expanded = open;

  /* Toggle from the previous state, not from the memoised snapshot: two
     quick clicks on the same chevron must not both read the same value. */
  const toggle = (id: string) =>
    setOpen((prev) => {
      const isOpen = prev[id] ?? expanded[id] ?? false;
      return { ...prev, [id]: !isOpen };
    });

  /* Klick auf eine Zeile:
     - Zweig mit Unterkategorien, noch zu  -> aufklappen (noch nicht auswaehlen)
     - Zweig mit Unterkategorien, offen    -> auswaehlen, Baum bleibt offen
     - Blatt (keine Unterkategorien)       -> sofort auswaehlen
     Der Baum wird nie automatisch zugeklappt: der Nutzer sieht nach der
     Auswahl weiter, wo er ist, und kann eine Unterkategorie daneben waehlen. */
  const choose = (id: string, hasChildren: boolean) => {
    if (hasChildren && !(open[id] ?? false)) {
      setOpen((prev) => ({ ...prev, [id]: true }));
      return;
    }
    onSelect(id);
  };

  if (!categories) {
    return (
      <div className={cn("rounded-lg border bg-card p-3", className)}>
        <div className="h-9 animate-pulse rounded-md bg-muted motion-reduce:animate-none" />
      </div>
    );
  }

  return (
    <div
      className={cn("rounded-lg border bg-card", className)}
      role="tree"
      aria-label={placeholder}
    >
      {/* selected value */}
      <div className="border-b px-3 py-2 text-sm font-semibold">
        {value ? (
          <span className="flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
            {selectedLabel || placeholder}
          </span>
        ) : (
          <span className="text-muted-foreground">{placeholder}</span>
        )}
      </div>

      <div className="overflow-y-auto p-1.5 scrollbar-slim" style={{ maxHeight }}>
        {allowAll ? (
          <button
            type="button"
            role="treeitem"
            aria-selected={!value}
            onClick={() => onSelect("")}
            className={cn(
              "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-start text-sm transition-colors hover:bg-muted",
              !value && "bg-primary/10 font-semibold text-primary",
            )}
          >
            {allLabel}
          </button>
        ) : null}

        {roots.length === 0 ? (
          <p className="px-2 py-6 text-center text-sm text-muted-foreground">
            {emptyLabel}
          </p>
        ) : null}

        {roots.length > 0 ? (
          <p className="px-2 pb-1.5 pt-1 text-[11px] leading-snug text-muted-foreground">
            {hint}
          </p>
        ) : null}

        {roots.map((node) => (
          <TreeBranch
            key={node.path || node.slug}
            node={node}
            depth={1}
            value={value}
            expanded={expanded}
            onToggle={toggle}
            onSelect={choose}
            label={(n) => categoryName(n.slug, n.name, n.names)}
            showCounts={showCounts}
            expandLabel={expandLabel}
            collapseLabel={collapseLabel}
          />
        ))}
      </div>
    </div>
  );
}

function TreeBranch({
  node,
  depth,
  value,
  expanded,
  onToggle,
  onSelect,
  label,
  showCounts,
  expandLabel,
  collapseLabel,
}: {
  node: CategoryDTO;
  depth: number;
  value: string;
  expanded: Record<string, boolean>;
  onToggle: (id: string) => void;
  onSelect: (id: string, hasChildren: boolean) => void;
  label: (n: CategoryDTO) => string;
  showCounts: boolean;
  expandLabel: string;
  collapseLabel: string;
}) {
  const id = node.path || node.slug;
  const children = node.children ?? [];
  const hasChildren = children.length > 0;
  const isOpen = Boolean(expanded[id]);
  const isActive = value === id;

  return (
    <div
      role="treeitem"
      aria-level={depth}
      aria-expanded={hasChildren ? isOpen : undefined}
      aria-selected={isActive}
    >
      <div
        className={cn(
          "group flex items-center gap-1 rounded-md transition-colors",
          isActive ? "bg-primary/10" : "hover:bg-muted",
        )}
        style={{ paddingInlineStart: `${0.25 + (depth - 1) * 0.75}rem` }}
      >
        {/* chevron: expands / collapses this branch */}
        {hasChildren ? (
          <button
            type="button"
            onClick={() => onToggle(id)}
            aria-label={isOpen ? collapseLabel : expandLabel}
            aria-expanded={isOpen}
            className="press grid size-6 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-background/70 hover:text-foreground"
          >
            <ChevronRight
              className={cn(
                "size-3.5 transition-transform duration-200 motion-reduce:transition-none",
                isOpen && "rotate-90 rtl:-rotate-90",
              )}
              aria-hidden="true"
            />
          </button>
        ) : (
          <span className="size-6 shrink-0" aria-hidden="true" />
        )}

        {/* row: selects this category */}
        <button
          type="button"
          onClick={() => onSelect(id, hasChildren)}
          className={cn(
            "flex min-w-0 flex-1 items-center gap-1.5 py-1.5 pe-2 text-start text-sm",
            depth === 1 && "font-semibold",
            depth === 3 && "text-[13px] text-muted-foreground",
            isActive && "text-primary",
          )}
        >
          <span className="truncate">{label(node)}</span>
          {showCounts && node.count > 0 ? (
            <span className="shrink-0 text-[11px] text-muted-foreground">({node.count})</span>
          ) : null}
        </button>
      </div>

      {/* children, only when expanded */}
      {hasChildren && isOpen ? (
        <div role="group" className="relative">
          {/* guide line so the nesting reads at a glance */}
          <span
            className="pointer-events-none absolute top-0 bottom-1 w-px bg-border"
            style={{ insetInlineStart: `${1.55 + (depth - 1) * 0.75}rem` }}
            aria-hidden="true"
          />
          {children.map((child) => (
            <TreeBranch
              key={child.path || child.slug}
              node={child}
              depth={depth + 1}
              value={value}
              expanded={expanded}
              onToggle={onToggle}
              onSelect={onSelect}
              label={label}
              showCounts={showCounts}
              expandLabel={expandLabel}
              collapseLabel={collapseLabel}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
