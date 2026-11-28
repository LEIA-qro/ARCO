---
title: "ARCO — Analítica y Cifras Verificadas para el Pitch (/pitch)"
date: "2026-11-27"
status: verified-ready-for-ui
version: "3.0"
owner: "Diego Perea (DS3)"
consumer: "Felipe (UI — Next.js /pitch)"
project: "ARCO (Hackathon Querétaro Digital 2026)"
tags:
  - arco
  - hackathon
  - pitch
  - analytics
  - queretaro-digital
  - verified
---

# ARCO — Analítica y Cifras Verificadas para el Pitch (`/pitch`)

> **Propósito:** Entregable DS3 (`WORKPLAN.md`, versión 3.0 auditada línea por línea contra fuentes primarias oficiales). Cifras **100 % verificadas** para las escenas de apertura de `/pitch` (Next.js 16 + `motion/react` + `<CountUp>` + `<KineticText>` sobre lienzo `1920×1080`). **La web no inventa ni extrapola números:** cada cifra aquí tiene alcance exacto, cohorte temporal explícita (sin mezclar años), URL canónica y gancho narrativo directo hacia *"Verificar sin copiar"*.

---

## 1. Cifras Core para las Escenas de Apertura (Orden Narrativo)

Cada bloque corresponde a **un beat** en el motor de escenas (`{ id, stat, label, source, hook }`). Todas respetan la regla de *The Last Boring Slide*: **una cifra grande, una frase, fuente visible en línea chica debajo**.

### Beat 1 — Fricción burocrática en Querétaro (El problema cotidiano)
- **Cifra exacta:** **`12.6`** trámites, pagos o solicitudes de servicios públicos por persona al año en Querétaro — **1.er lugar nacional** *(vs. `9.5` promedio nacional: **`+32.6%`** más carga per cápita; segundo lugar Sonora con `12.4`; menores promedios: Estado de México `7.1` y Puebla `7.2`)*.
- **Etiqueta ejecutiva:** `Querétaro: 1.er lugar nacional en trámites por persona (12.6 al año vs. 9.5 nacional)`
- **Alcance metodológico exacto:** Población de 18 años y más que reside en áreas urbanas de 100 mil habitantes o más.
- **Fuente oficial:** INEGI — *Encuesta Nacional de Calidad e Impacto Gubernamental (ENCIG) 2025*, Principales Resultados (publicada en mayo de 2026).
  - Portal: `https://www.inegi.org.mx/programas/encig/2025/`
  - Principales resultados (PDF): `https://www.inegi.org.mx/contenidos/programas/encig/2025/doc/encig2025_principales_resultados.pdf`
- **Gancho hacia ARCO (*Verificar sin copiar*):** Querétaro lidera la carga de trámites por persona en todo el país. Digitalizar formularios sin interoperabilidad solo cambia el papel por PDFs repetidos; si una dependencia pregunta en origen en lugar de pedir copias, reducimos fricción sin duplicar expedientes.

### Beat 2 — Escala de la amenaza en México (Contador en vivo)
- **Cifra exacta:** **`324,000 millones`** de **intentos** de ciberataque en México en 2024 *(y **`40,600 millones`** de intentos registrados en el primer semestre de 2025)*.
- **Etiqueta ejecutiva:** `324 mil millones de intentos de ciberataque en México (2024)`
- **Precisión obligatoria de redacción:** Decir siempre **"intentos"** (o *"intentos/eventos maliciosos"*), **nunca** *"ataques consumados"*. La telemetría de FortiGuard contabiliza eventos automatizados y escaneos (~60% corresponde a reconocimiento).
- **Tasa para contador en vivo (`t` segundos desde que abrió `/pitch`):**
  - `324,000,000,000 / 31,536,000 s ≈ 10,274 intentos/segundo` *(aritmética exacta sobre 365 días, referencia 2024)*.
  - **Texto sugerido (estilo *Last Boring Slide*):** *"Al ritmo registrado en México, desde que empezó este pitch ocurrieron `{Math.floor(elapsedSec * 10274).toLocaleString('es-MX')}` intentos de ciberataque."*
- **Fuente oficial:** Fortinet — *FortiGuard Labs Global Threat Landscape Report* (telemetría México 2024 y 1S 2025). URL: `https://www.fortinet.com/resources/cyberglossary/global-threat-landscape-report`
- **Gancho hacia ARCO:** Con intentos automatizados e impulsados por IA corriendo 24/7 (mentor STI), cada copia de un documento guardada en otra dependencia multiplica la superficie de ataque.

### Beat 3 — El factor humano y el costo real de una brecha (Justificación ejecutiva #1)
- **Cifra exacta (sin mezclar cohortes anuales):**
  - **Costo promedio en Latinoamérica (cohorte 2024):** **`USD $2.76M`** por brecha de datos *(referencia global 2024: **`USD $4.88M`**)*.
  - **Ciclo de vida promedio global (cohorte 2024):** **`258 días`** para identificar (`194 días`) y contener (`64 días`) una brecha. *(Nota de trazabilidad: en su edición 2025, IBM reportó un promedio global de `USD $4.44M`; aquí se mantiene la cohorte 2024 de forma uniforme porque incluye el desglose LATAM y ciclo de vida confirmados en la misma edición).*
  - **Factor humano y vector inicial (cohorte 2025):** **`60%`** de las brechas involucran el **elemento humano** y **`22%`** inician con **abuso de credenciales** *(credenciales comprometidas/robadas como vector de acceso inicial)*.
- **Etiqueta ejecutiva:** `USD $2.76M por brecha en LATAM (IBM 2024) · 60% factor humano (DBIR 2025)`
- **Fuentes oficiales:**
  - IBM Security & Ponemon Institute — *Cost of a Data Breach Report 2024*. URL: `https://www.ibm.com/reports/data-breach` · Resumen 2024: `https://www.ibm.com/think/insights/whats-new-2024-cost-of-a-data-breach-report`
  - Verizon — *2025 Data Breach Investigations Report (DBIR)*. URL: `https://www.verizon.com/business/resources/reports/dbir/`
- **Gancho hacia ARCO:** Ante Finanzas y jueces ejecutivos, la justificación #1 no es solo ahorrar tiempo: es **protección de datos desde los cimientos** (mentor STI). Si cae un nodo solicitante por error humano o credenciales comprometidas, hoy se exponen copias cruzadas de expedientes de otras dependencias; con ARCO el conector no crea copias nuevas y sus bitácoras solo guardan metadatos y seudónimos no vinculables (C23).

### Beat 4 — El bloqueador legal real (Por qué hoy nadie comparte)
- **Cifra exacta:** **`Arts. 19, 61 y 64 fr. II`** *(+ **`Arts. 33–34`** bitácora y notificación sin dilación de vulneraciones significativas, y **`Arts. 68–70`** Evaluación de Impacto en la Protección de Datos Personales — EIPD — presentada ante la Comisión al menos **30 días naturales** antes de operar o modificar el sistema)*.
  - **Art. 19 (Proporcionalidad):** Solo tratar datos adecuados, relevantes y estrictamente necesarios para la finalidad.
  - **Art. 61 (Confidencialidad y finalidad):** El receptor debe mantener confidencialidad y usar los datos exclusivamente para el fin que motivó la transferencia.
  - **Art. 64 fr. II (Transferencias entre responsables):** Permite transferencias sin consentimiento entre sujetos obligados para facultades propias, compatibles o análogas con la finalidad original.
- **Etiqueta ejecutiva:** `LPDPPSO Querétaro: proporcionalidad, finalidad y respaldo legal`
- **Fuente oficial:** *Ley de Protección de Datos Personales en Posesión de Sujetos Obligados del Estado de Querétaro* (Periódico Oficial *La Sombra de Arteaga*, publicada el 26/01/2018, en vigor 27/01/2018; última reforma relevante 30/09/2021, fe de erratas 08/10/2021). URL: `https://legislaturaqueretaro.gob.mx/`
- **Gancho hacia ARCO:** Hoy las dependencias estatales son herméticas por miedo legal: *"si hay una fuga, culpan a quien compartió"* (mentor STI). ARCO convierte compartir en un acto defendible: la dependencia custodia nunca entrega el expediente completo, participa como firmante elegible en el esquema 2-de-3, valida autoritativamente cada consulta y conserva registro firmado (`assertion_hash`) de qué respondió, a quién y bajo qué artículo.

### Beat 5 — Piloto Querétaro (SEJUVE + Registro Civil + CEA)
- **Cifra exacta:** **`21.3%`** de la población estatal tiene entre 18 y 29 años (**`~504 mil`** jóvenes — **más de 1 de cada 5 queretanos**), sobre un total de **`2,368,467`** habitantes en Querétaro *(48.8% hombres, 51.2% mujeres; edad mediana: **`29 años`**)*.
- **Etiqueta ejecutiva:** `1 de cada 5 queretanos tiene entre 18 y 29 años (21.3% · ~504 mil jóvenes)`
- **Fuentes oficiales:**
  - INEGI — *Censo de Población y Vivienda 2020*, Querétaro (población total `2,368,467` y edad mediana `29 años`). URL: `https://www.inegi.org.mx/programas/ccpv/2020/`
  - Centros de Integración Juvenil (CIJ, Gobierno de México) — *Diagnóstico sociodemográfico de Querétaro sobre Censo 2020* (`21.3%` población 18–29 años).
- **Gancho hacia ARCO:** Piloto acotado de 90 días: SEJUVE verifica edad (Registro Civil) y residencia activa (CEA) para un programa juvenil, con cero copias nuevas. *(Alcance honesto: San Juan del Río opera con JAPAM y cae a revisión manual hasta integrar su nodo).*

### Beat 6 — ROI y Validación Internacional ("Una Sola Vez" / X-Road) y Costo de Fricción en México
- **Cifras exactas:**
  - **Estonia — X-Road:** **`>1,345 años laborales`** ahorrados al año, **`~2,700 millones`** de consultas anuales y **`100%`** de los servicios públicos disponibles en línea 24/7 *(hito completado en diciembre de 2024)*.
  - **Estonia — Firma digital / eID (aclaración de atribución):** El ahorro estimado de **`~2% del PIB`** anual *(~5 días laborales por adulto/año)* lo atribuye e-Estonia a la **firma digital (eID/DigiDoc)**, **no** a X-Road. *(Usar solo con esa atribución exacta).*
  - **Unión Europea (*Once-Only*):** **Hasta `€5,000 millones/año`** en ahorro administrativo neto estimado por extender el principio *Once-Only* a escala europea *(estudio base `SMART 2015/0062`, DG CONNECT, 2017, precursor del OOTS)*.
  - **Costo de corrupción en trámites en México (ENCIG 2025):** **`$17,707.4 millones MXN`** de costo total nacional y **`$3,865 MXN`** promedio por víctima.
- **Etiqueta ejecutiva:** `Estonia (X-Road): >1,345 años laborales ahorrados al año sin base central`
- **Fuentes oficiales:**
  - e-Estonia — *X-Road Interoperability Services* (`>1,345` años laborales; `100%` servicios en línea; `~2% PIB` atribuido a firma digital). URL: `https://e-estonia.com/service/interoperability-services/`
  - RIA / EBRA (2023) — *Estonian e-Business Register & X-Road* (`~2,700 millones` de consultas anuales). URL: `https://ebra.be/wp-content/uploads/2023/07/EBRA2023-Estonian-e-Business-Register-and-sustainability.pdf`
  - Comisión Europea (DG CONNECT, feb. 2017) — *EU-wide digital Once-Only Principle for citizens and businesses* (`SMART 2015/0062`). URL: `https://digital-strategy.ec.europa.eu/en/library/eu-wide-digital-once-only-principle-citizens-and-businesses-policy-options-and-their-impacts`
  - INEGI — *ENCIG 2025 Comunicado de Prensa* (mayo 2026). URL: `https://www.inegi.org.mx/contenidos/saladeprensa/boletines/2026/encig/ENCIG2025_CP.pdf`
- **Gancho hacia ARCO:** La arquitectura federada sin base central ya está probada a escala país. ARCO toma ese modelo y le suma **aserciones mínimas (sí/no)**, políticas firmadas 2-de-3 y evidencia automática para controles del Anexo A de ISO/IEC 27001:2022.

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
    value: 12.6,
    displayValue: "12.6",
    unit: "trámites/año",
    label: "Querétaro: 1.er lugar nacional en trámites por persona (12.6 al año)",
    sublabel: "Promedio nacional: 9.5 (+32.6%) — INEGI ENCIG 2025",
    source: "INEGI — ENCIG 2025 (Querétaro)",
    sourceDate: "2026",
    sourceUrl: "https://www.inegi.org.mx/programas/encig/2025/",
    arcoHook: "Cada trámite repite las mismas copias. ARCO verifica en origen sin duplicar expedientes.",
  },
  {
    id: "mx-ciberataques",
    beat: "problema-amenaza",
    value: 324,
    displayValue: "324 mil M",
    unit: "intentos/año",
    label: "Intentos de ciberataque en México en 2024",
    sublabel: "~10,274 intentos por segundo · 40,600 millones de intentos en el 1S 2025",
    source: "Fortinet — FortiGuard Labs (México)",
    sourceDate: "2024–2025",
    sourceUrl: "https://www.fortinet.com/resources/cyberglossary/global-threat-landscape-report",
    arcoHook: "Cada copia de un documento en otra dependencia multiplica la superficie de ataque.",
  },
  {
    id: "brecha-costo",
    beat: "problema-costo",
    value: 2.76,
    displayValue: "USD $2.76M",
    label: "Costo promedio de una brecha de datos en Latinoamérica",
    sublabel: "Global: USD $4.88M y 258 días (IBM 2024) · 60% factor humano y 22% abuso de credenciales (DBIR 2025)",
    source: "IBM/Ponemon (2024) & Verizon DBIR (2025)",
    sourceDate: "2024–2025",
    sourceUrl: "https://www.ibm.com/reports/data-breach",
    arcoHook: "Si cae un nodo solicitante, con ARCO no hay copias cruzadas de otras dependencias que robar: solo veredictos booleanos y seudónimos en bitácora (C23).",
  },
  {
    id: "qro-jovenes",
    beat: "piloto-sejuve",
    value: 21.3,
    displayValue: "21.3%",
    unit: "de la población",
    label: "Población de 18 a 29 años en Querétaro (~504 mil jóvenes)",
    sublabel: "De 2,368,467 habitantes (edad mediana: 29 años) · Piloto 90 días: SEJUVE + Registro Civil + CEA",
    source: "INEGI — Censo de Población y Vivienda 2020 (Querétaro)",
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
    label: "Ahorro anual de X-Road en Estonia (~2,700 M consultas/año)",
    sublabel: "100% servicios públicos en línea 24/7 · Hasta €5,000M/año ahorro estimado Once-Only en la UE",
    source: "e-Estonia (2024–2025) & Comisión Europea (SMART 2015/0062)",
    sourceDate: "2017–2025",
    sourceUrl: "https://e-estonia.com/service/interoperability-services/",
    arcoHook: "Arquitectura federada probada a escala país; ARCO añade aserciones mínimas y evidencia ISO 27001.",
  },
];
```

---

## 3. Reglas de Seguridad Narrativa y Estadística para `/pitch` (`BLUEPRINT.md` §5, C6, C34)

Antes de cerrar las copias de texto en `/pitch`, verificar que **NO** aparezca ninguna de estas frases o cifras descartadas:
- ❌ *"CFE"*, *"INE"* como nodo del piloto → ✅ Solo dependencias estatales: **SEJUVE, Registro Civil, CEA, Finanzas** (usar *"identificación oficial"* en lugar de *"INE"*).
- ❌ *"Un nodo central que distribuye las solicitudes"* → ✅ **"Consultas directas nodo a nodo; el directorio solo publica llaves y políticas."**
- ❌ *"Cumple ISO 27001"* → ✅ **"Genera evidencia de operación para controles del Anexo A de ISO/IEC 27001:2022."**
- ❌ *"Bitácora inalterable"* → ✅ **"Cualquier alteración se detecta (cadena firmada + conciliación bilateral + testigo externo)."**
- ❌ *"ARCO garantiza los derechos ARCO"* → ✅ **"Facilita Acceso y Rectificación en una sola fuente, sin perseguir copias."**
- ❌ *"324 mil millones de ataques"* → ✅ Siempre **"intentos de ciberataque"** (la telemetría incluye ~60% reconocimiento).
- ❌ *"X-Road ahorra 2% del PIB"* → ✅ e-Estonia atribuye el `~2% del PIB` a la **firma digital (eID/DigiDoc)**, no a X-Road.
- ❌ Cifras eliminadas por falta de soporte primario o mezcla de cohortes/denominadores: `12.8` / `+36%` (ENCIG 2023 desactualizada), `54.8%` / `31.1%` / `23.7 pp` / `16.2%`, `40.8%` / `39.3%` / `79%`, `50%–68%` Querétaro Digital, `58,100 millones` / `Top 3 LATAM`, `USD $2.55M` sector público, `USD $2.51M–$2.76M` (mezcla 2024–2025), `69%` Administración Pública, `>2,200 millones` consultas X-Road, `$11,910.6M MXN` / `$3,368` (ENCIG 2023 desactualizada).
- ⚠️ *"Post-cuántico"* / *"Núcleo en Rust"*: incluir **solo** si pasan las compuertas de `WORKPLAN.md` y corren en la demo en vivo (C6, C35).
