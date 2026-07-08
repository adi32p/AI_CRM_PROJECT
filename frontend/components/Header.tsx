import { Workflow } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

export function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-bg/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <div className="flex items-center gap-2.5">
          <div className="rounded-lg bg-accent-soft p-2 text-accent">
            <Workflow size={18} />
          </div>
          <div>
            <p className="font-display text-sm font-semibold leading-tight text-ink">
              AI CRM Importer
            </p>
            <p className="text-[11px] leading-tight text-ink-muted">GrowEasy</p>
          </div>
        </div>
        <ThemeToggle />
      </div>
    </header>
  );
}
