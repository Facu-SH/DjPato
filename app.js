/* DjPato: interfaz. Depende de camelot.js (window.Camelot). */
(function () {
  'use strict';

  var C = window.Camelot;
  // Un color por número, siguiendo la rueda de la tabla de referencia.
  var TONO = [0, 168, 148, 96, 44, 22, 356, 334, 308, 276, 244, 214, 190];
  var movimientoReducido = window.matchMedia('(prefers-reduced-motion: reduce)');

  var pads = {};
  var enfocarAlCambiar = false;

  var $resultado = document.getElementById('resultado');
  var $aviso = document.getElementById('aviso');
  var $rueda = document.getElementById('rueda');
  var $leyenda = document.getElementById('leyenda');

  function claveActual() {
    var crudo = location.hash.replace(/^#/, '');
    try { crudo = decodeURIComponent(crudo); } catch (e) { /* hash raro: se ignora */ }
    var i = C.info(crudo);
    return i ? i.clave : null;
  }

  function desplazar(el) {
    el.scrollIntoView({ behavior: movimientoReducido.matches ? 'auto' : 'smooth', block: 'start' });
  }

  function ir(clave, desdeOpcion) {
    if (clave === claveActual()) return;
    enfocarAlCambiar = desdeOpcion;
    location.hash = clave; // agrega una entrada al historial: el botón atrás funciona
  }

  /* ---------- Pads (24 botones) ---------- */

  function armarPads() {
    ['A', 'B'].forEach(function (letra) {
      var contenedor = document.getElementById('pads-' + letra);
      for (var n = 1; n <= 12; n++) {
        var i = C.info(n + letra);
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'pad chip tinte-' + letra;
        b.style.setProperty('--h', TONO[n]);
        b.dataset.clave = i.clave;
        b.setAttribute('aria-pressed', 'false');
        b.innerHTML = '<span class="pad__clave">' + i.clave + '</span>' +
          '<span class="pad__nombre" aria-hidden="true">' + i.nombre + '</span>' +
          '<span class="pad__mezcla" aria-hidden="true"></span>';
        b.addEventListener('click', function () { ir(this.dataset.clave, false); });
        contenedor.appendChild(b);
        pads[i.clave] = b;
      }
    });
  }

  // alcanzables: clave → la mezcla que te lleva ahí desde la actual.
  function actualizarPads(actual, alcanzables) {
    C.TODAS.forEach(function (clave) {
      var b = pads[clave];
      var i = C.info(clave);
      var mezcla = alcanzables[clave];
      var prendido = !actual || !!mezcla;
      var conEtiqueta = !!mezcla && clave !== actual; // la actual ya tiene su aro blanco
      b.classList.toggle('is-off', !prendido);
      b.classList.toggle('is-actual', clave === actual);
      b.setAttribute('aria-pressed', String(clave === actual));
      // La etiqueta dice qué mezcla es, con el color de su grupo.
      b.lastChild.textContent = conEtiqueta ? mezcla.corto : '';
      if (conEtiqueta) b.dataset.grupo = mezcla.grupo; else delete b.dataset.grupo;
      var etiqueta = clave + ', ' + i.solfeo + ' (' + i.nombre + ')';
      if (actual && clave !== actual) etiqueta += prendido ? ', ' + mezcla.nombre + ' desde ' + actual : ', no mezcla con ' + actual;
      b.setAttribute('aria-label', etiqueta);
    });
    $leyenda.hidden = !actual;
  }

  /* ---------- Opciones ---------- */

  function medidor(n) {
    var leds = '';
    for (var k = 0; k < 7; k++) leds += '<i' + (k < n ? ' class="on"' : '') + '></i>';
    var texto = n === 7 ? 'Las 7 notas en común' : n + ' de 7 notas en común';
    return '<span class="medidor"><span class="medidor__leds" aria-hidden="true">' + leds +
      '</span><span class="medidor__texto">' + texto + '</span></span>';
  }

  var CHEVRON = '<svg class="opcion__chevron" aria-hidden="true" viewBox="0 0 8 14" width="8" height="14">' +
    '<path d="M1.5 1.5 6.5 7l-5 5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function opcionHTML(o, actual) {
    var d = o.destino;
    var quieta = d.clave === actual; // la mezcla perfecta no te mueve
    var abre = quieta
      ? '<div class="opcion opcion--quieta">'
      : '<button type="button" class="opcion" data-clave="' + d.clave + '">';
    return abre +
      '<span class="opcion__clave chip tinte-' + d.letra + '" style="--h:' + TONO[d.numero] + '">' + d.clave + '</span>' +
      '<span class="opcion__cuerpo">' +
        '<span class="opcion__mezcla">' + o.mezcla.nombre + '</span>' +
        '<span class="opcion__destino">' + d.solfeo + ' <span class="tenue">(' + d.nombre + ')</span></span>' +
        '<span class="opcion__texto">' + o.texto + '</span>' +
        medidor(o.mezcla.comunes) +
      '</span>' +
      (quieta ? '' : CHEVRON) +
      (quieta ? '</div>' : '</button>');
  }

  function armarResultado(actual, opciones) {
    if (!actual) {
      $resultado.innerHTML = '<div class="vacio">' +
        '<p>Tocá la tonalidad del tema que está sonando.</p>' +
        '<p class="tenue">Quedan prendidas las que mezclan bien y acá abajo aparece cada opción, con el porqué.</p>' +
        '</div>';
      return;
    }
    var i = C.info(actual);
    var html = '<div class="actual" id="actual" style="--h:' + TONO[i.numero] + '">' +
      '<h2 id="actual-titulo" tabindex="-1">' +
        '<span class="actual__clave">' + i.clave + '</span>' +
        '<span class="actual__nombre">' + i.solfeo + ' <span class="tenue">(' + i.nombre + ')</span></span>' +
      '</h2>' +
      '<p class="tenue">Tocá una opción para pasar a esa tonalidad.</p>' +
      '</div>';
    C.GRUPOS.forEach(function (g) {
      var items = opciones.filter(function (o) { return o.mezcla.grupo === g.id; });
      html += '<section class="grupo grupo--' + g.id + '" aria-labelledby="g-' + g.id + '">' +
        '<h3 id="g-' + g.id + '">' + g.titulo + '</h3>' +
        '<p class="grupo__bajada">' + g.bajada + '</p>' +
        '<ul class="opciones">' +
        items.map(function (o) { return '<li>' + opcionHTML(o, actual) + '</li>'; }).join('') +
        '</ul></section>';
    });
    $resultado.innerHTML = html;
  }

  /* ---------- Rueda (guía) ---------- */

  function punto(r, grados) {
    var a = grados * Math.PI / 180;
    return [+(r * Math.cos(a)).toFixed(2), +(r * Math.sin(a)).toFixed(2)];
  }

  function sector(r1, r2, a1, a2) {
    var p1 = punto(r2, a1), p2 = punto(r2, a2), p3 = punto(r1, a2), p4 = punto(r1, a1);
    return 'M' + p1 + 'A' + r2 + ' ' + r2 + ' 0 0 1 ' + p2 + 'L' + p3 + 'A' + r1 + ' ' + r1 + ' 0 0 0 ' + p4 + 'Z';
  }

  function armarRueda(actual, alcanzables) {
    var anillos = { A: [58, 102], B: [104, 156] };
    var svg = '';
    ['A', 'B'].forEach(function (letra) {
      for (var n = 1; n <= 12; n++) {
        var clave = n + letra;
        var centro = n * 30 - 90; // el 12 arriba, como un reloj
        var r = anillos[letra];
        var clase = 'rueda__sector tinte-' + letra;
        if (actual && !alcanzables[clave]) clase += ' is-off';
        if (clave === actual) clase += ' is-actual';
        var t = punto((r[0] + r[1]) / 2, centro);
        svg += '<g class="' + clase + '" style="--h:' + TONO[n] + '">' +
          '<path d="' + sector(r[0], r[1], centro - 14.2, centro + 14.2) + '"/>' +
          '<text x="' + t[0] + '" y="' + t[1] + '">' + clave + '</text></g>';
      }
    });
    svg += '<text class="rueda__centro" x="0" y="0">' + (actual || 'Camelot') + '</text>';
    $rueda.innerHTML = svg;
  }

  function armarGuiaMezclas(actual) {
    var base = actual || '8A';
    var i = C.info(base);
    document.getElementById('guia-ejemplo').textContent =
      'Los ejemplos salen de ' + base + ' (' + i.solfeo + ').';
    var porId = {};
    C.opciones(base).forEach(function (o) { porId[o.mezcla.id] = o.destino; });
    var html = '';
    C.GRUPOS.forEach(function (g) {
      html += '<div class="guia__grupo grupo--' + g.id + '"><h4>' + g.titulo + '</h4><dl>';
      C.MEZCLAS.filter(function (m) { return m.grupo === g.id; }).forEach(function (m) {
        var d = porId[m.id];
        html += '<div class="guia__mezcla"><dt>' + m.nombre + '</dt>' +
          '<dd class="guia__regla">' + m.regla + '. Ej.: ' + base + ' a ' + d.clave + '.</dd>' +
          '<dd>' + m.guia + '</dd></div>';
      });
      html += '</dl></div>';
    });
    document.getElementById('guia-mezclas').innerHTML = html;
  }

  /* ---------- Render ---------- */

  function render() {
    var actual = claveActual();
    var limpio = actual ? '#' + actual : '';
    if (location.hash !== limpio) {
      history.replaceState(null, '', location.pathname + location.search + limpio);
    }

    var opciones = actual ? C.opciones(actual) : [];
    var alcanzables = {};
    opciones.forEach(function (o) { alcanzables[o.destino.clave] = o.mezcla; });

    actualizarPads(actual, alcanzables);
    armarResultado(actual, opciones);
    armarRueda(actual, alcanzables);
    armarGuiaMezclas(actual);

    document.title = actual ? actual + ' – DjPato' : 'DjPato – Mezcla armónica';

    if (actual) {
      var i = C.info(actual);
      var destinos = Object.keys(alcanzables).length - 1;
      $aviso.textContent = actual + ', ' + i.solfeo + '. Podés pasar a ' + destinos + ' tonalidades.';
    } else {
      $aviso.textContent = '';
    }

    if (enfocarAlCambiar && actual) {
      var titulo = document.getElementById('actual-titulo');
      titulo.focus({ preventScroll: true });
      desplazar(document.getElementById('actual'));
    }
    enfocarAlCambiar = false;
  }

  /* ---------- Arranque ---------- */

  armarPads();

  $resultado.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-clave]');
    if (b) ir(b.dataset.clave, true);
  });

  document.getElementById('ir-guia').addEventListener('click', function () {
    var t = document.getElementById('guia-titulo');
    t.focus({ preventScroll: true });
    desplazar(document.getElementById('guia'));
  });

  document.getElementById('volver').addEventListener('click', function () {
    var destino = pads[claveActual()] || pads['1A'];
    destino.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: movimientoReducido.matches ? 'auto' : 'smooth' });
  });

  window.addEventListener('hashchange', render);
  render();
})();
