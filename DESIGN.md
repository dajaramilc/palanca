# Diseño de Palanca

Dial: ENERGY 3 / RHYTHM 2 / MOTION 3. Modo: operar. Se usa con una mano, sudando y a un brazo de distancia.

## Idea

Una barra cargada con un disco vive detrás de cada pantalla. Cambia de lugar, de tamaño y de material según dónde estés: en Nutrición es un plato, en Niveles toma el material de tu rango, al terminar un entreno queda en el centro. Delante, las placas de vidrio dejan ver ese disco.

## Decisiones y su razón

| Decisión | Razón |
|---|---|
| Vidrio en las placas | Lo pidió el dueño de la app. El objeto de detrás le da sentido: sin él, el vidrio no refractaría nada. |
| Morado como color principal | Gusto del dueño. Se usa plano y en un material (el disco), no como degradado de fondo. |
| Nada de amarillo ni ámbar | Regla del dueño. Los avisos se distinguen por texto e icono. |
| Menta como único acento | Marca lo que está activo, hecho o por hacer ahora. |
| Archivo, una sola familia variable | Su ancho variable sirve de medidor: el nombre del rango se ensancha cuando subes. |
| La palanca como barra de avance | Es el nombre de la app: cuelga al empezar y llega a la horizontal al dominar. |
| Giros en 3D | Una placa se da vuelta cuando cambia lo que dice. El eje indica la relación: X, el siguiente momento; Y, el siguiente elemento. |

## Color

`--concreto #e8e8f1` fondo, `--magnesia #fbfbfe` placas, `--tinta #1b1636` texto, `--tenue #464060` texto secundario, `--morado #6b2fd9` acción, `--morado-texto #5420b8` enlaces, `--menta #17c3a0` acento, `--menta-texto #08664f`, `--coral #f2647a` tercer dato en gráficas, `--rojo #a8243a` borrar. Rampa de mapas: `--r0` a `--r4`.

En Nutrición: proteína morado, carbohidratos menta, grasa coral.

### Modo oscuro

`tema.js` pone `data-tema` antes de pintar: sigue al teléfono o lo elegido en Ajustes › Apariencia. `:root[data-tema='oscuro']` en `base.css` cambia las variables; `oscuro.css` cubre la escena y los degradados. En estilos nuevos usa `rgb(var(--capa) / a)` para superficies, `--raya` para bordes, `--sombra` para sombras y `--brillo` para el canto; `--noche` es el texto oscuro sobre menta, igual en los dos modos.

## Placas

- Clara: contenido. Morada: lo que pasa ahora. Tinta: resumen. Menta: solo para lo hecho.
- Una sola capa: dentro de una placa se separa con espacio y líneas, no con más cajas.
- En equipos lentos (`[data-ligero]`) desaparece el desenfoque y las placas quedan casi opacas.

## Emblemas de rango

Escudos facetados dibujados por código (`public/nucleo/emblemas.js`). El material da el color; las púas, la corona y las alas se suman al subir, y de una a tres gemas marcan la división. El mismo dibujo sale en pantalla y en las imágenes para compartir.

## Movimiento

- `LLEGA` para entrar, `SALE` para salir (`nucleo/movimiento.js`). Solo transform y opacidad.
- Responde a un toque o marca un logro. Sin animaciones eternas; el monigote de la ficha se puede pausar.
- Con «reducir movimiento», o con el ajuste «suave» de la app, los giros pasan a cambios directos.

## Escritura

Español de Colombia, de tú, frases cortas. El botón dice lo que hace. Los errores dicen qué pasó y qué hacer. Sin mayúsculas decorativas, sin raya larga y sin regaños: pasarse de calorías se informa, no se castiga.

## Accesibilidad

Contraste AA, toques de 44 px o más, foco visible, etiquetas visibles en los campos, color siempre acompañado de texto o icono, Escape cierra las hojas.
