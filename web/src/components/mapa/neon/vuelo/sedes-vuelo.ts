// Catálogo de presentación de Acceso, contrastado con web/src/components/mapa/dependencias.json.
// Las posiciones separan los pines en la maqueta. No sustituyen las coordenadas oficiales.
export const SEDES_VUELO = {
  sejuve: { rotulo: "SEJUVE", color: "#22ddca", x: 213, y: 676, alto: 47, ancho: 20, fondo: 17, rumbo: -39 },
  registro_civil: { rotulo: "REGISTRO CIVIL", color: "#bc86ff", x: 540, y: 477, alto: 53, ancho: 18, fondo: 17, rumbo: 29 },
  cea: { rotulo: "CEA", color: "#479aff", x: 796, y: 262, alto: 37, ancho: 24, fondo: 18, rumbo: 34 },
  finanzas: { rotulo: "SECRETARÍA DE FINANZAS", color: "#ffb03f", x: 362, y: 825, alto: 58, ancho: 16, fondo: 17, rumbo: 16 },
  dif: { rotulo: "DIF", color: "#f594ba", x: 472, y: 660, alto: 31, ancho: 16, fondo: 14, rumbo: 7 },
  ameq: { rotulo: "AMEQ", color: "#8ad873", x: 336, y: 592, alto: 35, ancho: 17, fondo: 14, rumbo: -16 },
  usebeq: { rotulo: "USEBEQ", color: "#eddb7c", x: 632, y: 353, alto: 34, ancho: 16, fondo: 16, rumbo: 13 },
  "sti-gobierno-digital": { rotulo: "STI · GOBIERNO DIGITAL", color: "#8ce8ff", x: 700, y: 490, alto: 41, ancho: 17, fondo: 13, rumbo: 26 },
  segob: { rotulo: "SEGOB", color: "#f56c61", x: 415, y: 355, alto: 42, ancho: 19, fondo: 17, rumbo: -27 },
  contraloria: { rotulo: "CONTRALORÍA", color: "#dba980", x: 190, y: 835, alto: 35, ancho: 17, fondo: 19, rumbo: -30 },
  sedeq: { rotulo: "SEDEQ", color: "#67bb87", x: 580, y: 115, alto: 36, ancho: 18, fondo: 17, rumbo: -8 },
  seseq: { rotulo: "SESEQ", color: "#ed62a3", x: 130, y: 535, alto: 33, ancho: 15, fondo: 18, rumbo: -34 },
  sedesoq: { rotulo: "SEDESOQ", color: "#ff8650", x: 640, y: 640, alto: 37, ancho: 19, fondo: 14, rumbo: 23 },
  ssc: { rotulo: "SSC", color: "#8493ed", x: 865, y: 85, alto: 39, ancho: 15, fondo: 17, rumbo: 36 },
  irceq: { rotulo: "IRCEQ", color: "#bce044", x: 340, y: 1015, alto: 33, ancho: 19, fondo: 15, rumbo: -13 },
  iveq: { rotulo: "IVEQ", color: "#49b0aa", x: 670, y: 220, alto: 36, ancho: 18, fondo: 13, rumbo: 20 },
  semujeres: { rotulo: "SEMUJERES", color: "#e278f8", x: 415, y: 490, alto: 38, ancho: 16, fondo: 16, rumbo: -18 },
} as const;

export type SedeVuelo = keyof typeof SEDES_VUELO;
export const ids = Object.keys(SEDES_VUELO) as SedeVuelo[];
