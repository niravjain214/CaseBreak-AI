import { Moon, Palette, Sun } from "lucide-react";
import { useAppStore, type ThemeMode } from "@/lib/store";
import { cn } from "@/lib/utils";

const THEME_OPTIONS: {
  id: ThemeMode;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "default", label: "Default", icon: Palette },
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
];

export function ThemeSwitcher() {
  const { theme, setTheme } = useAppStore();

  return (
    <div
      className="inline-flex items-center rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-subtle)] p-0.5"
      role="group"
      aria-label="Theme selection"
    >
      {THEME_OPTIONS.map((opt) => {
        const Icon = opt.icon;
        const active = theme === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => setTheme(opt.id)}
            aria-pressed={active}
            title={`${opt.label} theme`}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-all",
              active
                ? "bg-[var(--cb-surface)] text-[var(--cb-primary)] shadow-sm"
                : "text-[var(--cb-text-muted)] hover:text-[var(--cb-text)]"
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
