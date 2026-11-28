import type { Grupo } from "./tipos";

/**
 * Legalidad e ISO 27001. Fuente: `documentation/cumplimiento.md` (controles del Anexo A, LPDPPSO Qro y
 * ley nacional de trámites). Ninguna respuesta sustituye una revisión jurídica.
 */
export const FAQ_LEGALIDAD: readonly Grupo[] = [
  {
    titulo: "ISO 27001",
    preguntas: [
      {
        pregunta: "¿ARCO cumple ISO 27001?",
        respuesta:
          "No por sí solo, y ningún software puede: la norma certifica el sistema de gestión de seguridad (SGSI) de una organización, no un producto. Lo que hace ARCO es generar evidencia de operación para controles del Anexo A de ISO/IEC 27001:2022 dentro del SGSI de cada dependencia.",
      },
      {
        pregunta: "¿Qué controles del Anexo A cubre?",
        respuesta:
          "Implementa, entre otros, control de acceso (A.5.15), autenticación con MFA (A.5.17 y A.8.5), registro de eventos firmado (A.8.15), uso de criptografía (A.8.24), privacidad (A.5.34), enmascaramiento con seudónimos (A.8.11), pruebas de seguridad (A.8.29) y solo datos de prueba (A.8.33). Requisitos legales (A.5.31) y sincronización de reloj (A.8.17) están parciales, y la revisión periódica de accesos (A.5.18) está planificada.",
      },
      {
        pregunta: "¿Qué evidencia entrega para una auditoría?",
        respuesta:
          "Un paquete evidencia.zip con las bitácoras de cada nodo y sus llaves públicas, el resultado de la verificación, los puntos de control del testigo, el registro de incidentes, un extracto de la declaración de aplicabilidad y el reporte de la suite de ataques. Cada archivo lleva su SHA-256, y la página de auditoría lo recalcula sin depender del nodo.",
      },
      {
        pregunta: "¿Qué le toca a cada dependencia y no a ARCO?",
        respuesta:
          "El SGSI completo: el plan de respuesta y notificación de incidentes, la revisión periódica de accesos, la sincronización de reloj con el Centro de Datos y el resto de controles que no son del software.",
      },
    ],
  },
  {
    titulo: "Ley estatal de protección de datos",
    preguntas: [
      {
        pregunta: "¿En qué ley se basa?",
        respuesta:
          "En la Ley de Protección de Datos Personales en Posesión de Sujetos Obligados del Estado de Querétaro (LPDPPSO). Falta confirmar con jurídico si ya está armonizada con la Ley General de 2025.",
      },
      {
        pregunta: "¿Se necesita el consentimiento del ciudadano para la transferencia?",
        respuesta:
          "La ley estatal permite la transferencia entre dependencias que ejercen facultades propias, compatibles o análogas sin consentimiento (Art. 64 fr. II, con los Arts. 16 fr. II y 63). Es el fundamento de las políticas de la demo, y el Art. 60 pide formalizarla con un convenio.",
      },
      {
        pregunta: "¿Cómo aplica los principios de la ley?",
        respuesta:
          "Sin política con fundamento legal no hay consulta (licitud); la finalidad va firmada y la revisa quien tiene el dato (finalidad); de regreso solo viaja un sí o un no (proporcionalidad); y cada consulta queda en las dos bitácoras y el ciudadano la puede ver (lealtad).",
      },
      {
        pregunta: "¿Qué pasa con los derechos ARCO del ciudadano?",
        respuesta:
          "El acceso es la sección Mis datos, que hoy usa datos de ejemplo. La rectificación se hace en la dependencia que tiene el dato, y la cancelación y la oposición siguen el proceso de cada dependencia.",
      },
      {
        pregunta: "¿Y si hay una vulneración?",
        respuesta:
          "Los rechazos y alertas quedan en el registro de incidentes que pide el Art. 33, y con el seudónimo se puede saber a quién avisar según el Art. 34. El plan de respuesta le corresponde a cada dependencia.",
      },
    ],
  },
  {
    titulo: "Ley nacional de trámites",
    preguntas: [
      {
        pregunta: "¿Qué dice la Ley Nacional para Eliminar Trámites Burocráticos?",
        respuesta:
          "Desde julio de 2025 pide que los sistemas de gobierno intercambien información de forma segura para no volver a pedir al ciudadano lo que ya tienen (Art. 6 fr. VI) y prohíbe pedir documentos que la autoridad ya tenga (Art. 78). ARCO es una forma de hacerlo sin copiar.",
      },
      {
        pregunta: "¿Hace falta la autorización del ciudadano?",
        respuesta:
          "Sí: el Art. 6 fr. VI pide la autorización previa del titular. En producción va expresa en la solicitud; la pantalla de la demo todavía no la tiene.",
      },
      {
        pregunta: "¿Se conecta con Llave MX o el Expediente Digital Ciudadano?",
        respuesta:
          "Todavía no. El Art. 76 pide que un mecanismo estatal interopere con ambos; esa integración no está diseñada.",
      },
    ],
  },
  {
    titulo: "Antes de producción",
    preguntas: [
      {
        pregunta: "¿Qué falta para un piloto real?",
        respuesta:
          "Llenar el convenio y las reglas de operación en la política y volver a firmarla, confirmar con jurídico el fundamento y el órgano garante vigente, definir el plazo de conservación de las bitácoras, agregar la autorización del titular y el aviso de privacidad, y presentar la evaluación de impacto 30 días antes de arrancar.",
      },
    ],
  },
];
