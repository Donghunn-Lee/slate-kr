"use client";

import { cn } from "@/lib/utils";

type PillProps = {
  active: boolean;
  onClick: () => void;
  children: string;
};

export const Pill = ({ active, onClick, children }: PillProps) => (
  <button
    type="button"
    onClick={onClick}
    className={cn(
      "rounded-sm px-2.5 py-1 text-caption transition-colors",
      active ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground"
    )}
  >
    {children}
  </button>
);
