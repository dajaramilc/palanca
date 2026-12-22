// Programas y retos. Cada item de sesión: [ejercicio, series, min, max, descanso en segundos].
// '@familia' es el escalón en el que va la persona; ahí min y max van en null.
export const PROGRAMAS = [
  {
    id: 'desde-cero', nombre: 'Desde cero en casa', nivel: 'Principiante', meta: 'salud', equipo: [], semanas: 8, dias: 3, minutos: 30,
    para: 'Para quien nunca ha entrenado o no sabe por dónde empezar.',
    como: 'Cuando llegues al máximo de repeticiones en todas las series, pasas al escalón siguiente.',
    sesiones: [
      { nombre: 'Cuerpo completo A', items: [['circulos-hombro', 1, 10, 15, 20], ['@flexion', 3, null, null, 90], ['@pierna', 3, null, null, 90], ['@posterior', 3, null, null, 75], ['@core', 3, null, null, 75], ['perro-pajaro', 2, 8, 10, 45]] },
      { nombre: 'Cuerpo completo B', items: [['gato-camello', 1, 8, 10, 20], ['@pierna', 3, null, null, 90], ['@flexion', 3, null, null, 90], ['remo-toalla', 3, 10, 15, 75], ['plancha', 3, 20, 45, 60], ['superman', 2, 10, 15, 45]] },
      { nombre: 'Cuerpo completo C', items: [['tijeras', 2, 20, 30, 30], ['@flexion', 3, null, null, 90], ['@posterior', 3, null, null, 75], ['@pierna', 3, null, null, 90], ['@core', 3, null, null, 75], ['plancha-lateral', 2, 15, 30, 45]] },
    ],
  },
  {
    id: 'primeras-barras', nombre: 'Primeras barras', nivel: 'Principiante', meta: 'fuerza', equipo: ['barra', 'paralelas'], semanas: 8, dias: 3, minutos: 35,
    para: 'Para quien ya hace algunas flexiones y quiere empezar en las barras.',
    como: 'Cada escalera sube cuando completas el máximo con buena técnica en todas las series.',
    sesiones: [
      { nombre: 'Tirón y empuje', items: [['dom-escapular', 2, 6, 10, 45], ['@dominada', 4, null, null, 120], ['@flexion', 3, null, null, 90], ['@remo', 3, null, null, 90], ['@core', 3, null, null, 75]] },
      { nombre: 'Piernas y soporte', items: [['circulos-muneca', 1, 20, 40, 15], ['@fondo', 4, null, null, 120], ['@pierna', 3, null, null, 90], ['@posterior', 3, null, null, 90], ['@core', 3, null, null, 75]] },
      { nombre: 'Todo junto', items: [['@dominada', 3, null, null, 120], ['@fondo', 3, null, null, 120], ['@remo', 3, null, null, 90], ['@flexion', 3, null, null, 90], ['colgado', 2, 20, 40, 60]] },
    ],
  },
  {
    id: 'primera-dominada', nombre: 'Primera dominada', nivel: 'Principiante', meta: 'fuerza', equipo: ['barra', 'bandas'], semanas: 8, dias: 3, minutos: 30,
    para: 'Para quien todavía no sube ni una vez a la barra.',
    como: 'Pasa de colgarte a las negativas y de ahí a la dominada. Sube de escalón cuando completes el máximo.',
    sesiones: [
      { nombre: 'Fuerza de tirón', items: [['dom-escapular', 3, 6, 10, 60], ['dom-negativa', 4, 3, 6, 150], ['@remo', 4, null, null, 90], ['curl-banda', 3, 12, 20, 60]] },
      { nombre: 'Con ayuda', items: [['colgado', 3, 20, 45, 60], ['dom-banda', 4, 6, 10, 120], ['jalon-banda', 3, 10, 20, 75], ['@core', 3, null, null, 75], ['@flexion', 2, null, null, 75]] },
      { nombre: 'Volumen', items: [['@dominada', 4, null, null, 120], ['@remo', 4, null, null, 90], ['remo-banda', 3, 12, 20, 60], ['bicho-muerto', 3, 8, 12, 60]] },
    ],
  },
  {
    id: 'musculo-peso', nombre: 'Músculo con tu peso', nivel: 'Intermedio', meta: 'musculo', equipo: ['barra', 'paralelas', 'banco'], semanas: 10, dias: 4, minutos: 45,
    para: 'Para quien ya hace dominadas y fondos y quiere ganar tamaño.',
    como: 'Acércate al fallo dejando una o dos repeticiones. Sube de variante al llegar al máximo.',
    sesiones: [
      { nombre: 'Tirón', items: [['dom-escapular', 2, 8, 10, 45], ['@dominada', 4, null, null, 150], ['@remo', 4, null, null, 90], ['dom-supina', 3, 6, 10, 120], ['curl-toalla', 3, 8, 12, 90], ['@core', 4, null, null, 60]] },
      { nombre: 'Empuje', items: [['@fondo', 4, null, null, 150], ['@flexion', 4, null, null, 90], ['pica', 3, 8, 12, 120], ['extension-triceps-peso-corporal', 3, 8, 12, 90], ['@core', 4, null, null, 60]] },
      { nombre: 'Piernas', items: [['@pierna', 4, null, null, 120], ['@posterior', 4, null, null, 120], ['zancada-caminando', 3, 12, 20, 90], ['talones-suelo', 4, 12, 20, 60], ['elevacion-piernas', 3, 10, 15, 60]] },
      { nombre: 'Torso', items: [['@dominada', 4, null, null, 120], ['@fondo', 4, null, null, 120], ['remo-arquero', 3, 5, 10, 120], ['flex-declinada', 3, 10, 15, 90], ['@core', 3, null, null, 90]] },
    ],
  },
  {
    id: 'fuerza-lastre', nombre: 'Fuerza con lastre', nivel: 'Avanzado', meta: 'fuerza', equipo: ['barra', 'paralelas', 'banco'], semanas: 8, dias: 4, minutos: 55,
    para: 'Para quien hace al menos 10 dominadas y 15 fondos y quiere cargar peso.',
    como: 'Cuando completes el máximo en todas las series, añade entre 1 y 2,5 kg.',
    sesiones: [
      { nombre: 'Dominada pesada', items: [['dom-escapular', 2, 8, 10, 45], ['dom-lastre', 5, 3, 6, 210], ['dom-ancha', 3, 5, 8, 150], ['@remo', 4, null, null, 120], ['curl-toalla', 3, 8, 12, 90]] },
      { nombre: 'Fondo pesado', items: [['circulos-hombro', 1, 10, 20, 30], ['fondo-lastre', 5, 3, 6, 210], ['flex-lastre', 4, 6, 10, 150], ['pica-elevada', 3, 6, 10, 120], ['@core', 4, null, null, 90]] },
      { nombre: 'Piernas', items: [['sent-mochila', 5, 6, 10, 150], ['nordico-neg', 4, 3, 6, 150], ['subida-cajon', 3, 8, 12, 90], ['talones-suelo', 4, 10, 20, 60], ['pies-barra', 3, 5, 10, 90]] },
      { nombre: 'Volumen', items: [['dom-lastre', 4, 5, 8, 180], ['fondo-lastre', 4, 6, 8, 180], ['dom-neutra', 3, 8, 12, 120], ['remo-pies', 3, 8, 12, 120], ['@core', 3, null, null, 90]] },
    ],
  },
  {
    id: 'primer-muscleup', nombre: 'Primer muscle-up', nivel: 'Intermedio', meta: 'habilidades', equipo: ['barra', 'paralelas'], semanas: 10, dias: 3, minutos: 45,
    para: 'Para quien ya hace 8 dominadas limpias y 8 fondos.',
    como: 'Primero tirón alto y transición; luego negativas, hasta unir todo en una repetición.',
    sesiones: [
      { nombre: 'Técnica', items: [['circulos-muneca', 1, 20, 40, 20], ['@muscleup', 5, null, null, 180], ['@dominada', 4, null, null, 150], ['fondo-recta', 3, 5, 10, 120], ['@core', 3, null, null, 90]] },
      { nombre: 'Fuerza', items: [['dom-pausa', 4, 4, 8, 150], ['@fondo', 4, null, null, 150], ['mu-transicion', 4, 4, 8, 120], ['@remo', 3, null, null, 90], ['pies-barra', 3, 5, 10, 90]] },
      { nombre: 'Potencia', items: [['@muscleup', 5, null, null, 180], ['mu-explosiva', 4, 3, 5, 180], ['fondo-recta', 4, 5, 8, 120], ['curl-toalla', 3, 8, 12, 90]] },
    ],
  },
  {
    id: 'front-lever', nombre: 'Front lever', nivel: 'Intermedio', meta: 'habilidades', equipo: ['barra'], semanas: 12, dias: 3, minutos: 40,
    para: 'Para quien hace 8 dominadas y quiere sostener el cuerpo horizontal.',
    como: 'Aguantes cortos y limpios. Pasa al escalón siguiente cuando sostengas el máximo en todas las series.',
    sesiones: [
      { nombre: 'Aguantes', items: [['dom-escapular', 2, 8, 10, 45], ['@front', 6, null, null, 120], ['@dominada', 4, null, null, 150], ['hollow', 3, 25, 45, 60], ['superman', 2, 10, 15, 45]] },
      { nombre: 'Tirón', items: [['@front', 4, null, null, 120], ['remo-tuck', 4, 4, 8, 150], ['@remo', 4, null, null, 90], ['@core', 3, null, null, 90], ['perro-pajaro', 2, 8, 12, 45]] },
      { nombre: 'Volumen', items: [['@front', 5, null, null, 120], ['dom-pausa', 4, 4, 8, 150], ['jefferson-suelo', 2, 5, 8, 60], ['@core', 4, null, null, 90]] },
    ],
  },
  {
    id: 'planche', nombre: 'Planche', nivel: 'Intermedio', meta: 'habilidades', equipo: ['paralelas'], semanas: 12, dias: 3, minutos: 40,
    para: 'Para quien ya hace fondos y flexiones con soltura y tiene las muñecas sanas.',
    como: 'Primero inclinación y protracción. Avanza cuando aguantes el máximo sin doblar codos.',
    sesiones: [
      { nombre: 'Aguantes', items: [['balanceo-muneca', 2, 10, 20, 30], ['@planche', 6, null, null, 120], ['flex-pseudo', 4, 5, 10, 120], ['pica-elevada', 3, 6, 10, 120], ['hollow', 3, 25, 45, 60]] },
      { nombre: 'Fuerza', items: [['empuje-muneca', 2, 8, 15, 45], ['@planche', 5, null, null, 120], ['@fondo', 4, null, null, 150], ['flex-escapular', 3, 8, 15, 60], ['lsit-tuck', 4, 10, 25, 75]] },
      { nombre: 'Volumen', items: [['balanceo-muneca', 2, 10, 20, 30], ['@planche', 5, null, null, 120], ['flex-pseudo', 4, 5, 10, 120], ['@pino', 4, null, null, 120], ['@core', 3, null, null, 75]] },
    ],
  },
  {
    id: 'pino-libre', nombre: 'Pino libre', nivel: 'Principiante', meta: 'habilidades', equipo: [], semanas: 10, dias: 5, minutos: 20,
    para: 'Para quien quiere pararse de manos sin pared, con práctica corta y frecuente.',
    como: 'Poco cada día. Primero la línea en la pared y después intentos libres sin cansarte.',
    sesiones: [
      { nombre: 'Línea', items: [['circulos-muneca', 1, 20, 40, 15], ['pino-pared', 5, 20, 60, 75], ['hollow', 3, 20, 45, 45], ['angel-pared', 2, 8, 12, 45]] },
      { nombre: 'Empuje', items: [['balanceo-muneca', 2, 10, 20, 20], ['@pino', 5, null, null, 90], ['pica', 3, 6, 12, 90], ['flex-escapular', 2, 8, 15, 45]] },
      { nombre: 'Equilibrio', items: [['circulos-muneca', 1, 20, 40, 15], ['planche-rana', 4, 10, 30, 60], ['pino-pared', 5, 20, 60, 75], ['deslizamiento-pared', 2, 8, 12, 45]] },
      { nombre: 'Fuerza', items: [['empuje-muneca', 2, 8, 15, 30], ['@pino', 5, null, null, 90], ['pica-elevada', 3, 5, 10, 90], ['plancha', 2, 30, 60, 45]] },
      { nombre: 'Práctica libre', items: [['balanceo-muneca', 2, 10, 20, 20], ['pino-pared', 4, 20, 60, 75], ['@pino', 4, null, null, 90], ['hollow', 3, 20, 45, 45]] },
    ],
  },
  {
    id: 'pistol-squat', nombre: 'Pistol squat', nivel: 'Principiante', meta: 'habilidades', equipo: ['banco'], semanas: 8, dias: 3, minutos: 35,
    para: 'Para quien ya hace 20 sentadillas y quiere bajar con una sola pierna.',
    como: 'Sube por la escalera de sentadillas. Baja poco a poco la altura del cajón.',
    sesiones: [
      { nombre: 'Pierna fuerte', items: [['rodilla-pared', 2, 8, 12, 30], ['@pierna', 5, null, null, 120], ['bulgara', 3, 8, 12, 90], ['@posterior', 3, null, null, 90], ['elevacion-piernas', 3, 8, 15, 60]] },
      { nombre: 'Equilibrio', items: [['circulos-tobillo', 1, 10, 15, 20], ['pistol-caja', 4, 5, 10, 120], ['subida-cajon', 3, 8, 15, 90], ['zancada-lateral', 3, 8, 12, 75], ['plancha-lateral', 3, 15, 45, 45]] },
      { nombre: 'Volumen', items: [['sentadilla-profunda', 2, 30, 60, 30], ['@pierna', 4, null, null, 120], ['zancada-caminando', 3, 12, 20, 90], ['sent-isometrica', 3, 30, 60, 60], ['talones-suelo', 3, 10, 20, 60], ['@core', 3, null, null, 60]] },
    ],
  },
  {
    id: 'anillas', nombre: 'Anillas', nivel: 'Intermedio', meta: 'musculo', equipo: ['anillas', 'barra'], semanas: 8, dias: 3, minutos: 40,
    para: 'Para quien tiene base en barra y quiere estabilidad y fuerza en anillas.',
    como: 'Controla antes de sumar repeticiones. Para hacerlo más difícil, inclina más el cuerpo.',
    sesiones: [
      { nombre: 'Empuje', items: [['circulos-hombro', 1, 10, 20, 30], ['fondo-anillas', 4, 4, 8, 150], ['flex-arquero-anillas', 4, 6, 12, 90], ['aperturas-anillas', 3, 5, 10, 120], ['flex-anillas-rto', 3, 4, 10, 90], ['@core', 3, null, null, 60]] },
      { nombre: 'Tirón', items: [['dom-escapular', 2, 8, 10, 45], ['@dominada', 5, null, null, 150], ['remo-anillas', 4, 8, 15, 90], ['curl-anillas', 3, 6, 12, 90], ['face-pull-anillas', 3, 8, 15, 60], ['@core', 3, null, null, 60]] },
      { nombre: 'Mixto', items: [['fondo-anillas', 4, 4, 8, 150], ['remo-anillas', 4, 8, 15, 90], ['@dominada', 3, null, null, 150], ['flex-arquero-anillas', 3, 6, 12, 90], ['curl-anillas', 3, 6, 12, 60], ['@core', 3, null, null, 60]] },
    ],
  },
  {
    id: 'torso-pierna', nombre: 'Torso y pierna en gimnasio', nivel: 'Intermedio', meta: 'musculo', equipo: ['gimnasio', 'mancuernas'], semanas: 10, dias: 4, minutos: 55,
    para: 'Para quien tiene acceso a un gimnasio y quiere ganar músculo con cuatro días.',
    como: 'Doble progresión: sube repeticiones y, al llegar al máximo en todas las series, sube el peso.',
    sesiones: [
      { nombre: 'Torso A', items: [['banca', 4, 6, 10, 150], ['remo-barra', 4, 6, 10, 150], ['press-hombro-mancuerna', 3, 8, 12, 120], ['jalon', 3, 8, 12, 90], ['lateral', 3, 12, 20, 60], ['curl', 3, 8, 12, 60], ['triceps-polea', 3, 10, 15, 60]] },
      { nombre: 'Pierna A', items: [['sentadilla-barra', 4, 5, 8, 180], ['rumano', 4, 6, 10, 150], ['prensa', 3, 10, 15, 120], ['curl-femoral-acostado', 3, 8, 12, 90], ['talones', 4, 10, 20, 60], ['crunch-polea', 3, 10, 15, 60]] },
      { nombre: 'Torso B', items: [['banca-inclinada', 4, 6, 10, 150], ['jalon-cerrado', 4, 8, 12, 120], ['militar', 3, 6, 10, 150], ['remo-polea', 3, 8, 12, 90], ['cruce-poleas', 3, 10, 15, 75], ['curl-martillo', 3, 8, 12, 60], ['frances-barra', 3, 8, 12, 75]] },
      { nombre: 'Pierna B', items: [['peso-muerto', 4, 3, 6, 180], ['sentadilla-frontal', 3, 4, 8, 150], ['empuje-cadera-barra', 3, 8, 12, 120], ['extension-cuadriceps', 3, 10, 15, 90], ['talones-sentado', 4, 12, 20, 60], ['pallof', 3, 8, 12, 45]] },
    ],
  },
  {
    id: 'empuje-tiron-pierna', nombre: 'Empuje, tirón y pierna', nivel: 'Avanzado', meta: 'musculo', equipo: ['gimnasio', 'mancuernas'], semanas: 12, dias: 6, minutos: 60,
    para: 'Para quien lleva tiempo en el gimnasio y puede entrenar seis días.',
    como: 'Las primeras series pesadas y el resto de volumen. Sube el peso al completar el rango.',
    sesiones: [
      { nombre: 'Empuje A', items: [['banca', 5, 5, 8, 180], ['militar', 4, 6, 10, 150], ['press-inclinado-mancuerna', 4, 8, 12, 120], ['lateral', 4, 12, 20, 60], ['triceps-polea', 3, 10, 15, 75], ['cruce-poleas', 3, 10, 15, 75]] },
      { nombre: 'Tirón A', items: [['peso-muerto', 3, 3, 6, 180], ['jalon', 4, 8, 12, 120], ['remo-barra', 4, 6, 10, 120], ['face-pull', 3, 12, 20, 75], ['curl-barra-z', 4, 8, 12, 75], ['encogimiento-mancuerna', 3, 10, 15, 60]] },
      { nombre: 'Pierna A', items: [['sentadilla-barra', 5, 5, 8, 180], ['rumano', 4, 6, 10, 150], ['prensa', 4, 10, 15, 120], ['curl-femoral-sentado', 3, 8, 12, 90], ['talones', 5, 10, 20, 60], ['crunch-polea', 3, 10, 15, 60]] },
      { nombre: 'Empuje B', items: [['banca-inclinada', 4, 6, 10, 150], ['press-hombro-maquina', 4, 8, 12, 120], ['banca-cerrada', 3, 6, 10, 150], ['contractora', 3, 10, 15, 75], ['lateral-polea', 4, 12, 20, 60], ['triceps-cuerda-arriba', 4, 10, 15, 60]] },
      { nombre: 'Tirón B', items: [['remo-t', 4, 8, 12, 120], ['jalon-cerrado', 4, 8, 12, 120], ['remo-polea', 3, 8, 12, 90], ['jalon-brazos-rectos', 3, 10, 15, 75], ['pajaro-maquina', 3, 12, 20, 60], ['curl-inclinado', 3, 8, 12, 75], ['curl-martillo', 3, 8, 12, 75]] },
      { nombre: 'Pierna B', items: [['hack', 4, 8, 12, 150], ['empuje-cadera-barra', 4, 8, 12, 150], ['bulgara-mancuerna', 3, 8, 12, 120], ['extension-cuadriceps', 4, 10, 15, 75], ['curl-femoral-acostado', 4, 8, 12, 90], ['talones-sentado', 4, 12, 20, 60]] },
    ],
  },
  {
    id: 'mancuernas-casa', nombre: 'Mancuernas en casa', nivel: 'Principiante', meta: 'musculo', equipo: ['mancuernas', 'banco'], semanas: 8, dias: 3, minutos: 40,
    para: 'Para quien tiene un par de mancuernas y un banco o una silla firme.',
    como: 'Sube repeticiones hasta el máximo y entonces usa mancuernas más pesadas o baja más lento.',
    sesiones: [
      { nombre: 'Cuerpo completo A', items: [['sentadilla-copa', 4, 8, 15, 120], ['press-banca-mancuerna', 4, 8, 12, 120], ['remo-mancuerna', 3, 8, 12, 90], ['peso-muerto-mancuerna', 3, 8, 12, 90], ['elevacion-frontal-mancuerna', 2, 10, 15, 60], ['curl-mancuerna', 3, 8, 12, 60]] },
      { nombre: 'Cuerpo completo B', items: [['zancada-mancuerna', 3, 8, 12, 90], ['press-hombro-mancuerna', 4, 8, 12, 120], ['remo-inclinado-mancuerna', 4, 8, 12, 90], ['empuje-cadera-mancuerna', 3, 10, 15, 90], ['extension-triceps-mancuerna', 3, 10, 15, 60], ['bicho-muerto', 3, 8, 15, 45]] },
      { nombre: 'Cuerpo completo C', items: [['bulgara-mancuerna', 3, 8, 12, 90], ['press-inclinado-mancuerna', 4, 8, 12, 120], ['pullover-mancuerna', 3, 10, 15, 90], ['peso-muerto-una-mancuerna', 3, 8, 12, 90], ['curl-martillo', 3, 8, 12, 60], ['talones-mancuerna', 3, 12, 20, 60]] },
    ],
  },
  {
    id: 'cuarto-hotel', nombre: 'En un cuarto de hotel', nivel: 'Principiante', meta: 'salud', equipo: [], semanas: 4, dias: 4, minutos: 20,
    para: 'Para quien viaja y solo tiene el piso y veinte minutos.',
    como: 'Descansos cortos. Cada semana intenta una repetición más en cada serie.',
    sesiones: [
      { nombre: 'Empuje y pierna', items: [['@flexion', 4, null, null, 45], ['@pierna', 4, null, null, 45], ['pica', 3, 6, 12, 45], ['escalador', 3, 15, 30, 30], ['plancha', 2, 20, 60, 30]] },
      { nombre: 'Espalda y cadera', items: [['remo-toalla', 4, 10, 20, 45], ['@posterior', 4, null, null, 45], ['superman', 3, 10, 20, 30], ['zancada-cruzada', 3, 8, 15, 45], ['plancha-lateral', 2, 15, 45, 30]] },
      { nombre: 'Todo el cuerpo', items: [['burpee', 4, 6, 12, 60], ['@flexion', 3, null, null, 45], ['@pierna', 3, null, null, 45], ['@core', 3, null, null, 45]] },
      { nombre: 'Ligero y rápido', items: [['tijeras', 3, 20, 40, 30], ['sent-salto', 3, 8, 15, 60], ['flex-hindu', 3, 8, 12, 45], ['@posterior', 3, null, null, 45], ['bicicleta', 3, 12, 25, 30]] },
    ],
  },
  {
    id: 'abdomen-hierro', nombre: 'Abdomen de hierro', nivel: 'Intermedio', meta: 'fuerza', equipo: ['banco'], semanas: 6, dias: 4, minutos: 15,
    para: 'Para quien quiere un centro fuerte con poco tiempo al día.',
    como: 'Sube de escalón al completar el máximo. La lumbar manda: si se despega, baja un nivel.',
    sesiones: [
      { nombre: 'Hueca', items: [['@core', 4, null, null, 45], ['plancha', 3, 30, 60, 30], ['crunch-inverso', 3, 8, 15, 30]] },
      { nombre: 'Lateral', items: [['plancha-lateral', 4, 15, 45, 30], ['giro-ruso', 3, 12, 24, 30], ['plancha-copenhague', 3, 15, 35, 45]] },
      { nombre: 'Flexión', items: [['@core', 4, null, null, 45], ['v-ups', 3, 6, 15, 45], ['elevacion-piernas', 3, 8, 15, 45]] },
      { nombre: 'Control', items: [['bicho-muerto', 3, 8, 15, 30], ['plancha-toques', 3, 10, 20, 30], ['perro-pajaro', 3, 8, 12, 30], ['oso', 2, 20, 45, 45]] },
    ],
  },
  {
    id: 'movilidad-diaria', nombre: 'Movilidad diaria', nivel: 'Principiante', meta: 'salud', equipo: [], semanas: 4, dias: 6, minutos: 12,
    para: 'Para quien se siente rígido o quiere preparar el cuerpo para entrenar.',
    como: 'Respira lento y entra un poco más en cada semana, sin dolor.',
    sesiones: [
      { nombre: 'Muñecas y hombros', items: [['circulos-muneca', 2, 20, 40, 15], ['balanceo-muneca', 2, 10, 20, 20], ['circulos-hombro', 2, 10, 20, 20], ['angel-pared', 2, 8, 12, 30], ['estirar-pecho-puerta', 2, 20, 45, 20], ['estirar-hombro-cruzado', 2, 20, 40, 15]] },
      { nombre: 'Cadera', items: [['rotacion-90-90', 2, 6, 12, 20], ['estirar-flexor-cadera', 3, 30, 60, 20], ['paloma', 2, 30, 60, 20], ['mariposa', 2, 30, 60, 20], ['sentadilla-profunda', 2, 30, 90, 30]] },
      { nombre: 'Columna', items: [['gato-camello', 2, 8, 12, 20], ['rotacion-toracica', 3, 6, 10, 20], ['cobra', 2, 20, 40, 20], ['postura-nino', 2, 30, 60, 20], ['jefferson-suelo', 2, 5, 8, 40]] },
      { nombre: 'Tobillos e isquios', items: [['circulos-tobillo', 2, 10, 15, 15], ['rodilla-pared', 3, 8, 15, 20], ['estirar-gemelo', 2, 20, 45, 20], ['estirar-isquios', 3, 30, 60, 20], ['pancake', 2, 30, 60, 20]] },
      { nombre: 'Escápulas', items: [['flex-escapular', 2, 8, 12, 30], ['retraccion-escapular', 2, 10, 15, 20], ['deslizamiento-pared', 2, 8, 12, 30], ['apertura-hombro-atras', 2, 20, 40, 20], ['estirar-pecho-puerta', 2, 20, 45, 20], ['puente', 2, 10, 15, 30]] },
      { nombre: 'Todo el cuerpo', items: [['gran-estiramiento', 3, 4, 8, 30], ['sentadilla-profunda', 2, 30, 90, 30], ['gato-camello', 2, 8, 12, 20], ['estirar-isquios', 2, 30, 60, 20], ['postura-nino', 2, 30, 60, 20]] },
    ],
  },
  {
    id: 'volver-pausa', nombre: 'Volver después de una pausa', nivel: 'Principiante', meta: 'salud', equipo: ['barra'], semanas: 3, dias: 3, minutos: 30,
    para: 'Para quien ya entrenó y lleva semanas o meses parado.',
    como: 'Empieza lejos del fallo. Suma una serie o unas repeticiones cada semana.',
    sesiones: [
      { nombre: 'Día A', items: [['circulos-hombro', 1, 10, 20, 20], ['@flexion', 3, null, null, 90], ['@pierna', 3, null, null, 90], ['@remo', 3, null, null, 90], ['@core', 3, null, null, 60], ['perro-pajaro', 2, 8, 10, 45]] },
      { nombre: 'Día B', items: [['gato-camello', 1, 8, 12, 20], ['@dominada', 3, null, null, 120], ['@posterior', 3, null, null, 90], ['@flexion', 3, null, null, 90], ['plancha', 3, 20, 45, 60], ['gran-estiramiento', 2, 4, 6, 30]] },
      { nombre: 'Día C', items: [['tijeras', 2, 20, 30, 30], ['@pierna', 3, null, null, 90], ['@remo', 3, null, null, 90], ['@posterior', 3, null, null, 90], ['@core', 3, null, null, 60], ['estirar-pecho-puerta', 2, 20, 40, 30]] },
    ],
  },
];

// Retos de 21 días. metas: total del día, en la unidad del reto.
export const RETOS = [
  { id: 'reto-colgado', nombre: '21 días colgado', para: 'Para ganar agarre y preparar tus hombros para la primera dominada.', ej: 'colgado', unidad: 's', metas: [30, 35, 40, 30, 45, 50, 35, 55, 60, 40, 65, 70, 50, 75, 80, 55, 85, 90, 60, 100, 120] },
  { id: 'reto-flexiones', nombre: '21 días de flexiones', para: 'Para quien ya hace 8 flexiones seguidas y quiere sumar volumen.', ej: 'flex', unidad: 'r', metas: [20, 24, 28, 18, 32, 36, 24, 40, 44, 30, 48, 52, 34, 56, 60, 40, 65, 70, 45, 75, 90] },
  { id: 'reto-hueca', nombre: '21 días de posición hueca', para: 'Para tener un centro firme que se nota en todo lo demás.', ej: 'hollow', unidad: 's', metas: [40, 45, 50, 35, 55, 60, 45, 70, 75, 50, 80, 90, 60, 100, 105, 70, 115, 120, 80, 135, 150] },
  { id: 'reto-pino', nombre: '21 días de pino en la pared', para: 'Para perder el miedo a estar de cabeza y ganar hombros.', ej: 'pino-pared', unidad: 's', metas: [40, 45, 55, 40, 60, 70, 50, 75, 80, 60, 90, 100, 70, 110, 120, 80, 130, 140, 90, 160, 180] },
  { id: 'reto-sentadilla', nombre: '21 días en sentadilla profunda', para: 'Para soltar cadera y tobillos si pasas el día sentado.', ej: 'sentadilla-profunda', unidad: 's', metas: [60, 75, 90, 60, 100, 120, 90, 135, 150, 100, 165, 180, 120, 195, 210, 150, 225, 240, 180, 270, 300] },
  { id: 'reto-dominadas', nombre: '21 días de dominadas repartidas', para: 'Para quien ya hace 3 dominadas. Repártelas en el día, sin llegar al fallo.', ej: 'dom', unidad: 'r', metas: [10, 12, 14, 8, 16, 18, 12, 20, 22, 15, 24, 26, 18, 28, 30, 20, 32, 34, 22, 36, 40] },
];
