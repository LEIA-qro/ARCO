import type { Grupo } from "./tipos";

/**
 * Preguntas frecuentes de quien usa ARCO: el ciudadano que hace un trámite y el funcionario de una
 * dependencia. No son preguntas del jurado. Cada respuesta describe solo lo que hace el producto.
 */
export const QA_USUARIO: readonly Grupo[] = [
  {
    titulo: "Para el ciudadano",
    preguntas: [
      {
        pregunta: "¿Qué es ARCO?",
        respuesta:
          "Es una propuesta para que las dependencias del Gobierno del Estado de Querétaro confirmen tus requisitos entre ellas, sin pedirte copias de tus documentos. La dependencia que necesita el dato le pregunta a la que ya lo tiene, y esta contesta solo sí o no.",
      },
      {
        pregunta: "¿Tengo que llevar copias de mi acta o de mi recibo de agua?",
        respuesta:
          "No. En el caso de la demo, SEJUVE confirma tu edad con el Registro Civil y que vives en Querétaro con la CEA. Tus documentos se quedan donde ya estaban y no se copia ninguno.",
      },
      {
        pregunta: "¿Qué datos me piden para el trámite?",
        respuesta:
          "Tu CURP y, si tienes, tu número de cuenta de agua de la CEA. El funcionario los captura con el folio de tu solicitud.",
      },
      {
        pregunta: "Si la respuesta es «no», ¿me rechazan?",
        respuesta:
          "No. Un «no», o una dependencia que no contesta, nunca rechaza tu solicitud: solo la manda a revisión manual, como se hace hoy.",
      },
      {
        pregunta: "¿Ya puedo usar ARCO en mis trámites?",
        respuesta:
          "Todavía no. Es un proyecto de hackathon que se propone como piloto, y la demo usa personas y datos ficticios.",
      },
    ],
  },
  {
    titulo: "Mis datos y quién me consultó",
    preguntas: [
      {
        pregunta: "¿Cómo sé quién consultó mis datos?",
        respuesta:
          "En la sección Mis datos escribes tu CURP y el folio de tu solicitud. Ves qué dependencia preguntó, a quién, cuándo, para qué trámite y qué preguntó. Hoy esa sección es una demostración con datos de ejemplo.",
      },
      {
        pregunta: "¿Qué sabe la dependencia que me consultó?",
        respuesta:
          "Solo el sí o el no a la pregunta que hizo. Por ejemplo, SEJUVE sabe si tienes entre 18 y 29 años, pero no tu fecha de nacimiento.",
      },
      {
        pregunta: "¿Pueden preguntar cualquier cosa sobre mí?",
        respuesta:
          "No. Solo se pueden hacer las preguntas que están autorizadas para un trámite y con un fundamento. Si alguien intenta otra, por ejemplo preguntar a la Secretaría de Finanzas por tus adeudos con el estado, la consulta se bloquea y queda registrada.",
      },
      {
        pregunta: "¿Qué hago si no reconozco una consulta?",
        respuesta:
          "Desde la consulta puedes denunciarla, o ir en persona con el folio de tu solicitud y el número de referencia que aparece ahí. En la demo la denuncia no se envía a ninguna autoridad.",
      },
      {
        pregunta: "¿Y si un dato mío está mal?",
        respuesta:
          "La corrección se pide en la dependencia que tiene el dato, no en este portal. Lleva tu CURP y el documento con el dato correcto.",
      },
    ],
  },
  {
    titulo: "Para el funcionario",
    preguntas: [
      {
        pregunta: "¿Cómo entro?",
        respuesta:
          "Con tu usuario, tu contraseña y un código de seis dígitos de una app de autenticación. Cada cuenta tiene un rol, y solo ves y consultas lo que le corresponde.",
      },
      {
        pregunta: "¿Cómo verifico los requisitos de una solicitud?",
        respuesta:
          "Capturas el folio, la CURP y, si la hay, la cuenta de agua del solicitante. ARCO pregunta a cada dependencia y te muestra solo el sí o el no, con un comprobante del trámite.",
      },
      {
        pregunta: "¿Por qué no puedo usar el mismo folio con otra persona?",
        respuesta:
          "Cada folio queda ligado a un solo ciudadano. Así nadie puede usar un trámite para consultar a varias personas.",
      },
      {
        pregunta: "¿Por qué me bloqueó una consulta?",
        respuesta:
          "Porque no hay fundamento para esa pregunta en tu trámite. La dependencia que tiene el dato la niega y queda registrada en las dos dependencias.",
      },
      {
        pregunta: "¿Hay un límite de consultas?",
        respuesta:
          "Sí, 30 consultas por hora por funcionario. Además, la cuenta se bloquea 5 minutos tras 5 intentos fallidos de entrar.",
      },
    ],
  },
  {
    titulo: "Seguridad",
    preguntas: [
      {
        pregunta: "¿Se guardan copias de mis documentos?",
        respuesta:
          "No se copia ningún documento. Lo que viaja es la pregunta y una respuesta de sí o no firmada por la dependencia que tiene el dato, para que nadie la pueda alterar.",
      },
      {
        pregunta: "Entonces, ¿ARCO no maneja datos personales?",
        respuesta:
          "Sí los maneja, aunque muchos menos. Tu CURP viaja cifrada y solo a la dependencia que ya la tiene, y el sí o el no también es un dato tuyo, por eso se protege.",
      },
      {
        pregunta: "¿Qué queda registrado de cada consulta?",
        respuesta:
          "Quién preguntó, a quién, cuándo y para qué, en un registro que tienen las dos dependencias y que no se puede alterar sin que se note. Ese registro no guarda tu CURP ni la respuesta.",
      },
      {
        pregunta: "¿Para qué es la casilla «No soy un robot»?",
        respuesta:
          "Hace más lento y caro que un programa pruebe datos en masa. La revisa el propio sistema, sin enviar tu información a ninguna empresa externa.",
      },
    ],
  },
];
