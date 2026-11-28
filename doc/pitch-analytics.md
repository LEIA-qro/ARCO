---
title: "ARCO — Analítica y Cifras Verificadas para el Pitch (/pitch)"
date: "2026-11-27"
status: ready-for-ui
version: "2.0"
owner: "Diego Perea (DS3)"
consumer: "Felipe (UI — Next.js /pitch)"
project: "ARCO (Hackathon Querétaro Digital 2026)"
tags:
  - arco
  - hackathon
  - pitch
  - analytics
  - queretaro-digital
---

# ARCO — Analítica y Cifras Verificadas para el Pitch (`/pitch`)

> **Propósito:** Entregable DS3 (`WORKPLAN.md`, segunda pasada ampliada y verificada). Cifras 100 % verificadas y con fuente oficial para las escenas de apertura de `/pitch` (Next.js 16 + `motion/react` + `<CountUp>` + `<KineticText>` sobre lienzo `1920×1080`). **La web no inventa números:** cada dato aquí tiene cita, fecha, URL canónica y gancho narrativo directo hacia *"Verificar sin copiar"*.

---

## 1. Cifras Core para las Escenas de Apertura (Orden Narrativo)

Cada bloque corresponde a **un beat** en el motor de escenas (`{ id, stat, label, source, hook }`). Todas respetan la regla de *The Last Boring Slide*: **una cifra grande, una frase, fuente visible en línea chica debajo**.

### Beat 1 — Fricción y brecha digital en Querétaro (El problema cotidiano)
- **Cifra exacta:** **`12.8`** trámites, pagos o solicitudes por persona al año en Querétaro *(vs. `9.4` promedio nacional — **+36% más carga per cápita**)*
- **Etiqueta ejecutiva:** `12.8 trámites al año por queretano (+36% vs. media nacional)`
- **Datos de refuerzo (misma fuente):**
  - **`54.8%`** de los adultos en Querétaro interactuó con el gobierno por internet, pero solo **`31.1%`** completó trámites en línea (**brecha de 23.7 pp**; a nivel nacional solo **`16.2%`**).
  - **`40.8%`** se realizan de forma presencial; **`39.3%`** presentaron algún problema y, de esos, **`79%`** fueron **barreras al trámite** (largas filas, requisitos excesivos, ventanilla en ventanilla).
  - Contexto estatal: bajo *Querétaro Digital 2022–2027* se reporta **`50%–68%`** de trámites digitalizados (meta 100% al 2027, `https://tramites.queretaro.gob.mx/`).
- **Fuente oficial:** INEGI — *Encuesta Nacional de Calidad e Impacto Gubernamental (ENCIG) 2023*, Resultados Querétaro (publicado marzo 2024). URL: `https://www.inegi.org.mx/programas/encig/2023/`
- **Gancho hacia ARCO (*Verificar sin copiar*):** Digitalizar formularios sin interoperabilidad solo cambia el papel por PDFs repetidos. Si el gobierno pregunta en origen en lugar de pedir copias, cerramos esa brecha de 23.7 pp sin duplicar expedientes.

### Beat 2 — Escala de la amenaza en México (Contador en vivo)
- **Cifra exacta:** **`324,000 millones`** de intentos de ciberataque en México en 2024 *(y `40,600 millones` en el 1S 2025 / `58,100 millones` + `30,000 millones` de escaneos en monitoreo 2025; México es Top 3 más atacado en LATAM)*
- **Etiqueta ejecutiva:** `324 mil millones de intentos de ciberataque en México`
- **Tasa para contador en vivo (`t` segundos desde que abrió `/pitch`):**
  - `324,000,000,000 / 31,536,000 s ≈ 10,274 intentos/segundo`
  - **Texto sugerido (estilo *Last Boring Slide*):** *"Desde que empezó este pitch, México recibió `{Math.floor(elapsedSec * 10274).toLocaleString('es-MX')}` intentos de ciberataque."*
- **Fuente oficial:** Fortinet — *FortiGuard Labs Global Threat Landscape Report* (2024–2025, México). URL: `https://www.fortinet.com/resources/cyberglossary/global-threat-landscape-report`
- **Gancho hacia ARCO:** Con ataques automatizados por IA corriendo 24/7 (mentor STI), cada copia de un documento guardada en otra dependencia multiplica la superficie de ataque.

### Beat 3 — El factor humano y el costo real de una brecha (Justificación ejecutiva #1)
- **Cifra exacta:** **`USD $2.55M`** costo promedio de una brecha en el sector público *(global)* · **`USD $2.51M–$2.76M`** promedio LATAM *(global `$4.88M`)* · **`60%`** de las brechas involucran el **elemento humano**
- **Etiqueta ejecutiva:** `USD $2.55M por brecha en sector público · 60% factor humano`
- **Datos de refuerzo:**
  - **Ciclo de vida:** **`258 días`** promedio global para identificar (`194 días`) y contener (`64 días`) una brecha (IBM/Ponemon).
  - **Vector de entrada:** **`22%`** inician con credenciales robadas; en Administración Pública el elemento humano alcanzó hasta **`69%`** en DBIR 2024 (Verizon DBIR 2024–2025).
- **Fuentes oficiales:**
  - IBM Security & Ponemon Institute — *Cost of a Data Breach Report 2024 / 2025*. URL: `https://www.ibm.com/reports/data-breach`
  - Verizon — *2025 Data Breach Investigations Report (DBIR)*. URL: `https://www.verizon.com/business/resources/reports/dbir/`
- **Gancho hacia ARCO:** Ante Finanzas y jueces ejecutivos, la justificación #1 no es solo ahorrar tiempo: es **protección de datos desde los cimientos** (mentor STI). Si cae un nodo solicitante, hoy se exponen ~20 campos por persona; con ARCO solo hay veredictos booleanos y seudónimos no vinculables.

### Beat 4 — El bloqueador legal real (Por qué hoy nadie comparte)
- **Cifra exacta:** **`Arts. 19, 61 y 64 fr. II`** *(+ Arts. 33–34 vulneraciones y Arts. 68–70 EIPD a 30 días)*
- **Etiqueta ejecutiva:** `LPDPPSO Querétaro: proporcionalidad, finalidad y respaldo legal`
- **Fuente oficial:** *Ley de Protección de Datos Personales en Posesión de Sujetos Obligados del Estado de Querétaro* (Periódico Oficial *La Sombra de Arteaga*, 26/01/2018; última reforma 30/09/2021). URL: `https://legislaturaqueretaro.gob.mx/`
- **Gancho hacia ARCO:** Hoy las dependencias estatales son herméticas por miedo legal: *"si hay una fuga, culpan a quien compartió"* (Ing. Lemus / mentor STI). ARCO convierte compartir en un acto defendible: la dependencia custodia nunca entrega el dato, co-firma la política (2-de-3) y conserva prueba firmada de qué respondió, a quién y bajo qué artículo.

### Beat 5 — Piloto Querétaro (SEJUVE + Registro Civil + CEA)
- **Cifra exacta:** **`~504,000`** jóvenes de 18 a 29 años en Querétaro (**`21.3%`** de los `2,368,467` habitantes del estado; universo amplio SEJUVE 12–29 años `>730,000` / `~31%`)
- **Etiqueta ejecutiva:** `1 de cada 5 queretanos está en edad de programas SEJUVE (18–29)`
- **Fuente oficial:** INEGI — *Censo de Población y Vivienda 2020*, Querétaro (edad mediana: 29 años; 18–24 años ≈ 290 mil, 25–29 años ≈ 214 mil). URL: `https://www.inegi.org.mx/programas/ccpv/2020/`
- **Gancho hacia ARCO:** Piloto acotado de 90 días: SEJUVE verifica edad (Registro Civil) y residencia activa (CEA) para un programa juvenil, con cero copias nuevas. *(Alcance honesto: San Juan del Río opera con JAPAM y cae a revisión manual hasta integrar su nodo).*

### Beat 6 — ROI y Validación Internacional ("Una Sola Vez" / X-Road)
- **Cifra exacta:** **`>2,200 millones`** de consultas/año y **`>1,345 años laborales`** ahorrados al año en Estonia (X-Road) · **`~€5,000 millones/año`** de ahorro administrativo estimado en la UE (*Once-Only*)
- **Etiqueta ejecutiva:** `Estonia (X-Road): >1,345 años laborales ahorrados al año sin base central`
- **Datos de refuerzo:**
  - **Estonia:** **`99%–100%`** de servicios públicos en línea 24/7 y **`~2% del PIB`** ahorrado anualmente.
  - **Costo de fricción en México (ENCIG 2023):** **`$11,910.6 millones MXN/año`** costo total de corrupción en trámites y servicios públicos (`$3,368 MXN` promedio por víctima).
- **Fuentes oficiales:**
  - e-Estonia — *X-Road Interoperability Services* (2024–2025). URL: `https://e-estonia.com/service/interoperability-services/`
  - European Commission — *EU-wide digital Once-Only Principle* (estudio base OOTS). URL: `https://digital-strategy.ec.europa.eu/en/library/eu-wide-digital-once-only-principle-citizens-and-businesses-policy-options-and-their-impacts`
  - INEGI — *ENCIG 2023 Boletín de Prensa* (marzo 2024). URL: `https://www.inegi.org.mx/contenidos/saladeprensa/boletines/2024/EstSegPub/ENCIG_23.pdf`
- **Gancho hacia ARCO:** La arquitectura federada sin base central ya está probada a escala país. ARCO toma ese modelo y le suma **aserciones mínimas (sí/no)**, políticas firmadas 2-de-3 y evidencia automática para ISO/IEC 27001:2022.

---

## 2. Bloque Listo para Copiar en Next.js (`web/src/data/pitch-stats.ts`)

```ts
export interface PitchStat {
  id: string;
  beat: string;
  value: number;
  displayValue: string;
  unit?: string;
  label: string;
  sublabel: string;
  source: string;
  sourceDate: string;
  sourceUrl: string;
  arcoHook: string;
}

export const LIVE_ATTACK_RATE_PER_SEC = 10274; // 324,000,000,000 / 31,536,000 s (FortiGuard Labs MX 2024)

export const PITCH_STATS: PitchStat[] = [
  {
    id: "qro-tramites",
    beat: "problema-friccion",
    value: 12.8,
    displayValue: "12.8",
    unit: "trámites/año",
    label: "Trámites por persona al año en Querétaro (+36% vs. nacional)",
    sublabel: "Solo 31.1% completados en línea (brecha de 23.7 pp) · 79% de problemas son barreras al trámite",
    source: "INEGI — ENCIG 2023 (Querétaro)",
    sourceDate: "2024",
    sourceUrl: "https://www.inegi.org.mx/programas/encig/2023/",
    arcoHook: "Cada trámite repite las mismas copias. ARCO verifica en origen sin duplicar expedientes.",
  },
  {
    id: "mx-ciberataques",
    beat: "problema-amenaza",
    value: 324,
    displayValue: "324 mil M",
    unit: "intentos/año",
    label: "Intentos de ciberataque en México",
    sublabel: "Top 3 más atacado en LATAM · ~10,274 intentos por segundo",
    source: "Fortinet — FortiGuard Labs (México)",
    sourceDate: "2024–2025",
    sourceUrl: "https://www.fortinet.com/resources/cyberglossary/global-threat-landscape-report",
    arcoHook: "Cada copia de un documento en otra dependencia multiplica la superficie de ataque.",
  },
  {
    id: "brecha-costo",
    beat: "problema-costo",
    value: 2.55,
    displayValue: "USD $2.55M",
    label: "Costo promedio de una brecha en sector público",
    sublabel: "60% involucran elemento humano (Verizon DBIR 2025) · 258 días para detectar y contener",
    source: "IBM/Ponemon (2024–2025) & Verizon DBIR (2025)",
    sourceDate: "2024–2025",
    sourceUrl: "https://www.ibm.com/reports/data-breach",
    arcoHook: "Si cae un nodo solicitante, con ARCO no hay expedientes que robar: solo veredictos booleanos.",
  },
  {
    id: "qro-jovenes",
    beat: "piloto-sejuve",
    value: 21.3,
    displayValue: "21.3%",
    unit: "de la población",
    label: "Población de 18 a 29 años en Querétaro (~504 mil jóvenes)",
    sublabel: "Piloto de 90 días: SEJUVE verifica edad (Registro Civil) y residencia (CEA)",
    source: "INEGI — Censo de Población y Vivienda (Querétaro)",
    sourceDate: "2020",
    sourceUrl: "https://www.inegi.org.mx/programas/ccpv/2020/",
    arcoHook: "Un piloto acotado con impacto inmediato y cero copias nuevas de documentos.",
  },
  {
    id: "estonia-xroad",
    beat: "validacion-xroad",
    value: 1345,
    displayValue: ">1,345",
    unit: "años laborales/año",
    label: "Ahorro anual de X-Road en Estonia (>2,200 M consultas/año)",
    sublabel: "99%–100% servicios en línea · ~€5,000M/año ahorro estimado Once-Only en la UE",
    source: "e-Estonia (2024–2025) & Comisión Europea (OOTS)",
    sourceDate: "2024–2025",
    sourceUrl: "https://e-estonia.com/service/interoperability-services/",
    arcoHook: "Arquitectura federada probada a escala país; ARCO añade aserciones mínimas y evidencia ISO 27001.",
  },
];
```

---

## 3. Reglas de Seguridad Narrativa para `/pitch` (`BLUEPRINT.md` §5, C6, C34)

Antes de cerrar las copias de texto en `/pitch`, verificar que **NO** aparezca ninguna de estas frases:
- ❌ *"CFE"*, *"INE"* como nodo del piloto → ✅ Solo dependencias estatales: **SEJUVE, Registro Civil, CEA, Finanzas** (usar *"identificación oficial"* en lugar de *"INE"*).
- ❌ *"Un nodo central que distribuye las solicitudes"* → ✅ **"Consultas directas nodo a nodo; el directorio solo publica llaves y políticas."**
- ❌ *"Cumple ISO 27001"* → ✅ **"Genera evidencia de operación para controles del Anexo A de ISO/IEC 27001:2022."**
- ❌ *"Bitácora inalterable"* → ✅ **"Cualquier alteración se detecta (cadena firmada + conciliación bilateral + testigo externo)."**
- ❌ *"ARCO garantiza los derechos ARCO"* → ✅ **"Facilita Acceso y Rectificación en una sola fuente, sin perseguir copias."**
- ⚠️ *"Post-cuántico"* / *"Núcleo en Rust"*: incluir **solo** si pasan las compuertas de `WORKPLAN.md` y corren en la demo en vivo (C6, C35).
