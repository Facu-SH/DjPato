#!/usr/bin/env node
/* Verifica camelot.js contra la tabla de DJ.Studio (Harmonic Mixing).
   Uso: node tools/verificar-tabla.js
   Columnas: perfecta, −1, +1, Energy Boost, cambio de escala, diagonal, Jaw's, Mood Shifter. */
'use strict';
const path = require('path');
const C = require(path.join(__dirname, '..', 'camelot.js'));

// Transcripción de la imagen, fila por fila.
const TABLA = `
1A  1A 12A 2A 3A 1B 12B 8A 4B
2A  2A 1A 3A 4A 2B 1B 9A 5B
3A  3A 2A 4A 5A 3B 2B 10A 6B
4A  4A 3A 5A 6A 4B 3B 11A 7B
5A  5A 4A 6A 7A 5B 4B 12A 8B
6A  6A 5A 7A 8A 6B 5B 1A 9B
7A  7A 6A 8A 9A 7B 6B 2A 10B
8A  8A 7A 9A 10A 8B 7B 3A 11B
9A  9A 8A 10A 11A 9B 8B 4A 12B
10A 10A 9A 11A 12A 10B 9B 5A 1B
11A 11A 10A 12A 1A 11B 10B 6A 2B
12A 12A 11A 1A 2A 12B 11B 7A 3B
1B  1B 12B 2B 3B 1A 2A 8B 10A
2B  2B 1B 3B 4B 2A 3A 9B 11A
3B  3B 2B 4B 5B 3A 4A 10B 12A
4B  4B 3B 5B 6B 4A 5A 11B 1A
5B  5B 4B 6B 7B 5A 6A 12B 2A
6B  6B 5B 7B 8B 6A 7A 1B 3A
7B  7B 6B 8B 9B 7A 8A 2B 4A
8B  8B 7B 9B 10B 8A 9A 3B 5A
9B  9B 8B 10B 11B 9A 10A 4B 6A
10B 10B 9B 11B 12B 10A 11A 5B 7A
11B 11B 10B 12B 1B 11A 12A 6B 8A
12B 12B 11B 1B 2B 12A 1A 7B 9A
`.trim().split('\n').map((l) => l.trim().split(/\s+/));

let errores = 0;
let celdas = 0;
const falla = (msg) => { errores++; console.error('✗ ' + msg); };

// 1) 24 × 8 celdas contra la imagen
if (TABLA.length !== 24) falla(`la transcripción tiene ${TABLA.length} filas`);
for (const [origen, ...esperado] of TABLA) {
  const got = C.opciones(origen).map((o) => o.destino.clave);
  if (esperado.length !== 8) falla(`${origen}: la fila tiene ${esperado.length} columnas`);
  esperado.forEach((e, i) => {
    celdas++;
    if (got[i] !== e) falla(`${origen} · ${C.MEZCLAS[i].nombre}: esperado ${e}, da ${got[i]}`);
  });
}

// 2) Comprobación del enunciado
const ocho = C.opciones('8A').map((o) => o.destino.clave).join(' ');
if (ocho !== '8A 7A 9A 10A 8B 7B 3A 11B') falla('8A da ' + ocho);

// 3) Nombres musicales coherentes con la rueda (8B = C, 8A = A, cada +1 sube una quinta)
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const pc = (nombre) => {
  let v = PC[nombre[0]];
  if (nombre[1] === '♭') v -= 1;
  if (nombre[1] === '♯') v += 1;
  return (v + 12) % 12;
};
const tonica = (k) => {
  const { numero, letra } = C.parsear(k);
  return (((letra === 'B' ? 0 : 9) + 7 * (numero - 8)) % 12 + 12) % 12;
};
const escala = (k) => {
  const t = tonica(k);
  const pasos = C.parsear(k).letra === 'B' ? [0, 2, 4, 5, 7, 9, 11] : [0, 2, 3, 5, 7, 8, 10];
  return new Set(pasos.map((p) => (t + p) % 12));
};
for (const k of C.TODAS) {
  const n = C.NOMBRES[k];
  if (pc(n) !== tonica(k)) falla(`${k} se llama ${n} pero la rueda dice otra tónica`);
  if ((C.parsear(k).letra === 'A') !== n.endsWith('m')) falla(`${k} (${n}) no coincide en modo`);
}

// 4) "Notas en común" que muestra la web
for (const k of C.TODAS) {
  for (const op of C.opciones(k)) {
    const a = escala(k);
    const b = escala(op.destino.clave);
    const comunes = [...a].filter((x) => b.has(x)).length;
    if (comunes !== op.mezcla.comunes) falla(`${k} → ${op.destino.clave} (${op.mezcla.nombre}): ${comunes} notas en común, la web dice ${op.mezcla.comunes}`);
  }
  // Mood Shifter: misma nota base
  const mood = C.opciones(k).find((o) => o.mezcla.id === 'mood');
  if (tonica(k) !== tonica(mood.destino.clave)) falla(`${k}: Mood Shifter no conserva la nota base`);
}

// 5) La vuelta y el parseo
if (C.vuelta(13) !== 1 || C.vuelta(0) !== 12 || C.vuelta(19) !== 7 || C.vuelta(-2) !== 10) falla('vuelta()');
if (C.parsear('8a').numero !== 8 || C.parsear('13A') || C.parsear('0B') || C.parsear('8C')) falla('parsear()');

if (errores) {
  console.error(`\n${errores} error(es).`);
  process.exit(1);
}
console.log(`OK · ${celdas} celdas (24×8) coinciden con la tabla, nombres y notas en común verificados.`);
