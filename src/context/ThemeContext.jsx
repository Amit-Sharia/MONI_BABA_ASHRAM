import React, { createContext, useContext, useEffect } from "react";

export const THEMES = {
  LIGHT: "light"
};

const ThemeContext = createContext({
  theme: "light",
  setTheme: () => {},
  themes: THEMES
});

export function ThemeProvider({ children }) {
  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    root.setAttribute("data-theme", "light");
    root.classList.remove("dark", "calm");
    root.classList.add("light");
    root.style.colorScheme = "light";
    try {
      localStorage.removeItem("_ashram_theme");
      localStorage.removeItem("_ashram_theme_user_set");
    } catch {}
  }, []);

  return (
    <ThemeContext.Provider value={{ theme: "light", setTheme: () => {}, themes: THEMES }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  return context || { theme: "light", setTheme: () => {}, themes: THEMES };
}

export function ThemeToggle() {
  return null;
}

export default ThemeContext;
