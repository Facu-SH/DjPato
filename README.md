# DjPato

Wiki de bolsillo para mezcla armónica con la rueda Camelot (1A–12B). Elegís la tonalidad del tema que está sonando y te muestra a cuáles podés pasar y por qué.

**Web:** https://facu-sh.github.io/DjPato/

- HTML, CSS y JS sin dependencias ni build. Se publica tal cual con GitHub Pages desde `main`.
- La tonalidad elegida queda en la dirección (`#8A`), así que se puede guardar o compartir.
- En el iPhone: Safari → Compartir → *Agregar a inicio* para tenerla como app.

## Archivos

| Archivo | Qué tiene |
| --- | --- |
| `camelot.js` | Las reglas de mezcla, los nombres musicales y los textos. |
| `app.js` | La interfaz. |
| `styles.css` | Estilos (tema oscuro, mobile primero). |
| `tools/verificar-tabla.js` | Compara las 24×8 celdas contra la tabla de DJ.Studio. |

## Verificar las reglas

```sh
node tools/verificar-tabla.js
```

Basado en la tabla *Harmonic Mixing* de DJ.Studio.
