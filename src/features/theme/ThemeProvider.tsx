import { useEffect, useState, useCallback } from "react";
import {
  type Theme,
  ThemeProviderContext,
} from "./theme-context";

type ThemeProviderProps = {
  children: React.ReactNode;
  defaultTheme?: Theme;
  storageKey?: string;
};

function getSystemTheme(): "dark" | "light" {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function ThemeProvider({
  children,
  defaultTheme = "system",
  storageKey = "vite-ui-theme",
}: ThemeProviderProps) {
  const [theme, setThemeState] = useState<Theme>(
    () => (localStorage.getItem(storageKey) as Theme) || defaultTheme,
  );

  const [resolvedTheme, setResolvedTheme] = useState<"dark" | "light">(() => {
    const stored = localStorage.getItem(storageKey) as Theme | null;
    const effective = stored || defaultTheme;
    return effective === "system" ? getSystemTheme() : effective;
  });

  const setTheme = useCallback(
    (next: Theme) => {
      localStorage.setItem(storageKey, next);
      setThemeState(next);
    },
    [storageKey],
  );

  const toggleTheme = useCallback(() => {
    const order: Theme[] = ["dark", "light", "system"];
    const currentIndex = order.indexOf(theme);
    const next = order[(currentIndex + 1) % order.length];
    setTheme(next);
  }, [theme, setTheme]);

  // Resolve "system" to actual theme and apply classes
  useEffect(() => {
    const root = document.documentElement;

    const applyTheme = (actual: "dark" | "light") => {
      setResolvedTheme(actual);
      root.classList.remove("light", "dark");
      root.classList.add(actual);
    };

    if (theme === "system") {
      const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

      const handleChange = () => {
        applyTheme(mediaQuery.matches ? "dark" : "light");
      };

      // Apply immediately
      applyTheme(getSystemTheme());

      // Listen for changes
      mediaQuery.addEventListener("change", handleChange);
      return () => mediaQuery.removeEventListener("change", handleChange);
    } else {
      applyTheme(theme);
    }
  }, [theme]);

  return (
    <ThemeProviderContext.Provider
      value={{ theme, resolvedTheme, setTheme, toggleTheme }}
    >
      {children}
    </ThemeProviderContext.Provider>
  );
}

export { ThemeProvider };
