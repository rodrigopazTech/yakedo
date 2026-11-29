import { useMemo } from "react";
import { Acceso } from "./acceso/Acceso.tsx";
import { leerCobroActivo } from "./acceso/sesion.ts";
import { servicioDeAuth } from "./firebase.ts";
import { esRutaLanding } from "./landing/datos.ts";
import { Landing } from "./landing/Landing.tsx";

function AplicacionPos() {
  const servicio = useMemo(() => servicioDeAuth(), []);
  const hayCobroActivo = useMemo(
    () => leerCobroActivo(window.location.search),
    [],
  );

  return <Acceso servicio={servicio} hayCobroActivo={hayCobroActivo} />;
}

export default function App() {
  if (esRutaLanding(window.location.pathname)) {
    return <Landing />;
  }

  return <AplicacionPos />;
}
