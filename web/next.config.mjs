import { readFileSync } from "node:fs";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants.js";

/** @type {import('next').NextConfig} */
const base = {
  // Sitio 100 % estático: `next build` deja todo en web/out y lo puede servir
  // el hub de Python, Caddy o un USB. Nada depende de la red en la demo.
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

// Puente de desarrollo: `next dev` corre en :3000 y el hub en :8787. Next 16 no admite
// `rewrites` con `output: "export"` (docs: guides/static-exports, "Unsupported Features"), así
// que SOLO en `next dev` se quita `output` y se reenvían /api/* y /events al hub. `next build`
// recibe `base` tal cual: la salida estática no cambia.
function hubUrl() {
  if (process.env.ARCO_HUB_URL) return process.env.ARCO_HUB_URL.replace(/\/$/, "");
  const nodes = JSON.parse(readFileSync(new URL("../config/nodes.json", import.meta.url), "utf8"));
  return nodes.hub.replace(/\/$/, "");
}

export default function config(phase) {
  if (phase !== PHASE_DEVELOPMENT_SERVER) return base;
  const { output: _export, ...dev } = base;
  const hub = hubUrl();
  return {
    ...dev,
    // Sin esto, el servidor de dev comprime con gzip la respuesta del proxy y el SSE se queda
    // en el búfer del compresor: el navegador abre /events pero no recibe ningún evento.
    // (Medido: con `Accept-Encoding: gzip` llegaban 10 bytes en 3 s.)
    compress: false,
    async rewrites() {
      // Con trailingSlash: true, Next primero redirige /events → /events/ (308) y luego aplica
      // el rewrite; por eso las fuentes llevan "/" final y el destino no (el hub no la usa).
      // EventSource y fetch siguen el 308 conservando método y cuerpo.
      return [
        { source: "/events/", destination: `${hub}/events` },
        { source: "/api/:path*/", destination: `${hub}/api/:path*` },
      ];
    },
  };
}
