# Cómo aportar / Contributing

[Español](#español) | [English](#english)

## Español

### Correr el proyecto

Necesitas Node.js 22.19 o más reciente.

```bash
git clone https://github.com/dajaramilc/palanca.git
cd palanca
npm install
npm run dev
```

La guía paso a paso está en [docs/instalacion.md](docs/instalacion.md).

### Estilo del código

- JavaScript con módulos, sin framework y sin paso de compilación.
- Nombres y comentarios en español. Un comentario explica el porqué, no repite la línea.
- Sangría de 2 espacios (ver `.editorconfig`).
- Las reglas van en funciones puras en `public/logica/`, con pruebas. Las pantallas no calculan.
- Antes de agregar una dependencia, mira si basta con lo que ya trae el navegador.
- Si cambias algo en `public/`, sube el número de `CACHE` en `public/sw.js`.

### Proponer un ejercicio

Abre un issue con la plantilla «Ejercicio» o un pull request que lo agregue en `public/datos/`. Copia la forma de una entrada vecina: id único, nombre en español y en inglés, equipo, músculos, rango de repeticiones o segundos, molestias que carga, técnica y error común. Escribe los textos con tus palabras; no copies de otra app ni de un libro.

### Proponer un apunte del coach

Los apuntes viven en `rag/`. Cada archivo tiene un título `# Tema` y cada apunte empieza con `## Título`.

- Un apunte responde una sola cosa, en un párrafo corto.
- Incluye en el pull request la cita: autores, año, título y enlace o DOI. Ábrela antes de citarla.
- Si una cifra sale de la práctica de entrenadores y no de un estudio, dilo en el texto.
- Después corre `npm run indexar` (necesita tu llave de Gemini para los vectores) y sube también `src/indice.json`.

### Pruebas

```bash
npm test
```

Toda regla nueva lleva su prueba en `test/`.

## English

### Run it

You need Node.js 22.19 or newer.

```bash
git clone https://github.com/dajaramilc/palanca.git
cd palanca
npm install
npm run dev
```

Step-by-step guide: [docs/install.md](docs/install.md).

### Code style

- ES modules, no framework, no build step.
- Names and comments are in Spanish. Issues and pull requests in English are welcome.
- 2-space indentation (see `.editorconfig`).
- Rules live in pure functions under `public/logica/`, with tests. Views do not calculate.
- Before adding a dependency, check whether the browser already does it.
- If you change anything in `public/`, bump `CACHE` in `public/sw.js`.

### Suggest an exercise

Open an issue with the exercise template, or a pull request adding it under `public/datos/`. Copy the shape of a neighbouring entry: unique id, Spanish and English names, equipment, muscles, rep or second range, areas it loads, form cue and common mistake. Write the text yourself; do not copy it from another app or a book.

### Suggest a coach note

Notes live in `rag/`. Each file has a `# Topic` heading and each note starts with `## Title`.

- One note answers one thing, in a short paragraph, in Spanish.
- Put the citation in the pull request: authors, year, title and link or DOI. Open it before citing it.
- If a figure comes from coaching practice and not from a study, say so in the note.
- Then run `npm run indexar` (needs your Gemini key for the vectors) and commit `src/indice.json` too.

### Tests

```bash
npm test
```

Every new rule comes with a test in `test/`.
