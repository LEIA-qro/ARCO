import type { Grupo } from "./tipos";

/**
 * Preguntas técnicas: cómo está hecho ARCO. Fuentes: README, la ficha técnica del pitch
 * (`escenas/ficha/ficha-a.tsx`) y `archivo:doc/qa/preguntas-jurado-borrador.md` (secciones C y D).
 * Solo describe lo que corre hoy en `main`; lo que es diseño va en futuro.
 */
export const FAQ_TECNICAS: readonly Grupo[] = [
  {
    titulo: "Arquitectura",
    preguntas: [
      {
        pregunta: "¿Cómo viaja una consulta?",
        respuesta:
          "El nodo de la dependencia que pregunta revisa que exista una política firmada para esa pregunta, firma la consulta, la cifra para cada dependencia que tiene el dato y la manda por mTLS. Cada una revisa la firma, la vigencia y su copia de la política, contesta un sí o no firmado y lo registra en su bitácora.",
      },
      {
        pregunta: "¿Con qué está hecho?",
        respuesta:
          "Nodos y hub en Python con FastAPI, núcleo criptográfico también en Rust (opcional, con PyO3), y la web en Next.js y React como sitio estático. El despliegue de la demo es una EC2 con Docker y Caddy.",
      },
      {
        pregunta: "¿Necesita internet?",
        respuesta:
          "No. Toda la demo corre en una laptop con `python run_all.py`, sin CDN, sin fuentes remotas y sin servicios externos. Internet solo hace falta para instalar.",
      },
      {
        pregunta: "¿Cómo lee ARCO el sistema de cada dependencia?",
        respuesta:
          "La idea es una vista de solo lectura con las columnas que necesita cada pregunta, nada más. En la demo cada dependencia lee una base SQLite con datos ficticios, no un sistema real.",
      },
    ],
  },
  {
    titulo: "Criptografía",
    preguntas: [
      {
        pregunta: "¿Cómo se firma cada pregunta y cada respuesta?",
        respuesta:
          "Con Ed25519. La respuesta la firma la dependencia que tiene el dato con su llave, y la que pregunta guarda esa firma en el expediente: se puede verificar después sin volver a preguntar.",
      },
      {
        pregunta: "¿Por qué cifrado post-cuántico?",
        respuesta:
          "Quién solicitó qué programa social es sensible por décadas, y lo que se intercepta hoy se podría descifrar mañana. Por eso el sobre combina X25519 con ML-KEM-768. Las firmas solo necesitan ser válidas hoy.",
      },
      {
        pregunta: "¿Cómo se evita que alguien reescriba la bitácora?",
        respuesta:
          "Cada registro se encadena con SHA-256 y se firma, las dos dependencias se concilian entre sí y se mandan puntos de control a un testigo. En la demo el testigo vive en la misma máquina, y lo escrito después del último punto de control sí se podría reescribir.",
      },
      {
        pregunta: "¿Quién puede cambiar una política?",
        respuesta:
          "Nadie solo: hacen falta 2 de 3 firmas. Sin una política firmada, la pregunta no se puede hacer.",
      },
    ],
  },
  {
    titulo: "Seguridad",
    preguntas: [
      {
        pregunta: "¿Cómo entra un funcionario?",
        respuesta:
          "Con contraseña (guardada con Argon2) y un segundo factor TOTP. La cuenta se bloquea tras 5 intentos fallidos, y hay un CAPTCHA ALTCHA que corre en el propio nodo, sin terceros.",
      },
      {
        pregunta: "¿Una cuenta robada puede preguntar por miles de personas?",
        respuesta:
          "Cada folio queda ligado a un solo ciudadano, hay un límite de 30 consultas por hora por funcionario y cada consulta queda firmada con quién la hizo. El límite vive en el nodo que pregunta; la detección de anomalías todavía no está.",
      },
      {
        pregunta: "Un «no» ya dice algo de la persona, ¿no?",
        respuesta:
          "La dependencia contesta el mismo «no» si la persona no existe o si no cumple, así que no sirve para averiguar quién está registrado. Y un «no» nunca rechaza el trámite: lo manda a revisión manual.",
      },
      {
        pregunta: "Si una dependencia se cae, ¿qué pasa?",
        respuesta:
          "Esa respuesta sale como «no respondió» y el funcionario revisa el documento como hoy; las demás sí llegan. El nodo espera hasta 5 segundos por dependencia.",
      },
      {
        pregunta: "¿Y si se roban el servidor de un nodo?",
        respuesta:
          "En la demo las llaves están en archivos locales. En producción irían en un módulo de seguridad de hardware (HSM), con rotación y revocación desde el registro firmado.",
      },
    ],
  },
  {
    titulo: "Pruebas",
    preguntas: [
      {
        pregunta: "¿Cómo se prueba que funciona?",
        respuesta:
          "Con pruebas automáticas en Python, Rust y la web en cada cambio, un verificador que revisa cadenas, firmas, conciliación y puntos de control, y una suite de ataques: propósito no autorizado, replay, alteración de bitácora, nodo fantasma y enumeración de CURPs.",
      },
      {
        pregunta: "Fue un hackathon de 24 horas. ¿Qué es real?",
        respuesta:
          "Real: el cifrado y las firmas, el mTLS entre nodos, el acceso con TOTP, las bitácoras firmadas, la evidencia exportable y el bloqueo de una consulta sin fundamento. Simulado: todos los datos son ficticios y la vista del ciudadano usa datos de ejemplo. No está listo para producción.",
      },
    ],
  },
];
