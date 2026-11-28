/**
 * Textos del portal que todavía no viven en `lib/rastreador/textos.ts`: ese archivo está congelado
 * mientras el PR 114 (CAPTCHA) siga abierto. Cuando se fusione, estas claves pasan a `T` y este
 * archivo se borra.
 */
export const TX = {
  /** título del acuse cuando la denuncia es simulada: no afirma que se registró */
  acuseTituloPrueba: "Denuncia de prueba",

  // nombres únicos: "número de referencia" (la consulta), "folio de tu solicitud" (lo que da la
  // dependencia al hacer el trámite) y "folio de tu denuncia" (lo que da el acuse)
  folioDenuncia: "Folio de tu denuncia",
  queLlevar: "El folio de tu solicitud y el número de referencia",
  acuseFallo: "No se pudo. Anota el folio de tu denuncia.",
} as const;
