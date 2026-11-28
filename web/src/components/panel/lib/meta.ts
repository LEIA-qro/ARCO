import type { Metadata } from "next";
import { vistaDe } from "@/lib/permisos/derivar";

/** Título de la pestaña de una vista del panel, el mismo de su encabezado (`VISTAS`); el layout le agrega "· ARCO". */
export function metaVista(ruta: string): Metadata {
  return { title: vistaDe(ruta)?.titulo ?? "Panel" };
}
