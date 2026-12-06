/* DjPato: interfaz. Depende de camelot.js (window.Camelot). */
(function () {
  'use strict';

  var C = window.Camelot;
  // Un color por número, siguiendo la rueda de la tabla de referencia.
  var TONO = [0, 168, 148, 96, 44, 22, 356, 334, 308, 276, 244, 214, 190];
  var movimientoReducido = window.matchMedia('(prefers-reduced-motion: reduce)');

  var MAX_CAMINO = 12;  // cuántos pasos se guardan
  var PASOS_A_LA_VISTA = 3; // cuántos anteriores entran en la barra

  var pads = {};
  var enfocarAlCambiar = false;
  var desplazarAlCambiar = true;
  var ultimaFirma = null;

  var $resultado = document.getElementById('resultado');
  var $aviso = document.getElementById('aviso');
  var $rueda = document.getElementById('rueda');
  var $centro = document.getElementById('rueda-centro');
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

  // El camino (8A › 9A › 11A) viaja en cada entrada del historial:
  // así el botón atrás y el camino nunca se desacomodan.
  function caminoActual(actual) {
    if (!actual) return [];
    var c = history.state && history.state.camino;
    var valido = Array.isArray(c) && c.length && c[c.length - 1] === actual &&
      c.every(function (k) { return !!C.info(k); });
    return valido ? c : [actual];
  }

  function ir(clave, desdeOpcion) {
    var actual = claveActual();
    if (clave === actual) return;
    // Si la nueva mezcla con la actual, sigue el camino; si no, arranca uno nuevo.
    var sigue = !!actual && C.opciones(actual).some(function (o) { return o.destino.clave === clave; });
    var camino = sigue ? caminoActual(actual).concat(clave).slice(-MAX_CAMINO) : [clave];
    enfocarAlCambiar = desdeOpcion;
    desplazarAlCambiar = true;
    // Agrega una entrada al historial: el botón atrás funciona.
    history.pushState({ camino: camino }, '', '#' + clave);
    render();
  }

  function subir() {
    var destino = pads[claveActual()] || pads['1A'];
    destino.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: movimientoReducido.matches ? 'auto' : 'smooth' });
  }

  /* ---------- Rueda (24 botones) ---------- */

  var SVG = 'http://www.w3.org/2000/svg';
  // Radios dentro del dibujo (va de −180 a 180): adentro las menores (A), afuera las mayores (B).
  var ANILLOS = { A: [64, 124], B: [126, 180] };
  // A qué distancia del centro va el texto: un poco hacia afuera, donde el sector es más ancho.
  var RADIO_TEXTO = { A: 98, B: 153 };
  var sectores = {};

  function punto(r, grados) {
    var a = grados * Math.PI / 180;
    return [+(r * Math.cos(a)).toFixed(2), +(r * Math.sin(a)).toFixed(2)];
  }

  function sector(r1, r2, a1, a2) {
    var p1 = punto(r2, a1), p2 = punto(r2, a2), p3 = punto(r1, a2), p4 = punto(r1, a1);
    return 'M' + p1 + 'A' + r2 + ' ' + r2 + ' 0 0 1 ' + p2 + 'L' + p3 + 'A' + r1 + ' ' + r1 + ' 0 0 0 ' + p4 + 'Z';
  }

  // Cada tonalidad tiene dos partes: el sector dibujado (se toca en cualquier lado)
  // y un botón de verdad en el medio, para el teclado y el lector de pantalla.
  function armarRueda() {
    ['A', 'B'].forEach(function (letra) {
      var contenedor = document.getElementById('pads-' + letra);
      var r = ANILLOS[letra];
      for (var n = 1; n <= 12; n++) {
        var i = C.info(n + letra);
        var centro = n * 30 - 90; // el 12 arriba, como un reloj

        var g = document.createElementNS(SVG, 'g');
        g.setAttribute('class', 'rueda__sector tinte-' + letra);
        g.setAttribute('data-clave', i.clave);
        g.style.setProperty('--h', TONO[n]);
        var forma = document.createElementNS(SVG, 'path');
        forma.setAttribute('d', sector(r[0], r[1], centro - 15, centro + 15));
        g.appendChild(forma);
        $rueda.appendChild(g);
        sectores[i.clave] = g;

        var medio = punto(RADIO_TEXTO[letra], centro);
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'pad pad--' + letra;
        b.style.setProperty('--h', TONO[n]);
        b.style.left = (50 + medio[0] / 3.6).toFixed(2) + '%';
        b.style.top = (50 + medio[1] / 3.6).toFixed(2) + '%';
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

    $rueda.addEventListener('click', function (e) {
      var g = e.target.closest('g[data-clave]');
      if (g) ir(g.getAttribute('data-clave'), false);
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
      sectores[clave].classList.toggle('is-off', !prendido);
      sectores[clave].classList.toggle('is-actual', clave === actual);
      b.setAttribute('aria-pressed', String(clave === actual));
      // La etiqueta dice qué mezcla es, con el color de su grupo.
      b.lastChild.textContent = conEtiqueta ? mezcla.corto : '';
      if (conEtiqueta) b.dataset.grupo = mezcla.grupo; else delete b.dataset.grupo;
      var etiqueta = clave + ', ' + i.solfeo + ' (' + i.nombre + ')';
      if (actual && clave !== actual) etiqueta += prendido ? ', ' + mezcla.nombre + ' desde ' + actual : ', no mezcla con ' + actual;
      b.setAttribute('aria-label', etiqueta);
    });
    $leyenda.hidden = !actual;

    // El sector actual va último para que su borde blanco quede arriba de los vecinos.
    if (actual) $rueda.appendChild(sectores[actual]);

    // El centro de la rueda muestra dónde estás.
    if (actual) {
      var a = C.info(actual);
      $centro.style.setProperty('--h', TONO[a.numero]);
      $centro.innerHTML = '<span class="rueda__clave">' + a.clave + '</span>' +
        '<span class="rueda__nombre">' + a.solfeo + '</span>' +
        '<span class="rueda__cifrado">' + a.nombre + '</span>';
    } else {
      $centro.innerHTML = '<span class="rueda__pista">Tocá tu tonalidad</span>';
    }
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
        // En la mezcla perfecta el nombre ya está en la barra de arriba: no se repite.
        (quieta ? '' : '<span class="opcion__destino">' + d.solfeo + ' <span class="tenue">(' + d.nombre + ')</span></span>') +
        '<span class="opcion__texto">' + o.texto + '</span>' +
        medidor(o.mezcla.comunes) +
      '</span>' +
      (quieta ? '' : CHEVRON) +
      (quieta ? '</div>' : '</button>');
  }

  var FLECHA_ARRIBA = '<svg aria-hidden="true" viewBox="0 0 16 16" width="18" height="18">' +
    '<path d="M8 13.5v-11M3 7l5-4.5L13 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // Los pasos anteriores del camino. Tocar uno es volver atrás hasta ahí.
  function caminoHTML(camino) {
    var previos = camino.slice(0, -1).slice(-PASOS_A_LA_VISTA);
    if (!previos.length) return '';
    return '<ol class="camino" aria-label="De dónde venís">' +
      previos.map(function (clave, k) {
        var p = C.info(clave);
        return '<li><button type="button" class="camino__paso chip tinte-' + p.letra + '" style="--h:' + TONO[p.numero] + '"' +
          ' data-atras="' + (previos.length - k) + '" aria-label="Volver a ' + p.clave + ', ' + p.solfeo + '">' + p.clave + '</button></li>';
      }).join('') + '</ol>';
  }

  function armarResultado(actual, opciones, camino) {
    if (!actual) {
      $resultado.innerHTML = '<div class="vacio">' +
        '<p>Tocá la tonalidad del tema que está sonando.</p>' +
        '<p class="tenue">Quedan prendidas las que mezclan bien y acá abajo aparece cada opción, con el porqué.</p>' +
        '</div>';
      return;
    }
    var i = C.info(actual);
    var pasos = caminoHTML(camino);
    // La barra queda fija arriba al bajar: siempre se ve en qué tonalidad estás.
    var html = '<div class="actual' + (pasos ? ' actual--con-camino' : '') + '" id="actual" style="--h:' + TONO[i.numero] + '">' +
      pasos +
      '<h2 id="actual-titulo" tabindex="-1">' +
        '<span class="actual__clave">' + i.clave + '</span>' +
        '<span class="actual__nombre">' + i.solfeo + ' <span class="tenue">(' + i.nombre + ')</span></span>' +
      '</h2>' +
      '<button type="button" class="actual__subir" id="subir" aria-label="Subir a la rueda">' + FLECHA_ARRIBA + '</button>' +
      '</div>' +
      '<p class="resultado__ayuda tenue">Tocá una opción para pasar a esa tonalidad.</p>';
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

  /* ---------- Guía ---------- */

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
      history.replaceState(history.state, '', location.pathname + location.search + limpio);
    }

    // Al volver atrás llegan dos avisos (popstate y hashchange): se dibuja una sola vez.
    var camino = caminoActual(actual);
    var firma = camino.join('>');
    if (firma === ultimaFirma) return;
    ultimaFirma = firma;

    var opciones = actual ? C.opciones(actual) : [];
    var alcanzables = {};
    opciones.forEach(function (o) { alcanzables[o.destino.clave] = o.mezcla; });

    actualizarPads(actual, alcanzables);
    armarResultado(actual, opciones, camino);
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
      if (desplazarAlCambiar) desplazar($resultado);
    }
    enfocarAlCambiar = false;
    desplazarAlCambiar = true;
  }

  /* ---------- Arranque ---------- */

  armarRueda();

  $resultado.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.clave) ir(b.dataset.clave, true);
    else if (b.dataset.atras) {
      // Volver por el camino es lo mismo que tocar atrás esa cantidad de veces.
      enfocarAlCambiar = true;
      desplazarAlCambiar = false;
      history.go(-Number(b.dataset.atras));
    } else if (b.id === 'subir') subir();
  });

  document.getElementById('ir-guia').addEventListener('click', function () {
    var t = document.getElementById('guia-titulo');
    t.focus({ preventScroll: true });
    desplazar(document.getElementById('guia'));
  });

  document.getElementById('volver').addEventListener('click', subir);

  // La flecha para subir aparece recién cuando la rueda quedó fuera de vista.
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entradas) {
      document.body.classList.toggle('pads-lejos', !entradas[entradas.length - 1].isIntersecting);
    }).observe(document.querySelector('.deck'));
  } else {
    document.body.classList.add('pads-lejos');
  }

  window.addEventListener('popstate', render);
  window.addEventListener('hashchange', render);
  render();

  // Sin conexión: sw.js guarda la web en el teléfono para que abra aunque no haya señal.
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js')
        .then(function () { return navigator.serviceWorker.ready; })
        .then(function (registro) { registro.active.postMessage('actualizar'); })
        .catch(function () { /* sin service worker anda igual, pero necesita conexión */ });
    });
  }
})();
