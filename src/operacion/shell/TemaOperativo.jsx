/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { CssBaseline, ThemeProvider } from "@mui/material";

import { createAppTheme } from "../../theme/theme";

const CLAVE_TEMA = "panel-ticket:tema";

const TemaContext = createContext({ modo: "light", alternar: () => {} });

const modoInicial = () => {
  const guardado = localStorage.getItem(CLAVE_TEMA);

  if (guardado === "light" || guardado === "dark") return guardado;

  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

/**
 * Aísla el tema plano del área operativa: la landing y el login heredados
 * conservan su apariencia hasta que se migren.
 */
export function TemaOperativo({ children }) {
  const [modo, setModo] = useState(modoInicial);
  const tema = useMemo(() => createAppTheme(modo), [modo]);

  useEffect(() => {
    localStorage.setItem(CLAVE_TEMA, modo);
    document.documentElement.style.colorScheme = modo;

    return () => {
      document.documentElement.style.removeProperty("color-scheme");
    };
  }, [modo]);

  const alternar = useCallback(() => {
    setModo((previo) => (previo === "dark" ? "light" : "dark"));
  }, []);

  const valor = useMemo(() => ({ modo, alternar }), [modo, alternar]);

  return (
    <TemaContext.Provider value={valor}>
      <ThemeProvider theme={tema}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </TemaContext.Provider>
  );
}

export const useTema = () => useContext(TemaContext);
