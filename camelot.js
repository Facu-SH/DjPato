/* Lógica de la rueda Camelot. Sin dependencias.
   Funciona en el navegador (window.Camelot) y en Node (module.exports),
   así el script de verificación prueba exactamente el mismo código. */
(function (root) {
  'use strict';

  // Nombres musicales (cifrado americano), tal cual la referencia.
  var NOMBRES = {
    '1A': 'A♭m', '2A': 'E♭m', '3A': 'B♭m', '4A': 'Fm', '5A': 'Cm', '6A': 'Gm',
    '7A': 'Dm', '8A': 'Am', '9A': 'Em', '10A': 'Bm', '11A': 'F♯m', '12A': 'D♭m',
    '1B': 'B', '2B': 'F♯', '3B': 'D♭', '4B': 'A♭', '5B': 'E♭', '6B': 'B♭',
    '7B': 'F', '8B': 'C', '9B': 'G', '10B': 'D', '11B': 'A', '12B': 'E'
  };

  var SOLFEO = { C: 'Do', D: 'Re', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' };

  var GRUPOS = [
    { id: 'segura', titulo: 'Seguras', bajada: 'Funcionan siempre' },
    { id: 'giro', titulo: 'Para dar un giro', bajada: 'Cambian la energía o el clima' },
    { id: 'especial', titulo: 'Efectos especiales', bajada: 'Saltos fuertes: usalos a propósito' }
  ];

  // Cada mezcla: cómo se calcula el destino y por qué funciona.
  // corto = la etiqueta que va en el botón de la tonalidad cuando queda prendido.
  // n = número (1–12), l = letra ('A' menor, 'B' mayor).
  var MEZCLAS = [
    {
      id: 'perfecta', grupo: 'segura', nombre: 'Mezcla perfecta', corto: 'Igual', regla: 'Mismo número, misma letra', comunes: 7,
      destino: function (n, l) { return [n, l]; },
      texto: function () { return 'Misma tonalidad. Comparten las 7 notas: no hay forma de que choque.'; },
      guia: 'El tema que entra está en la misma tonalidad. Es la mezcla más segura que existe.'
    },
    {
      id: 'menos1', grupo: 'segura', nombre: 'Mezcla −1', corto: '−1', regla: 'Un número menos, misma letra', comunes: 6,
      destino: function (n, l) { return [n - 1, l]; },
      texto: function () { return 'Un lugar atrás en la rueda. Cambia una sola nota y la energía baja un toque.'; },
      guia: 'Cambia una sola nota: suena natural y baja apenas la energía.'
    },
    {
      id: 'mas1', grupo: 'segura', nombre: 'Mezcla +1', corto: '+1', regla: 'Un número más, misma letra', comunes: 6,
      destino: function (n, l) { return [n + 1, l]; },
      texto: function () { return 'Un lugar adelante en la rueda. Cambia una sola nota y la energía sube un toque.'; },
      guia: 'Cambia una sola nota: suena natural y sube apenas la energía.'
    },
    {
      id: 'energia', grupo: 'giro', nombre: 'Energy Boost', corto: 'Boost', regla: 'Dos números más, misma letra', comunes: 5,
      destino: function (n, l) { return [n + 2, l]; },
      texto: function () { return 'Dos lugares adelante: todo sube un tono entero. La energía pega un salto; mezclá corto.'; },
      guia: 'Todo sube un tono entero y la pista se levanta. Funciona mejor en una transición corta.'
    },
    {
      id: 'escala', grupo: 'giro', nombre: 'Cambio de escala', corto: 'Escala', regla: 'Mismo número, la otra letra', comunes: 7,
      destino: function (n, l) { return [n, otra(l)]; },
      texto: function (o) {
        return o.letra === 'A'
          ? 'Mismo número, pasás a mayor. Son las mismas 7 notas, pero el clima se pone más alegre.'
          : 'Mismo número, pasás a menor. Son las mismas 7 notas, pero el clima se pone más oscuro.';
      },
      guia: 'Comparten todas las notas, pero cambia el clima: de menor a mayor se alegra; al revés, se oscurece.'
    },
    {
      id: 'diagonal', grupo: 'giro', nombre: 'Mezcla diagonal', corto: 'Diag.', regla: 'De A: un número menos en B. De B: un número más en A', comunes: 6,
      destino: function (n, l) { return l === 'A' ? [n - 1, 'B'] : [n + 1, 'A']; },
      texto: function (o) {
        return o.letra === 'A'
          ? 'Un lugar atrás y a mayor. Cambia una sola nota y el clima se aclara.'
          : 'Un lugar adelante y a menor. Cambia una sola nota y el clima se oscurece.';
      },
      guia: 'Cambiás de modo y de posición a la vez, pero cambia una sola nota. Sirve para cambiar el clima sin que choque.'
    },
    {
      id: 'jaws', grupo: 'especial', nombre: 'Jaw’s Mix', corto: 'Jaw’s', regla: 'Siete números más, misma letra', comunes: 2,
      destino: function (n, l) { return [n + 7, l]; },
      texto: function () { return 'Siete lugares adelante = medio tono más arriba. Salto dramático: hacelo en un corte, no en una mezcla larga.'; },
      guia: 'Todo sube medio tono, como el cambio de tono al final de una canción. Choca si mezclás largo: usalo en un corte o un drop.'
    },
    {
      id: 'mood', grupo: 'especial', nombre: 'Mood Shifter', corto: 'Mood', regla: 'De A: tres números más en B. De B: tres menos en A', comunes: 4,
      destino: function (n, l) { return l === 'A' ? [n + 3, 'B'] : [n - 3, 'A']; },
      texto: function (o, d) {
        return 'De ' + o.solfeo + ' a ' + d.solfeo + ': misma nota base, el ánimo da vuelta de golpe.';
      },
      guia: 'Queda la misma nota base, pero pasa de menor a mayor (o al revés): el ánimo da vuelta de golpe.'
    }
  ];

  function otra(l) { return l === 'A' ? 'B' : 'A'; }

  // Da la vuelta: 12+1 = 1, 1−1 = 12.
  function vuelta(n) { return ((n - 1) % 12 + 12) % 12 + 1; }

  function parsear(clave) {
    var m = /^(1[0-2]|[1-9])([AB])$/.exec(String(clave || '').trim().toUpperCase());
    return m ? { numero: Number(m[1]), letra: m[2] } : null;
  }

  function solfeo(nombre) {
    var raiz = SOLFEO[nombre.charAt(0)];
    var alteracion = nombre.charAt(1) === '♭' || nombre.charAt(1) === '♯' ? nombre.charAt(1) : '';
    var menor = nombre.charAt(nombre.length - 1) === 'm';
    return raiz + alteracion + (menor ? ' menor' : ' mayor');
  }

  function info(clave) {
    var p = parsear(clave);
    if (!p) return null;
    var id = p.numero + p.letra;
    return {
      clave: id,
      numero: p.numero,
      letra: p.letra,
      modo: p.letra === 'A' ? 'menor' : 'mayor',
      nombre: NOMBRES[id],
      solfeo: solfeo(NOMBRES[id])
    };
  }

  function opciones(clave) {
    var o = info(clave);
    if (!o) return [];
    return MEZCLAS.map(function (mz) {
      var r = mz.destino(o.numero, o.letra);
      var d = info(vuelta(r[0]) + r[1]);
      return { mezcla: mz, destino: d, texto: mz.texto(o, d) };
    });
  }

  var TODAS = [];
  ['A', 'B'].forEach(function (l) {
    for (var n = 1; n <= 12; n++) TODAS.push(n + l);
  });

  var API = {
    NOMBRES: NOMBRES, GRUPOS: GRUPOS, MEZCLAS: MEZCLAS, TODAS: TODAS,
    vuelta: vuelta, parsear: parsear, info: info, opciones: opciones
  };

  if (typeof module === 'object' && module.exports) module.exports = API;
  else root.Camelot = API;
})(this);
