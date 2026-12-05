import { useMemo } from "react";
import { Acceso } from "./acceso/Acceso.tsx";
import { leerCobroActivo } from "./acceso/sesion.ts";
import { servicioDeAuth } from "./firebase.ts";
import { PaginaPrivacidad, PaginaTerminos } from "./legales/PaginaLegal.tsx";
import { esRutaPrivacidad, esRutaTerminos } from "./legales/rutas.ts";
import { esRutaLanding } from "./landing/datos.ts";
import { Landing } from "./landing/Landing.tsx";
import { Vitrina } from "./vitrina/Vitrina.tsx";

function AplicacionPos() {
  const servicio = useMemo(() => servicioDeAuth(), []);
  const hayCobroActivo = useMemo(
    () => leerCobroActivo(window.location.search),
    [],
  );

  return <Acceso servicio={servicio} hayCobroActivo={hayCobroActivo} />;
}

export default function App() {
  const ruta = window.location.pathname;
  if (esRutaLanding(ruta)) {
    return <Landing />;
  }
  if (esRutaTerminos(ruta)) {
    return <PaginaTerminos />;
  }
  if (esRutaPrivacidad(ruta)) {
    return <PaginaPrivacidad />;
  }
  if (ruta === "/vitrina") {
    return <Vitrina />;
  }

  return <AplicacionPos />;
}
