/** @type {import('next').NextConfig} */
export default {
  // Sitio 100 % estático: `next build` deja todo en web/out y lo puede servir
  // el hub de Python, Caddy o un USB. Nada depende de la red en la demo.
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};
