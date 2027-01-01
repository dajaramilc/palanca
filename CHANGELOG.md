# Changelog

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y las versiones siguen [SemVer](https://semver.org/lang/es/).

## Sin publicar

### Added

- Cada comida del día muestra cuánta proteína, carbohidratos y grasa le tocan.
- El coach hace cambios en la app cuando se lo pides: modo, plan de la semana, tipo de hoy, días, tiempo, lugar, equipo, molestias, metas, programas y ejercicios, también a mitad de un entreno. Muestra lo que cambió y se puede deshacer.
- El coach conoce los tipos de entreno y ya recibe los ejercicios de cardio y movilidad en modo gym.
- Plan de toda la semana por tipo: fuerza, mixto, circuito, cardio o movilidad. Se elige al empezar, en Hoy o en Ajustes.
- Tipos de entreno en Hoy: fuerza, circuito, cardio y movilidad. Solo valen para ese día y no gastan el turno de fuerza ni las sesiones del programa.
- Series de calentamiento con peso antes del primer ejercicio pesado de empuje, tirón y pierna. No cuentan para las marcas y se pueden saltar.
- En modo gym, Hoy ya no pregunta el lugar. En calistenia, el gimnasio usa barra, paralelas, banco, cajón, rueda y lastre, sin máquinas ni poleas.
- Hasta cuatro códigos para invitados, cada uno con su propia llave de IA (`CODIGO_2` y `GEMINI_API_KEY_2`, hasta `_5`), para compartir la app sin compartir el cupo.
- Traer comidas y peso de MyFitnessPal desde el ZIP o el CSV que exporta, con vista previa y deshacer.
- Modo calistenia o gym: se elige al empezar y se cambia desde Hoy o Ajustes. El de gym arma de 2 a 6 días con máquinas, poleas, barra y mancuernas.
- 40 ejercicios más (356 en total), casi todos de gimnasio, con su maniquí.
- Apariencia «Dark plus»: negro puro con detalles morados.
- Claude como IA opcional, con `ANTHROPIC_API_KEY` y `CLAUDE_MODELO`.
- Imágenes de un maniquí en 3D que se funden entre la posición inicial y la final, en lugar de los monigotes. Se guardan en el teléfono para verse sin internet. Origen y licencia en `docs/maniqui.md`.
- 43 ejercicios más (316 en total): 21 habilidades avanzadas y 22 sin equipo.
- La racha se ve siempre en Hoy, con lo que falta para no perderla.
- Entrar con Google (opcional, con `GOOGLE_CLIENT_ID`; sin secreto de cliente ni script de Google) y copia automática de los datos, con unión de cambios, 5 versiones, restaurar, deshacer y borrar. La sesión se renueva sola.
- Notificaciones Web Push con la app instalada (iOS 16.4+): entreno, racha y comida, cada una con su interruptor, con tres niveles de insistencia, silencio de 22:00 a 7:00, hitos, frases sin repetición (`src/frases.js`), vista previa y envío de prueba. Las programa un Durable Object, sin librerías.

- Cuentas para varias personas: cualquiera entra con Google, sin código, con copia y notificaciones separadas. La IA queda para la cuenta principal o quien tenga el código.
- Eliminar la cuenta desde la app: borra del servidor el correo, las copias, las sesiones y las notificaciones.
- Política de privacidad y términos de uso.
- Modo oscuro, según el teléfono o elegido en Ajustes.
- Aviso con enlace a la guía cuando falta la IA, y sección «Activar la IA con tu propia llave» en las guías de instalación.

### Fixed

- Si niegas el permiso de la cámara, el escaneo y el código de barras dejan volver o pedirlo otra vez.
- Escaneo corporal: la cámara ya no se queda en negro en iPhone y los botones se leen en los temas oscuros.
- La racha mostraba 0 el último día en que todavía se podía salvar: el día en curso ya no cuenta como descanso hasta que termina.

### Changed

- La meta de calorías separa el día a día de los entrenos y reparte mejor las macros: más proteína al mantener, grasa al 30 % (25 % al bajar) y menos carbohidratos de relleno. Quien ya tenía meta la conserva hasta guardarla de nuevo. Fuentes en `docs/nutricion.md`.
- Las series dependen de los días por semana: 2 por ejercicio y 3 como máximo con 5 o 6 días, 3 con 4 días, y 3 o 4 con 2 o 3 días. Con 2 series completas también se sube de peso y de escalón.
- En Android, la app instalada abre a pantalla completa.
- La primera pantalla presenta la app y ofrece entrar con Google o seguir sin cuenta.
- NVIDIA puede responder sola, sin llave de Gemini, y también respalda el escaneo.
- Ajustes › Recordatorio pasa a llamarse Notificaciones. La descarga del calendario sigue como alternativa.

## 2.0.0 - 2026-12-22

### Added

- Plan con rotación semanal según días, objetivo, equipo por lugar, molestias, músculos prioritarios y hasta 3 habilidades meta, con la razón de cada entreno.
- Revisión semanal que sube, baja o descarga volumen y lo explica.
- 18 programas y 6 retos de 21 días.
- Ejercicios y rutinas propias, y monigotes animados en SVG.
- Entreno guiado: un ejercicio por pantalla, lastre o ayuda, RPE opcional, calentamiento, superseries, cronómetro, EMOM, AMRAP y Tabata.
- 9 rangos por ejercicio, músculo, grupo y total.
- Escaneo corporal con MediaPipe en el teléfono y análisis opcional con Gemini.
- Nutrición: comidas por foto, texto, código de barras o etiqueta, RAG sobre 1473 alimentos, metas, menú, compras, recetas e informe semanal.
- Emblemas de rango.
- Respaldo opcional con modelos de NVIDIA para el coach, los ajustes, la comida y el escaneo cuando Gemini no responde.
- Peso con tendencia, medidas, % de grasa por cinta, FFMI, fotos con comparador y mapa de recuperación.
- Calendario, rachas, récords, logros, resumen del año y tarjetas para compartir.
- Importación de Hevy y Strong (CSV), exportación a CSV y copia completa.
- Escena 3D en CSS y transiciones, con respeto por «reducir movimiento».

### Changed

- El catálogo pasa a 273 ejercicios en 13 escaleras de progresión más un catálogo general.
- La base del coach pasa de 51 a 75 apuntes, con citas revisadas.

## 1.0.0 - 2026-12-22

### Added

- Plan de entrenamiento.
- 11 escaleras de progresión.
- Registro de entrenos.
- Mapa muscular.
- Coach con RAG de 51 apuntes.

