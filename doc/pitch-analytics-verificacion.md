# Verificación de las cifras del pitch (`doc/pitch-analytics.md`)

Revisión del 27 nov, 18:45, contra las fuentes. Para **Perea** (dueño de las cifras) y **Felipe** (las pone en `/pitch` vía `PITCH_STATS`). Los jueces de Finanzas e INEGI pueden conocer los datos: una cifra mal citada le quita credibilidad a todo lo demás.

**Lo más importante:** ya salió la **ENCIG 2025** (INEGI, mayo 2026) y el documento usa la 2023. Con la nueva, el gancho mejora: **Querétaro es el estado con más trámites por persona del país.**

## Veredicto por cifra

| # | Cifra en el documento | Veredicto | Qué usar |
|---|---|---|---|
| 1 | 12.8 trámites/persona en Qro vs 9.4 nacional (+36%), ENCIG 2023 | ✅ Correcta para 2023 (12.77, 2.º lugar tras Zacatecas) · ⚠️ desactualizada | **ENCIG 2025: Querétaro 12.6 por persona, 1.er lugar nacional.** No usar "+36%": no encontré el promedio nacional 2025 |
| 2 | 54.8% interactuó por internet, 31.1% completó en línea, brecha 23.7 pp, "nacional 16.2%" | ❌ No verificada, y la comparación mezcla métricas: el 16.2% nacional es el % de **trámites** hechos por internet, no de **personas** | No usar hasta sacarla del tabulado estatal |
| 3 | 40.8% presencial, 39.3% con problemas, 79% barreras | ❓ No verificada | No usar |
| 4 | Querétaro Digital: 50–68% de trámites digitalizados | ❓ No verificada | No usar |
| 5 | 324 mil millones de intentos de ciberataque en México, 2024 (Fortinet) | ✅ Confirmada · ⚠️ son **intentos/eventos maliciosos**, y ~60% es reconocimiento | Decir siempre **"intentos"**, nunca "ataques". El contador de 10,274/s es aritmética correcta |
| 5b | 40,600 millones en el 1S 2025 | ✅ Confirmada | OK |
| 5c | 58,100 millones en 2025 | ❌ Parece mala traducción en la fuente secundaria | Quitar |
| 5d | "Top 3 más atacado en LATAM" | ❓ No verificada | Quitar |
| 6 | USD 4.88M costo global promedio de una brecha (IBM 2024) | ✅ Confirmada | OK |
| 6b | USD 2.76M promedio LATAM (IBM 2024) | ✅ Confirmada (prensa que cita a IBM) | OK, **es la más segura para Finanzas** |
| 6c | "USD 2.51M–2.76M LATAM" | ❌ Rango que mezcla años | Usar solo 2.76M (2024) |
| 6d | USD 2.55M sector público | ❓ No la pude confirmar | Confirmar en el PDF de IBM 2024 o cambiar a 6b |
| 6e | 258 días para identificar + contener (IBM 2024) | ✅ (194 + 64) | OK, pero no mezclar años: IBM 2025 ya publicó otras cifras |
| 7 | 60% elemento humano, 22% credenciales robadas (Verizon DBIR 2025) | ✅ Coincide con el DBIR 2025 | OK |
| 7b | "69% en Administración Pública, DBIR 2024" | ❓ No verificada | Quitar |
| 8 | 2,368,467 habitantes en Qro (Censo 2020) | ✅ Correcta | OK |
| 8b | ~504 mil jóvenes de 18 a 29 (21.3%) | ❓ Plausible, sin verificar | "Uno de cada cinco queretanos" es seguro; la cifra exacta, confirmarla en el tabulado |
| 9 | X-Road ahorra >1,345 años de trabajo al año (e-Estonia) | ✅ Está en la página de e-Estonia | OK |
| 9b | ">2,200 millones de consultas/año" | ❌ Las fuentes recientes dicen ~2,700 millones+ | Usar "más de 2,700 millones" o quitar |
| 9c | "~2% del PIB ahorrado" | ⚠️ e-Estonia atribuye ese 2% a la **firma digital**, no a X-Road | Atribuirlo bien o quitar |
| 9d | ~€5,000 millones/año de ahorro Once-Only en la UE | ❓ No verificada | Confirmar en el estudio de la Comisión o quitar |
| 10 | Corrupción en trámites: $11,910.6 millones MXN, $3,368 por víctima (ENCIG 2023) | ✅ Correcta para 2023 · ⚠️ desactualizada | **ENCIG 2025: $17,707.4 millones MXN, $3,865 por víctima** |

## Cambios sugeridos a `PITCH_STATS` (Felipe)

- `qro-tramites`: `value: 12.6`, label **"Querétaro: 1.er lugar nacional en trámites por persona (12.6 al año)"**, fuente "INEGI — ENCIG 2025", `sourceDate: "2026"`, URL `https://www.inegi.org.mx/programas/encig/2025/`. Quitar del sublabel el 31.1% / 23.7 pp / 79%.
- `mx-ciberataques`: dejar 324 mil M y el contador; quitar "Top 3 más atacado en LATAM" del sublabel.
- `brecha-costo`: usar **USD 2.76M (promedio LATAM, IBM 2024)** salvo que alguien confirme los 2.55M del sector público en el PDF.
- `estonia-xroad`: sublabel sin ">2,200 M consultas" ni "€5,000M" hasta confirmarlos.

## Fuentes consultadas
- [INEGI — ENCIG 2025, principales resultados (mayo 2026)](https://www.inegi.org.mx/contenidos/programas/encig/2025/doc/encig2025_principales_resultados.pdf)
- [INEGI — ENCIG 2025, comunicado (corrupción en trámites)](https://www.inegi.org.mx/contenidos/saladeprensa/boletines/2026/encig/ENCIG2025_CP.pdf)
- [INEGI — ENCIG 2023, comunicado 198/24](https://www.inegi.org.mx/contenidos/saladeprensa/boletines/2024/EstSegPub/ENCIG_23.pdf)
- [Mexico Business News — 324 mil millones de intentos (Fortinet)](https://mexicobusiness.news/cybersecurity/news/mexico-hit-324-billion-attempted-cyberattacks-fortinet-labs)
- [ITSitio — ~60% de los eventos son reconocimiento](https://www.itsitio.com/mx/seguridad/325-mil-millones-de-razones-para-reforzar-la-ciberseguridad-fortinet-apuesta-por-sus-socios/)
- [El Imparcial — 40,600 millones en el 1S 2025](https://www.elimparcial.com/mexico/2025/08/18/mexico-registra-mas-de-40-mil-millones-de-intentos-de-ciberataques-en-el-primer-semestre-del-ano/)
- [IBM — Cost of a Data Breach 2024 (global USD 4.88M)](https://www.ibm.com/think/insights/whats-new-2024-cost-of-a-data-breach-report)
- [Gestión — IBM 2024, LATAM USD 2.76M](https://gestion.pe/tecnologia/costo-promedio-de-filtraciones-de-datos-aumenta-12-este-ano-en-la-region-segun-ibm-ciberseguridad-tecnologia-g-de-gestion-noticia/)
- [e-Estonia — X-Road (1,345 años)](https://e-estonia.com/service/interoperability-services/)
- [EBRA 2023 — X-Road, 2.7B+ consultas al año](https://ebra.be/wp-content/uploads/2023/07/EBRA2023-Estonian-e-Business-Register-and-sustainability.pdf)
