[English](README.md) · Español

# Palanca

App web instalable de calistenia, gimnasio y nutrición, en español, pensada para iPhone.

[![Pruebas](https://github.com/dajaramilc/palanca/actions/workflows/pruebas.yml/badge.svg)](https://github.com/dajaramilc/palanca/actions/workflows/pruebas.yml)
[![Licencia MIT](https://img.shields.io/badge/licencia-MIT-blue.svg)](LICENSE)
![PWA instalable](https://img.shields.io/badge/PWA-instalable-5a4fcf.svg)
![Sin framework ni compilación](https://img.shields.io/badge/framework-ninguno-555.svg)

<img src="docs/img/portada.webp" alt="Portada de Palanca con varias pantallas de la app en teléfonos" width="100%">

<p align="center"><img src="docs/img/demo.webp" alt="Animación de un recorrido por Palanca: el plan del día, el entreno guiado y el progreso" width="300"></p>

[Abrir la app](https://app.palanca.workers.dev) · [Demo](https://dajaramilc.github.io/palanca/), sin cuentas ni IA. La interfaz está solo en español.

## Qué hace

### Plan

- Dos modos, calistenia o gym, y cuatro tipos de entreno: fuerza, circuito, cardio y movilidad. Se elige uno para un día suelto o como plan de toda la semana.
- Rotación semanal según los días que entrenas, tu objetivo, el equipo de cada lugar (casa, parque, gimnasio), tus molestias, los músculos que priorizas y hasta 3 habilidades meta.
- Explica por qué toca cada entreno.
- Revisión semanal que sube, baja o descarga volumen, y dice por qué.
- 18 programas y 6 retos de 21 días.

### Ejercicios

- 356 ejercicios en 13 escaleras de progresión, llamadas palancas (dominada, front lever, planche, pino, muscle-up, bandera y otras), más un catálogo.
- Un maniquí 3D muestra las posturas clave de cada ejercicio.
- Notificaciones opcionales de entreno, racha y comida, con tres niveles de insistencia.
- Puedes crear tus ejercicios y rutinas.

### Entreno guiado

- Un ejercicio por pantalla: series, kilos, lastre o ayuda y RPE opcional.
- Calentamiento, series para llegar al peso de trabajo, superseries y descanso con sonido.
- Cronómetro, EMOM, AMRAP y Tabata.
- Mantiene la pantalla encendida donde el navegador lo permite y funciona sin internet.

### Niveles

9 rangos por material (Arena, Tiza, Madera, Cobre, Hierro, Acero, Titanio, Diamante y Palanca) por ejercicio, músculo, grupo y total, cada uno con su emblema. La escala es propia y aproximada.

### Cuerpo y escaneo

- Peso con tendencia, medidas, % de grasa por cinta (fórmula de la Marina de EE. UU.), FFMI, fotos con comparador y mapa de recuperación.
- Escaneo con guía de cámara: la silueta y 33 puntos del cuerpo se calculan en el teléfono con MediaPipe.
- Si quieres, Gemini estima masa muscular, definición, simetría y forma en V. La cara se tapa antes de enviar. El modo «solo medir en el teléfono» no envía nada.

### Nutrición

- Le tomas una foto al plato: Gemini dice qué hay y cuánto parece haber, y un RAG busca cada alimento en una tabla de 1473. Las calorías y los macros salen de la tabla, no de la IA.
- También por texto, búsqueda, código de barras, etiqueta o solo macros. Todo se corrige con un toque y la app aprende de tus correcciones.
- Metas de energía, proteína, carbohidratos y grasa con el cálculo a la vista, porcentajes por comida y un margen de error en cada cifra.
- Ajuste semanal con tu peso real, planificador de menús, lista de compras, recetas, agua, ayuno e informe de la semana.

Una foto no es una báscula: la app muestra un rango. Las fórmulas están en [docs/nutricion.md](docs/nutricion.md) y las fuentes de la tabla en [docs/alimentos.md](docs/alimentos.md).

### Progreso

- Calendario, rachas que aguantan descansos, récords, volumen por músculo, logros, resumen del año y tarjetas para compartir.
- Importa entrenos de Hevy y Strong (CSV), y comidas y peso de MyFitnessPal (ZIP o CSV). Exporta a CSV y hace una copia completa.

### Coach

Un chat que busca en 75 apuntes de entrenamiento y cita los que usa. Conoce los tipos de entreno, puede proponerte uno y, si se lo pides, actúa como un agente dentro de la app: cambia el modo, el plan de la semana, el tipo de hoy, los días, el tiempo, el lugar, el equipo, las molestias, las metas, los programas o un ejercicio, también a mitad de un entreno. La app revisa cada cambio, muestra lo que hizo y se puede deshacer. No puede borrar tu historial, tus comidas ni tus medidas.

### Cuenta

- Cualquiera puede entrar con Google, si quiere. Los entrenos, medidas y comidas se copian solos y vuelven en un teléfono nuevo. Las fotos se quedan en el teléfono.
- Cada persona tiene su espacio separado. Se puede volver a las últimas 5 versiones y eliminar la cuenta desde la app.
- En la app pública, la IA solo funciona para su dueño o con un código de acceso. Para usar tu propia llave de Gemini, Claude o NVIDIA, sigue [Activar la IA con tu propia llave](docs/instalacion.md#activar-la-ia-con-tu-propia-llave).
- [Política de privacidad](https://app.palanca.workers.dev/privacidad) y [términos de uso](https://app.palanca.workers.dev/terminos).

### Diseño

Temas claro, oscuro y Dark plus (negro puro con detalles morados): sigue al teléfono o se elige en Ajustes. Glassmorfismo con una escena 3D hecha en CSS, sin librerías, y transiciones 3D. Respeta la opción «reducir movimiento» del teléfono.

## Capturas

<table>
<tr>
<td align="center" width="33%"><img src="docs/img/hoy.webp" alt="Pantalla Hoy con el entreno del día y la razón de que toque" width="100%"><br>Hoy</td>
<td align="center" width="33%"><img src="docs/img/entreno.webp" alt="Entreno guiado con un ejercicio, sus series y el descanso" width="100%"><br>Entreno</td>
<td align="center" width="33%"><img src="docs/img/niveles.webp" alt="Rangos por ejercicio y por músculo" width="100%"><br>Niveles</td>
</tr>
<tr>
<td align="center" width="33%"><img src="docs/img/cuerpo.webp" alt="Seguimiento del cuerpo: peso, medidas y recuperación" width="100%"><br>Cuerpo</td>
<td align="center" width="33%"><img src="docs/img/escaneo.webp" alt="Escaneo corporal con la guía de cámara y los puntos del cuerpo" width="100%"><br>Escaneo</td>
<td align="center" width="33%"><img src="docs/img/progreso.webp" alt="Progreso con calendario, rachas y récords" width="100%"><br>Progreso</td>
</tr>
<tr>
<td align="center" width="33%"><img src="docs/img/nutricion.webp" alt="Nutrición del día con calorías, macros y porcentajes" width="100%"><br>Nutrición</td>
<td align="center" width="33%"><img src="docs/img/biblioteca.webp" alt="Biblioteca de ejercicios con las escaleras de progresión" width="100%"><br>Biblioteca</td>
<td align="center" width="33%"><img src="docs/img/coach.webp" alt="Chat del coach con una respuesta que cita apuntes" width="100%"><br>Coach</td>
</tr>
<tr>
<td align="center" width="33%"><img src="docs/img/hoy-oscuro.webp" alt="Pantalla Hoy en modo oscuro" width="100%"><br>Modo oscuro</td>
<td align="center" width="33%"><img src="docs/img/entrada.webp" alt="Primera pantalla, con la opción de entrar con Google o seguir sin cuenta" width="100%"><br>Entrada</td>
<td align="center" width="33%"><img src="docs/img/cuenta.webp" alt="Hoja de la cuenta con la copia, cerrar sesión y eliminar la cuenta" width="100%"><br>Cuenta</td>
</tr>
</table>

## Instalar en local

Necesitas Node.js 22.19 o más reciente y Git.

```bash
git clone https://github.com/dajaramilc/palanca.git
cd palanca
npm install
cp .dev.vars.example .dev.vars   # edita los dos valores
npm run dev                      # http://localhost:8787
```

`GEMINI_API_KEY` es gratis en [AI Studio](https://aistudio.google.com/apikey). `CODIGO` es un código que inventas para que nadie más gaste tu cupo de IA: usa minúsculas, números y guiones. En su lugar puedes usar `NVIDIA_API_KEY`, o las dos. Sin llave funciona todo menos el coach, el ajuste con IA, el análisis del escaneo y las comidas por foto o texto.

La [guía de instalación](docs/instalacion.md) cubre Linux, macOS, Windows, el teléfono y los problemas comunes.

## Publicarla en tu cuenta de Cloudflare

Cabe en el plan gratuito de Workers. Con una cuenta de [Cloudflare](https://dash.cloudflare.com/sign-up):

```bash
npx wrangler login
npm run deploy
npx wrangler secret put GEMINI_API_KEY
npx wrangler secret put CODIGO
```

Al terminar, `deploy` muestra la dirección de tu app.

## Instalarla en el iPhone

1. Abre la dirección de tu app en Safari.
2. Toca el botón de menú de la página y luego Compartir (o el botón Compartir, según tu barra).
3. Elige «Agregar a inicio», deja activado «Abrir como app web» y toca Agregar.

## Cómo funciona

```mermaid
flowchart LR
  subgraph Telefono["Teléfono"]
    App["App web y service worker"]
    Datos[("localStorage e IndexedDB")]
    Pose["MediaPipe: puntos y silueta"]
    App --- Datos
    App --- Pose
  end
  subgraph Cloudflare["Cloudflare Worker"]
    Estaticos["Archivos de public/"]
    API["/api/estado, /api/coach, /api/ajustar, /api/escaneo, /api/comida"]
    Indice[("Índices: apuntes y alimentos")]
    API --- Indice
  end
  Gemini["API de Gemini, Claude o NVIDIA"]
  Cuentas[("Durable Objects: una copia por persona")]
  Google["Entrar con Google"]
  Estaticos --> App
  App -->|"cuenta o código"| API
  API --- Cuentas
  App --> Google
  API --> Gemini
```

Camino de una pregunta al coach:

```mermaid
sequenceDiagram
  participant T as Teléfono
  participant W as Worker
  participant G as Gemini
  T->>W: Pregunta, contexto de entreno y código
  W->>W: Comprueba el código
  W->>G: Pide el vector de la pregunta
  G-->>W: Vector
  W->>W: Busca por palabras (BM25) y por vectores, y une las dos listas
  W->>G: Pregunta, contexto y los 5 apuntes elegidos
  G-->>W: Respuesta con citas
  W-->>T: Respuesta y fuentes citadas
```

Si el vector falla, la búsqueda sigue solo por palabras.

## Estructura

```text
public/   la app: datos/, logica/, nucleo/, vistas/, estilo/, vision/
src/      el Worker: rutas /api y búsqueda híbrida
rag/      apuntes del coach en Markdown
scripts/  utilidades
test/     pruebas con node --test
docs/     guías e imágenes
```

## Privacidad

Tus entrenos, medidas y fotos viven en el teléfono (localStorage e IndexedDB). El Worker no los guarda, salvo que entres con Google (copia en tu cuenta de Cloudflare) o actives las notificaciones: ver la tabla. Si borras los datos del navegador se pierden: haz copias desde la app.

| Acción | Qué sale del teléfono |
|---|---|
| Usar la app sin IA | Nada de tus entrenos. Solo se descargan los archivos de la app. |
| Preguntar al coach | Los últimos mensajes del chat, un resumen de tu perfil y entrenos (nivel, equipo, molestias, últimos entrenos) y tu código. |
| Ajustar un entreno con IA | Tu pedido, el entreno de hoy, los ejercicios disponibles, ese resumen y tu código. |
| Escaneo con IA | Las fotos con la cara tapada y tu código, además de lo necesario para el análisis. |
| Escaneo «solo medir en el teléfono» | Nada. |
| Registrar comida con foto, texto o etiqueta | Las fotos que elijas, lo que escribas y tu código. |
| Leer un código de barras | El número del código, a Open Food Facts. |
| Entrar con Google (opcional) | Vas a Google, que devuelve a tu Worker tu correo y un identificador. La copia (perfil, entrenos, pesos, medidas, comidas, notas y chat; sin fotos ni código) se guarda en tu cuenta de Cloudflare hasta que la borres. Puede entrar cualquier persona con Google y cada una tiene su espacio aparte; tú, como administrador, podrías ver esos datos. |
| Activar las notificaciones | A tu Worker: la suscripción del teléfono, los días y horas elegidos, la zona horaria, la fecha de la última actividad y comida, los días de racha y las fechas de pausa. Se guardan en tu cuenta de Cloudflare. El texto del aviso viaja cifrado por el servicio de Apple, Google, Mozilla o Microsoft. |

Lo que se envía pasa por tu Worker y llega a Google. Si configuras `ANTHROPIC_API_KEY` (opcional), llega primero a Anthropic. Si configuras `NVIDIA_API_KEY` (opcional), el coach, los ajustes, la comida y el escaneo usan NVIDIA cuando Gemini no responde. En el [nivel gratuito de Gemini](https://aistudio.google.com/docs/terms), Google puede usarlo para mejorar sus productos y puede haber revisión humana; pide no enviar información sensible o personal. Los mismos términos exigen ser mayor de 18 años y tratan distinto el Espacio Económico Europeo, Suiza y el Reino Unido: léelos antes de publicar tu copia.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor local en http://localhost:8787 |
| `npm test` | Pruebas |
| `npm run indexar` | Rehace el índice del RAG. Necesita la llave; sin ella guarda el índice sin vectores. |
| `npm run indexar:alimentos` | Rehace los vectores de la tabla de alimentos (con la llave gratuita toma dos días: el límite es de 1000 textos diarios; vuelve a correrlo y sigue donde quedó). |
| `npm run cache` | Actualiza la lista y la versión del modo sin conexión. Córrelo después de cambiar algo en `public/`. |
| `npm run deploy` | Publica en tu cuenta de Cloudflare |

## Pruebas

`npm test` corre las pruebas de `test/` con `node --test`. GitHub Actions las corre en cada push y pull request a `main`.

## Hoja de ruta

- Interfaz en inglés.
- Más apuntes para el coach.

## Cómo aportar

Lee [CONTRIBUTING.md](CONTRIBUTING.md) y el [código de conducta](CODE_OF_CONDUCT.md). Las vulnerabilidades van en privado: [SECURITY.md](SECURITY.md). Los cambios están en [CHANGELOG.md](CHANGELOG.md).

## Créditos y licencias

El código usa licencia [MIT](LICENSE). La tipografía Archivo, MediaPipe, su modelo de pose y los datos de alimentos tienen sus propias licencias: [THIRD_PARTY.md](THIRD_PARTY.md).

## Aviso

Palanca no da consejo médico ni nutricional. Si algo duele o tienes una condición de salud, consulta a un profesional. Los rangos y las estimaciones del cuerpo son aproximados. El proyecto no tiene relación con ninguna otra app ni marca.
