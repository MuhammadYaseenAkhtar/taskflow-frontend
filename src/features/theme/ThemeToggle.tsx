import { Moon, Sun, Monitor } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme, type Theme } from "./theme-context";

const themeIcons: Record<Theme, typeof Sun> = {
  dark: Moon,
  light: Sun,
  system: Monitor,
};

const themeLabels: Record<Theme, string> = {
  dark: "Dark mode",
  light: "Light mode",
  system: "System theme",
};

function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggleTheme, resolvedTheme } = useTheme();
  const Icon = themeIcons[theme];

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={toggleTheme}
      className={`relative ${className ?? ""}`}
      aria-label={`Switch theme (currently ${theme})`}
      title={themeLabels[theme]}
    >
      <Icon className="size-4" />
      <span className="capitalize">{theme}</span>
      {theme === "system" && (
        <span
          className="absolute -bottom-0.5 -right-0.5 flex size-2.5 items-center justify-center"
          aria-hidden
        >
          <span
            className={`size-1.5 rounded-full ${
              resolvedTheme === "dark" ? "bg-blue-400" : "bg-amber-500"
            }`}
          />
        </span>
      )}
    </Button>
  );
}

export { ThemeToggle };
