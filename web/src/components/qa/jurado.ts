import type { Grupo } from "./tipos";

/**
 * Preguntas difíciles que esperamos del jurado, adaptadas para leerse en público.
 * Fuente: `doc/qa/preguntas-jurado-borrador.md` y `doc/pitch.md` §3 (sin notas internas ni rutas del repo).
 */
export const QA_JURADO: readonly Grupo[] = [
  {
    titulo: "Adopción y costo",
    preguntas: [
      {
        pregunta: "¿Quién obliga a una dependencia, como la CEA, a conectarse?",
        respuesta:
          "Nadie, y es a propósito: sin su política firmada no hay pregunta. Lo que la convence es pasar de recibir y guardar copias ajenas a contestar un sí o no con prueba de lo que contestó.",
      },
      {
        pregunta: "¿Cuánto cuesta?",
        respuesta:
          "Es software propio y de código abierto. El costo real son horas del equipo de TI del estado para operar los nodos y una vista de solo lectura por dependencia. El piloto es un solo trámite: SEJUVE con Registro Civil y CEA, en la infraestructura que ya existe. Todavía no tenemos una cifra en pesos y no la vamos a inventar.",
      },
      {
        pregunta: "Son estudiantes. ¿Quién lo mantiene después?",
        respuesta:
          "Por eso es código abierto y sin proveedor del que depender: está hecho para que el área de TI del estado lo adopte. Aún no hay manual de operación; sería parte del piloto.",
      },
      {
        pregunta: "¿Por qué confiaría una dependencia en un «sí» firmado por otra?",
        respuesta:
          "Hoy confía en una copia que cualquiera puede editar. El sí de ARCO lo firma la dependencia que tiene el dato, con su llave, y queda en el expediente: se puede verificar después sin volver a preguntar.",
      },
    ],
  },
  {
    titulo: "Ley",
    preguntas: [
      {
        pregunta: "¿Hace falta el consentimiento del ciudadano?",
        respuesta:
          "La ley estatal de datos permite la transferencia entre dependencias con facultades compatibles. La ley nacional de trámites de 2025 pide además que el titular autorice la consulta: en producción esa autorización va expresa en la solicitud, y el ciudadano ve después cada consulta. Esa casilla todavía no está en la demo.",
      },
      {
        pregunta: "¿Cómo arrancan un piloto de 90 días si Jurídico frena?",
        respuesta:
          "Con un solo programa (SEJUVE, Registro Civil y CEA), un convenio marco, el aviso de privacidad actualizado y la evaluación de impacto antes de empezar. Lo confirmamos con Jurídico antes del piloto.",
      },
      {
        pregunta: "Un «sí, tiene entre 18 y 29 años» sigue siendo un dato personal. ¿No transfieren datos igual?",
        respuesta:
          "Sí es un dato personal, y lo tratamos así: no va en la bitácora y solo lo recibe quien tiene la facultad. La diferencia es que en lugar del acta completa viaja un sí o un no.",
      },
      {
        pregunta: "¿Qué evidencia entregan ante una auditoría?",
        respuesta:
          "La respuesta firmada y la bitácora de ambas dependencias, encadenada y exportable, con el fundamento legal y el funcionario que preguntó. Sin exponer el padrón.",
      },
    ],
  },
  {
    titulo: "Seguridad y operación",
    preguntas: [
      {
        pregunta: "Si una dependencia se cae, ¿qué pasa con el trámite?",
        respuesta:
          "Esa respuesta sale como «no respondió» y el funcionario revisa el documento como hoy. Las demás respuestas sí llegan. Nunca queda peor que el proceso actual.",
      },
      {
        pregunta: "¿Una cuenta robada puede preguntar por miles de personas?",
        respuesta:
          "Cada folio queda amarrado a un solo ciudadano, hay un límite de consultas por hora por funcionario y cada consulta queda firmada con quién la hizo, en las dos dependencias.",
      },
      {
        pregunta: "Un «no» ya dice algo de la persona, ¿no?",
        respuesta:
          "La dependencia contesta el mismo «no» si la persona no existe o si no cumple, así que no sirve para averiguar quién está registrado. Y un «no» nunca rechaza el trámite: lo manda a revisión manual.",
      },
      {
        pregunta: "¿El administrador de TI puede inventar respuestas o borrar la bitácora?",
        respuesta:
          "Puede apagar cosas, como hoy. Para cambiar una política necesita 2 de 3 firmas, y la bitácora deja puntos de control con un testigo externo. En la demo ese testigo vive en la misma máquina.",
      },
    ],
  },
  {
    titulo: "Qué tan real es",
    preguntas: [
      {
        pregunta: "Fue un hackathon de 24 horas. ¿Qué es real?",
        respuesta:
          "Real: el cifrado y las firmas, el canal mTLS entre nodos, el acceso con contraseña y TOTP, las bitácoras firmadas, la evidencia y el bloqueo a una consulta sin fundamento legal. Simulado: todos los datos son ficticios y la vista del ciudadano usa datos de ejemplo. No está listo para producción.",
      },
    ],
  },
];
