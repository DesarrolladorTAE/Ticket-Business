import { useCallback, useEffect, useState } from "react";

export const mensajeError = (error, porDefecto = "No fue posible cargar la información.") =>
  error?.response?.data?.message ?? error?.message ?? porDefecto;

/**
 * Carga asíncrona con estados explícitos. `deps` reinicia la consulta y
 * `recargar` la repite sin cambiar la pantalla de carga.
 */
export function useAsyncData(cargar, deps = [], valorInicial = null) {
  const [estado, setEstado] = useState({ datos: valorInicial, cargando: true, error: null });
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let vigente = true;

    const ejecutar = async () => {
      try {
        const datos = await cargar();

        if (vigente) setEstado({ datos, cargando: false, error: null });
      } catch (error) {
        if (vigente) setEstado({ datos: valorInicial, cargando: false, error: mensajeError(error) });
      }
    };

    ejecutar();

    return () => {
      vigente = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, intento]);

  const recargar = useCallback(() => {
    setEstado((previo) => ({ ...previo, cargando: previo.datos === null }));
    setIntento((previo) => previo + 1);
  }, []);

  return { ...estado, recargar };
}
