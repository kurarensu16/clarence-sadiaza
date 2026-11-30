"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type IdeTheme = "carbon-dark" | "tokyo-night" | "paper-light";

export const IDE_THEMES: Array<{
  id: IdeTheme;
  label: string;
  description: string;
  swatch: string;
}> = [
  {
    id: "carbon-dark",
    label: "Carbon Dark",
    description: "Neutral charcoal editor",
    swatch: "#14161b",
  },
  {
    id: "tokyo-night",
    label: "Tokyo Night",
    description: "Muted slate & indigo",
    swatch: "#1a1b26",
  },
  {
    id: "paper-light",
    label: "Paper Light",
    description: "High-contrast light editor",
    swatch: "#ffffff",
  },
];

interface ThemeContextValue {
  theme: IdeTheme;
  setTheme: (theme: IdeTheme) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "carbon-dark",
  setTheme: () => {},
});

const STORAGE_KEY = "ide-portfolio-theme";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<IdeTheme>("carbon-dark");

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY) as IdeTheme | null;
    if (
      saved === "carbon-dark" ||
      saved === "tokyo-night" ||
      saved === "paper-light"
    ) {
      setThemeState(saved);
      document.documentElement.setAttribute("data-theme", saved);
    } else {
      document.documentElement.setAttribute("data-theme", "carbon-dark");
    }
  }, []);

  const setTheme = (next: IdeTheme) => {
    setThemeState(next);
    window.localStorage.setItem(STORAGE_KEY, next);
    document.documentElement.setAttribute("data-theme", next);
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useIdeTheme() {
  return useContext(ThemeContext);
}
