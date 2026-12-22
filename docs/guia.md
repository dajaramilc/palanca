# Guía para escribir pantallas de Palanca

App web instalable para iPhone, en español, sin framework ni compilación: módulos ES, CSS y SVG. Todo corre en el teléfono; el servidor solo sirve para la IA.

## Carpetas

| Carpeta | Qué hay |
|---|---|
| `public/datos/` | Ejercicios (`EJ`), familias o «palancas» (`FAMILIAS`), músculos, equipo, programas, retos, poses, alimentos |
| `public/logica/` | Funciones puras, sin DOM, con pruebas en `test/`. Toda cuenta va aquí, nunca en una vista |
| `public/nucleo/` | `nucleo.js` (estado, pantallas, hojas, avisos, eventos), `movimiento.js` (3D), `dibujos.js` (SVG), `mapa.js` (cuerpo), `tiempo.js` |
| `public/vistas/` | Una pantalla por archivo. No se importan entre sí, salvo `ejercicio.js` y `hoy.js`, que exportan utilidades |
| `public/estilo/` | `base.css` (tokens y componentes), `piezas.css` (dibujos), `escena.css` (la barra en 3D) y un archivo por pantalla |

## Cómo es una pantalla

```js
import { S, ui, registrar, cabecera, pintar, guardar, abrir, cerrar, avisar, ir, esc, num, fecha, plural } from '../nucleo/nucleo.js';

registrar({
  vistas: { niveles: { html: (datos) => cabecera('Niveles') + `<section class="placa" data-k="total">…</section>` } },
  acciones: { subir: (x, boton) => { S.niveles[x]++; guardar(); pintar(); } },     // <button data-a="subir" data-x="flexion">
  formularios: { peso: (datos, form) => { … } },                                    // <form data-f="peso">, datos es FormData
  cambios: { lugar: (valor, el) => { … } },                                         // <select data-c="lugar">, evento change
  entradas: { buscar: (texto, el) => { … } },                                       // <input data-e="buscar">, cada tecla
});
```

- `html()` devuelve la pantalla entera a partir del estado. Después de cambiar algo: `guardar(); pintar();`. `pintar()` compara y solo toca lo que cambió, así que **los cambios se animan solos** con CSS y no se pierde el foco ni el desplazamiento.
- `data-k="clave"` en cada placa y fila que pueda moverse, aparecer o desaparecer. `data-fijo` en lo que no se debe tocar por dentro (vídeo, lienzo, animaciones en marcha). `data-cuenta` en una cifra para que suba contando.
- Estado: `S` se guarda en `localStorage`. `ui` es para elecciones de pantalla que no se guardan. Cuentas pesadas ya memorizadas: `fuerza()` y `hoy()`.
- Otros campos de una vista: `pie(datos)` (HTML fijo abajo), `al(datos)` (después de dibujar), `menu: false` (esconde el menú), `lugar` (cámara de la escena), `material(datos)` (color del disco).
- Pantallas fuera del menú (`biblioteca`, `coach`, `ajustes`): `cabecera(titulo, sub, 'hoy')` pone el botón de volver.
- `abrir(titulo, contenido, op)`: hoja que sube desde abajo. `contenido` como función se actualiza con `pintar()`. Abrir otra encima la apila y pone «volver». `op.en: true` reemplaza la actual. `op.clase` para su CSS. **Todo texto que venga del usuario o de la IA pasa por `esc()`.**
- `avisar('Texto', { boton: 'Deshacer', al: () => {} })`. Borrar siempre se puede deshacer, o pide un segundo toque con `data-seguro="Toca otra vez para borrar"` en el botón.
- `api('ruta', cuerpo)` llama al servidor; lanza un `Error` con un mensaje que se puede mostrar tal cual. `entregar(archivo, titulo)` comparte o descarga.
- Acciones que ya existen y se usan desde cualquier pantalla: `ir` (x = pantalla), `ejercicio` (x = id, abre su ficha), `programa` (x = id), `musculo` (x = músculo), `empezar` (entreno de hoy), `escanear`, `cerrar`, `volver`.

## Movimiento

Todo cambio visible tiene transición, y es en 3D. Ya viene hecho:

- Cambiar de pantalla: `ir()`. Las placas (`.placa`) y lo que lleve `data-entra` llegan girando una tras otra.
- Dar la vuelta a una pieza y cambiarle el contenido: `voltear('#id', () => { ui.x = 1; pintar(); }, 'Y', 1)`. Eje `Y` para cambiar de lado o de pestaña, `X` para pasar hojas (meses, pasos). El último número es el sentido, 1 o -1.
- `.toca` en lo que se puede tocar: se inclina hacia el dedo. `contar(el, de, a)` para cifras.
- Solo se animan `transform` y `opacity`. Nada se mueve en bucle por adorno. `quieto()` dice si la persona pidió menos movimiento: entonces, sin giros.
- Nunca pongas `opacity`, `filter` ni `transform` fijos en un contenedor de placas: mata el vidrio.

## Estilo

Vidrio claro sobre una barra de acero con un disco morado. Morado = acción y dato principal. Menta = «hoy, ahora, vas bien». Coral = tercera serie de datos. Rojo = borrar o peligro. **Nada de amarillo ni ámbar.** Colores siempre por variable: `--tinta --tenue --linea --morado --morado-texto --menta --menta-texto --coral --rojo`, rampa `--r0` a `--r4`.

Componentes de `base.css`: `.placa` (también `.densa .morada .tinta`), `.boton` (`.claro .menta .rojo`), `.enlace`, `.redondo` (botón de icono), `.lista > li > .item` (con `.cuerpo-item` y `.dato`), `.nota`, `.campo` con `.texto`, `.opciones` con `.ficha` (radio, casilla o botón con `aria-pressed`), `.interruptor`, `.segmentos` (`style="--n:3;--i:1"`), `.tubo` (`style="--v:.6"`, también `.menta .coral`), `.fila`, `.pila`, `.tenue`, `.chico`, `.num`, `.fuerte`, `.centro`, `.oculto`. De `dibujos.js`: `icono(nombre)`, `monigote(pose, animado)`, `insignia(rango, tam)`, `palanca(pasos, n, avance)`, `anillo(partes, tam, dentro, etiqueta)`, `grafica(puntos, unidad, op)`, `tono(0..1)`, `ancho(0..1)`. De `mapa.js`: `cuerpo(id, op)`, `lados(id)`, `mapa(lado, op)`.

Reglas:
- Una placa nunca va dentro de otra: por dentro se separa con línea fina, espacio o `.nota`. Todo texto va sobre una placa, menos el título de la pantalla.
- Cada pantalla tiene un solo protagonista claro y las placas no son todas iguales: varía el tamaño, la forma y el peso según lo que importa.
- Tipografía Archivo variable: el ancho dice jerarquía (`font-stretch`). Texto normal de 17 px, nada por debajo de 13 px. Campos de 16 px o más (si no, iOS hace zoom).
- Contraste AA siempre (4,5:1; 3:1 en grande). Zonas de toque de 44 px o más, con espacio entre ellas. Sin desborde horizontal desde 320 px.
- Sin gradientes ni brillos nuevos por adorno, sin rayas de color a la izquierda, sin insignias tipo píldora, sin emojis, sin iconos que no digan nada.

## Accesibilidad

`<button>` para acciones y `<a href>` para enlaces. Nombre accesible en todo (los botones de icono, con `aria-label`; el icono ya va con `aria-hidden`). Cada campo con su `<label>` visible. Estado con `aria-pressed`, `aria-current` o `aria-expanded`, nunca solo con color. Un `h1` por pantalla y sin saltarse niveles. Lo que llega solo se anuncia con `role="status"`.

## Textos

Español de Colombia, de tú, frases cortas y verbos simples. Los botones dicen lo que hacen («Guardar peso», no «Aceptar»). Sin raya larga, sin mayúsculas de adorno, sin puntos medios ni flechas en el texto, sin signos de admiración, sin palabras de anuncio y sin coletillas. Decimales con coma: usa `num()`. Los estados vacíos dicen por qué están vacíos y qué hacer; los errores, qué pasó y cómo seguir. Nada de cifras inventadas: si es una estimación, se dice.

## Probar

`node --test test/*.test.js` para la lógica. Para ver una pantalla:

```bash
GPU=1 CHROMIUM=/usr/bin/google-chrome node scripts/banco.mjs pasos.mjs carpeta
```

`scripts/semilla.mjs` tiene los datos de ejemplo. Mira siempre la captura, también con `QUIETO=1`, con la app vacía (`abrir(null)` o un estado sin sesiones) y con `ANCHO=320`.
