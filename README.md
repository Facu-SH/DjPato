# DjPato

Wiki de bolsillo para mezcla armónica con la rueda Camelot (1A–12B). Elegís la tonalidad del tema que está sonando y te muestra a cuáles podés pasar y por qué.

**Web:** https://facu-sh.github.io/DjPato/

- HTML, CSS y JS sin dependencias ni build. Se publica tal cual con GitHub Pages desde `main`.
- La tonalidad elegida queda en la dirección (`#8A`), así que se puede guardar o compartir.
- En el iPhone: Safari → Compartir → *Agregar a inicio* para tenerla como app.
- Anda sin conexión: después de abrirla una vez con señal, abre igual aunque no haya.

## Archivos

| Archivo | Qué tiene |
| --- | --- |
| `camelot.js` | Las reglas de mezcla, los nombres musicales y los textos. |
| `app.js` | La interfaz. |
| `sw.js` | Guarda la web en el teléfono para que abra sin conexión. |
| `styles.css` | Estilos (tema oscuro, mobile primero). |
| `tools/verificar-tabla.js` | Compara las 24×8 celdas contra la tabla de DJ.Studio. |

## Publicar cambios

Todo lo que entra a `main` se publica. Como la web abre desde la copia guardada en el teléfono, un cambio se ve **la segunda vez** que se abre con señal: la primera baja la versión nueva por atrás y la siguiente ya la muestra.

Si agregás un archivo que la página necesita para andar, sumalo a la lista `ARCHIVOS` de `sw.js`.

## Verificar las reglas

```sh
node tools/verificar-tabla.js
```

Basado en la tabla *Harmonic Mixing* de DJ.Studio.
