import { useEffect, type ReactNode } from "react";
import { useAppSelector } from "@/app/hooks";

export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useAppSelector((state) => state.workspace.theme);

  useEffect(() => {
    const root = document.documentElement;
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

    const applyTheme = () => {
      const resolvedDark =
        theme === "dark" || (theme === "system" && mediaQuery.matches);
      root.classList.toggle("dark", resolvedDark);
    };

    applyTheme();
    mediaQuery.addEventListener("change", applyTheme);
    return () => mediaQuery.removeEventListener("change", applyTheme);
  }, [theme]);

  return <>{children}</>;
}
