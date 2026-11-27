# Brief de logo — ARCO

**Proyecto:** ARCO — Arquitectura de Resguardo y Consulta Oficial. Lema: *Verificar sin copiar.*
Equipo Overfitters (LEIA), Hackathon Querétaro Digital 2026, ante la Secretaría de Finanzas y la de Educación del estado.

**Qué es:** un conector entre dependencias del Gobierno de Querétaro. Cuando una dependencia necesita saber algo de un ciudadano (¿tiene entre 18 y 29 años?, ¿vive en Querétaro?) no pide documentos ni copia bases: le pregunta a la dependencia dueña del dato y recibe solo un "sí" o "no" firmado criptográficamente. El dato nunca sale de su dueño; todo queda en una bitácora a prueba de alteraciones. Sin blockchain.

**El nombre tiene tres lecturas, todas a propósito:**
1. Los Arcos: el acueducto de Querétaro (siglo XVIII, 74 arcos de cantera rosa), símbolo de la ciudad. Un acueducto lleva algo valioso de un lugar a otro sin derramarlo.
2. Los derechos ARCO (Acceso, Rectificación, Cancelación, Oposición) de la ley de protección de datos personales.
3. Sigue la nomenclatura de proyectos LEIA: nombres cortos de cuatro letras en mayúsculas (DAVE, LEIA, AURA).

**Audiencia:** funcionarios de finanzas y de TI de gobierno, auditores ISO 27001. Debe verse serio, confiable y actual; no "startup cripto", no infantil, no un escudo de armas recargado.

**Contrato técnico (obligatorio):**
- Cada logo es un archivo SVG autocontenido, `viewBox="0 0 480 240"`, sin imágenes rasterizadas, sin fuentes externas, sin `<script>`, sin filtros pesados.
- Un solo color: usa `currentColor` para todo el trazo y relleno (se colorea después con la paleta institucional). Puedes usar opacidades de ese mismo color. El fondo queda transparente.
- Dibuja el nombre "ARCO" con trazos/paths geométricos propios siempre que puedas (A, R, C, O son construibles con líneas y arcos). Solo si de verdad no cabe en la idea usa `<text>` con `font-family="system-ui, sans-serif"`.
- Debe funcionar a 32 px de alto (favicon) y a 400 px: nada de detalles finos que se pierdan. Grosor de trazo mínimo 6 en el viewBox.
- Incluye el isotipo también solo, como segundo archivo `NN-nombre-iso.svg` con `viewBox="0 0 240 240"`.

**Entrega por agente:** 5 propuestas realmente distintas entre sí dentro de tu idea base (no cinco retoques de la misma). Archivos `01-slug.svg` … `05-slug.svg` más sus `-iso.svg`, y un `NOTAS.md` con una línea por propuesta: nombre, qué representa y por qué sirve para ARCO. Valida que cada SVG sea XML bien formado (`xmllint --noout` o `python3 -c "import xml.dom.minidom,sys; xml.dom.minidom.parse(sys.argv[1])"`).
No toques nada fuera de tu carpeta. No hagas commits.
