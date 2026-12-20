import { createContext, useCallback, useEffect, useState } from "react";

export const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [dark, setDark] = useState(() => {
    try {
      const stored = localStorage.getItem("theme");

      if (stored) return stored === "dark";
    }

    catch {}

    return true;
  });

  useEffect(() => {
    const root = document.documentElement;

    if (dark) {
      root.classList.add("dark");
    }

    else {
      root.classList.remove("dark");
    }

    try { localStorage.setItem("theme", dark ? "dark" : "light"); }

    catch {}
  }, [dark]);

  const toggle = useCallback(() => setDark((d) => !d), []);

  return (
    <ThemeContext.Provider value={{ dark, toggle }}>
      {children}
    </ThemeContext.Provider>
  );
}
