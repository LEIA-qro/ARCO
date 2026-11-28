/*
 * Placa del estado de Querétaro para el display del acceso (ARCO).
 *
 * Archivo JS plano escrito a mano, servido tal cual desde el mismo origen (no pasa por el empaquetador):
 * así cumple la CSP del hub (`script-src 'self'`, sin `worker-src`): nada de blob:, data: ni eval.
 *
 * Sirve de dos formas, con el MISMO código de dibujo:
 *  - como Worker (`new Worker("/mapa-worker.js")`): recibe los canvas transferidos con
 *    `transferControlToOffscreen` y rasteriza fuera del hilo principal;
 *  - como <script> normal (respaldo en el hilo principal): deja `self.arcoDibujarPlaca`.
 *
 * El contrato de datos (`Encargo`, `Datos`) está tipado en src/components/acceso/mapa/placa-raster.ts.
 */
(function () {
  "use strict";

  var caminos = null;

  function reticula(c, paso, radio) {
    var p = new Path2D();
    var x0 = Math.floor((c.x - radio) / paso) * paso;
    var y0 = Math.floor((c.y - radio) / paso) * paso;
    for (var x = x0; x <= c.x + radio; x += paso) {
      p.moveTo(x, c.y - radio);
      p.lineTo(x, c.y + radio);
    }
    for (var y = y0; y <= c.y + radio; y += paso) {
      p.moveTo(c.x - radio, y);
      p.lineTo(c.x + radio, y);
    }
    return p;
  }

  /** pinta la placa con el encargo `e` (ya proyectado) y los datos fijos del mapa */
  function dibujarPlaca(ctx, e, datos) {
    var clave = e.centroEstado.x + "," + e.centroEstado.y + "," + e.capital.x + "," + e.capital.y;
    if (!caminos || caminos.clave !== clave) {
      caminos = {
        clave: clave,
        contorno: new Path2D(datos.contorno),
        limites: new Path2D(datos.limites),
        // retícula de 10 km hasta mucho más allá del encuadre más abierto: el plano llega a todos los bordes
        gruesa: reticula(e.centroEstado, datos.km * 10, 1800),
        fina: reticula(e.capital, datos.km, 320),
      };
    }
    var c = caminos;
    var L = e.L;
    function en(p, o) {
      // los trazos quedan en px de pantalla (grosor constante), no escalados con el mapa
      var q = new Path2D();
      q.addPath(p, new DOMMatrix([L[0], L[1], L[2], L[3], o.x, o.y]));
      return q;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, Math.round(e.cw * e.dpr), Math.round(e.ch * e.dpr));
    ctx.setTransform(e.dpr, 0, 0, e.dpr, 0, 0);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    // suelo: retícula de 10 km
    ctx.globalAlpha = e.oscuro ? 0.09 : 0.08;
    ctx.strokeStyle = e.color.tinta;
    ctx.lineWidth = 1;
    ctx.stroke(en(c.gruesa, e.suelo));

    // sombra de la placa
    ctx.globalAlpha = e.oscuro ? 0.6 : 0.07;
    ctx.fillStyle = e.color.sombra;
    ctx.fill(en(c.contorno, e.sombra));

    // canto: copias del contorno solo con trazo (un relleno por copia cubriría todo el canvas)
    ctx.globalAlpha = 1;
    ctx.strokeStyle = e.color.canto;
    ctx.lineWidth = 2.5;
    for (var i = 0; i < e.copias.length; i++) ctx.stroke(en(c.contorno, e.copias[i]));

    // cara
    var cara = en(c.contorno, e.cara);
    ctx.fillStyle = e.color.cara;
    ctx.fill(cara);
    ctx.globalAlpha = e.oscuro ? 0.25 : 0.3;
    ctx.strokeStyle = e.color.tinta;
    ctx.lineWidth = 1.25;
    ctx.stroke(cara);

    // retícula fina de 1 km sobre la cara (entra con el zoom)
    if (e.fina > 0.01) {
      ctx.globalAlpha = 0.08 * e.fina;
      ctx.strokeStyle = e.color.tinta;
      ctx.lineWidth = 1;
      ctx.stroke(en(c.fina, e.cara));
    }

    // límites municipales
    ctx.globalAlpha = e.oscuro ? 0.16 : 0.35;
    ctx.strokeStyle = e.oscuro ? e.color.tinta : e.color.suave;
    ctx.lineWidth = 1;
    ctx.stroke(en(c.limites, e.cara));
    ctx.globalAlpha = 1;
  }

  var esWorker = typeof WorkerGlobalScope !== "undefined" && self instanceof WorkerGlobalScope;
  if (!esWorker) {
    // respaldo en el hilo principal
    self.arcoDibujarPlaca = dibujarPlaca;
    return;
  }

  var lienzos = [];
  var datos = null;
  self.onmessage = function (ev) {
    var m = ev.data;
    if (m.tipo === "lienzos") {
      lienzos = m.canvas;
      datos = m.datos;
      self.postMessage({ tipo: "listo" });
      return;
    }
    var e = m.encargo;
    var cv = lienzos[e.buffer];
    if (!cv || !datos) return;
    var w = Math.round(e.cw * e.dpr);
    var h = Math.round(e.ch * e.dpr);
    if (cv.width !== w) cv.width = w;
    if (cv.height !== h) cv.height = h;
    var ctx = cv.getContext("2d");
    if (!ctx) return;
    dibujarPlaca(ctx, e, datos);
    // avisar cuando el cuadro del canvas ya se entregó, para que el cambio de búfer no parpadee
    var avisar = function () {
      self.postMessage({ id: e.id, buffer: e.buffer });
    };
    if (typeof self.requestAnimationFrame === "function") self.requestAnimationFrame(avisar);
    else setTimeout(avisar, 16);
  };
})();
