// Catálogo: 13 palancas (escaleras de calistenia), complementos de gimnasio e índice de todos los ejercicios.
import { CATALOGO } from './catalogo.js';

// Paso: [id, nombre, unidad ('r' repeticiones | 's' segundos), mínimo, máximo, técnica, error común]

export const MUSCULOS = {
  pecho: 'Pecho', hombro: 'Hombros', triceps: 'Tríceps', biceps: 'Bíceps', antebrazo: 'Antebrazos',
  dorsal: 'Dorsales', trapecio: 'Trapecio', abdomen: 'Abdomen', lumbar: 'Lumbares',
  gluteo: 'Glúteos', cuadriceps: 'Cuádriceps', isquio: 'Isquios', pantorrilla: 'Pantorrillas',
};

export const FAMILIAS = {
  flexion: {
    nombre: 'Flexiones', tipo: 'empuje', pose: 'flexion', musculos: { pecho: 1, triceps: 0.7, hombro: 0.5 }, carga: ['muneca'],
    pasos: [
      ['flex-inclinada', 'Flexión inclinada', 'r', 8, 15, 'Manos en un banco, cuerpo recto de cabeza a talones. Baja hasta rozar con el pecho.', 'Dejar caer la cadera.'],
      ['flex', 'Flexión', 'r', 8, 15, 'Codos a unos 45° del cuerpo. Aprieta glúteos y empuja el suelo hasta separar las escápulas.', 'Abrir los codos en cruz.'],
      ['flex-diamante', 'Flexión diamante', 'r', 6, 12, 'Manos juntas bajo el esternón. Los codos rozan las costillas al bajar.', 'Adelantar las manos hacia la cara.'],
      ['flex-arquera', 'Flexión arquera', 'r', 5, 10, 'Manos muy abiertas: baja hacia un lado con el otro brazo estirado. Cuenta por lado.', 'Girar el tronco para ayudarte.'],
      ['flex-pseudo', 'Flexión pseudo planche', 'r', 5, 10, 'Manos a la altura de la cintura y hombros por delante. Mantén la inclinación todo el recorrido.', 'Volver los hombros atrás al subir.'],
      ['flex-una-asistida', 'Flexión a una mano, inclinada', 'r', 4, 8, 'Mano en banco, pies abiertos. Baja lento y sin girar la cadera. Cuenta por lado.', 'Rotar el hombro hacia arriba.'],
      ['flex-una', 'Flexión a una mano', 'r', 3, 6, 'Pies abiertos y tensión en todo el cuerpo. Pecho al suelo, sin prisa. Cuenta por lado.', 'Bajar solo la mitad.'],
    ],
  },
  dominada: {
    nombre: 'Dominadas', tipo: 'tiron', pose: 'dominada', musculos: { dorsal: 1, biceps: 0.7, antebrazo: 0.5, trapecio: 0.4 }, carga: ['codo'],
    pasos: [
      ['colgado', 'Colgado activo', 's', 20, 45, 'Cuelga y aleja los hombros de las orejas sin doblar los codos.', 'Colgar con los hombros sueltos.'],
      ['dom-negativa', 'Dominada negativa', 'r', 3, 6, 'Sube con un salto y baja en 5 segundos hasta estirar los brazos.', 'Soltarte en la parte final.'],
      ['dom-banda', 'Dominada con banda', 'r', 6, 12, 'Lleva los codos a los bolsillos y pasa la barbilla. La banda ayuda, no rebota.', 'Encoger los hombros arriba.'],
      ['dom', 'Dominada', 'r', 5, 12, 'Empieza desde brazos estirados. Pecho hacia la barra y bajada controlada.', 'Cortar el recorrido abajo.'],
      ['dom-pausa', 'Dominada al pecho con pausa', 'r', 4, 8, 'Toca la barra con el pecho y aguanta 1 segundo arriba.', 'Balancear las piernas.'],
      ['dom-arquera', 'Dominada arquera', 'r', 3, 6, 'Sube hacia una mano mientras el otro brazo se estira. Cuenta por lado.', 'Doblar el brazo que debe ir recto.'],
      ['dom-una-asistida', 'Dominada a una mano asistida', 'r', 2, 5, 'La mano libre ayuda con una banda o toalla, cada vez más abajo. Cuenta por lado.', 'Subir a tirones.'],
      ['dom-una', 'Dominada a una mano', 'r', 1, 3, 'Hombro activo antes de tirar y bajada completa. Cuenta por lado.', 'Caer sin freno: castiga el codo.'],
    ],
  },
  remo: {
    nombre: 'Remo australiano', tipo: 'tiron', pose: 'remo', musculos: { trapecio: 1, dorsal: 0.8, biceps: 0.6, hombro: 0.3 }, carga: [],
    pasos: [
      ['remo-alto', 'Remo inclinado', 'r', 8, 15, 'Barra a la altura del pecho. Cuerpo recto y pecho a la barra.', 'Sacar la cadera hacia atrás.'],
      ['remo-aus', 'Remo australiano', 'r', 8, 15, 'Barra a la cintura. Junta las escápulas 1 segundo arriba.', 'Tirar solo con los brazos.'],
      ['remo-pies', 'Remo con pies elevados', 'r', 6, 12, 'Talones en un banco, cuerpo paralelo al suelo.', 'Perder la línea del cuerpo.'],
      ['remo-arquero', 'Remo arquero', 'r', 5, 10, 'Tira hacia una mano con el otro brazo estirado. Cuenta por lado.', 'Girar el tronco.'],
      ['remo-tuck', 'Remo en front lever agrupado', 'r', 4, 8, 'Cuelga con rodillas al pecho y espalda horizontal; tira hasta la cintura.', 'Dejar caer la cadera.'],
    ],
  },
  fondo: {
    nombre: 'Fondos', tipo: 'empuje', pose: 'fondo', musculos: { triceps: 1, pecho: 0.8, hombro: 0.4 }, carga: ['hombro'],
    pasos: [
      ['fondo-soporte', 'Soporte en paralelas', 's', 15, 40, 'Brazos bloqueados y hombros lejos de las orejas.', 'Hundirte entre los hombros.'],
      ['fondo-negativo', 'Fondo negativo', 'r', 4, 8, 'Baja en 4 segundos hasta que el brazo quede paralelo al suelo.', 'Dejarte caer.'],
      ['fondo', 'Fondo en paralelas', 'r', 6, 12, 'Inclina un poco el pecho, baja hasta 90° y bloquea arriba.', 'Bajar de más si molesta el hombro.'],
      ['fondo-recta', 'Fondo en barra recta', 'r', 5, 10, 'La barra roza el pecho bajo y las piernas van algo adelante.', 'Separar la barra del cuerpo.'],
      ['fondo-anillas', 'Fondo en anillas', 'r', 4, 8, 'Anillas pegadas al cuerpo; arriba gira las palmas al frente.', 'Abrir las anillas al bajar.'],
      ['fondo-coreano', 'Fondo coreano', 'r', 3, 6, 'Barra detrás de la espalda y recorrido corto al principio.', 'Forzar el hombro en frío.'],
    ],
  },
  pino: {
    nombre: 'Pino', tipo: 'empuje', pose: 'pino', musculos: { hombro: 1, triceps: 0.6, trapecio: 0.6 }, carga: ['muneca', 'hombro'], habilidad: true,
    pasos: [
      ['pica', 'Flexión en pica', 'r', 6, 12, 'Cadera alta; la cabeza baja por delante de las manos formando un triángulo.', 'Convertirla en flexión normal.'],
      ['pica-elevada', 'Flexión en pica elevada', 'r', 5, 10, 'Pies en un cajón, tronco casi vertical.', 'Abrir los codos.'],
      ['pino-pared', 'Pino mirando a la pared', 's', 20, 60, 'Pecho a la pared, costillas dentro y empuja el suelo.', 'Arquear la espalda.'],
      ['pino-negativo', 'Flexión de pino negativa', 'r', 3, 6, 'Con apoyo en la pared, baja en 5 segundos hasta tocar con la cabeza.', 'Caer sobre el cuello.'],
      ['pino-flex', 'Flexión de pino en pared', 'r', 3, 8, 'Cabeza por delante de las manos y empuje completo.', 'Medio recorrido.'],
      ['pino-libre', 'Pino libre', 's', 10, 40, 'Corrige con los dedos, no con la espalda. Mirada entre las manos.', 'Patear con demasiada fuerza.'],
      ['pino-flex-libre', 'Flexión de pino libre', 'r', 1, 5, 'Baja inclinándote un poco adelante y vuelve a la vertical al subir.', 'Perder la línea al empujar.'],
    ],
  },
  front: {
    nombre: 'Front lever', tipo: 'tiron', pose: 'front', musculos: { dorsal: 1, abdomen: 0.8, trapecio: 0.5 }, carga: ['codo'], habilidad: true,
    pasos: [
      ['front-tuck', 'Front lever agrupado', 's', 10, 25, 'Brazos rectos, rodillas al pecho y espalda paralela al suelo.', 'Doblar los codos.'],
      ['front-tuck-adv', 'Front lever agrupado avanzado', 's', 8, 20, 'Aleja las rodillas hasta 90° de cadera, con la espalda plana.', 'Redondear la espalda.'],
      ['front-una', 'Front lever a una pierna', 's', 6, 15, 'Una pierna estirada y la otra recogida. Alterna.', 'Que baje la cadera.'],
      ['front-straddle', 'Front lever abierto', 's', 5, 12, 'Piernas rectas y abiertas; cuanto más cerradas, más difícil.', 'Mirar hacia los pies.'],
      ['front-full', 'Front lever completo', 's', 3, 10, 'Cuerpo en línea y empuja la barra hacia la cadera.', 'Aguantar con la línea rota.'],
    ],
  },
  planche: {
    nombre: 'Planche', tipo: 'empuje', pose: 'planche', musculos: { hombro: 1, pecho: 0.5, biceps: 0.4, abdomen: 0.5 }, carga: ['muneca', 'codo'], habilidad: true,
    pasos: [
      ['planche-lean', 'Inclinación de planche', 's', 10, 30, 'En posición de flexión, lleva los hombros por delante de las manos con codos bloqueados.', 'Doblar los codos.'],
      ['planche-rana', 'Equilibrio de rana', 's', 10, 30, 'Rodillas sobre los codos y mirada al frente.', 'Mirar al suelo entre las manos.'],
      ['planche-tuck', 'Planche agrupada', 's', 6, 15, 'Brazos rectos, rodillas al pecho y cadera a la altura de los hombros.', 'Cadera por debajo de los hombros.'],
      ['planche-tuck-adv', 'Planche agrupada avanzada', 's', 5, 12, 'Espalda plana y muslos a 90°.', 'Perder la protracción.'],
      ['planche-straddle', 'Planche abierta', 's', 3, 8, 'Piernas rectas y abiertas, cadera alineada.', 'Arquear la lumbar.'],
      ['planche-full', 'Planche completa', 's', 2, 6, 'Cuerpo recto y piernas juntas.', 'Entrenarla con dolor de muñeca.'],
    ],
  },
  muscleup: {
    nombre: 'Muscle-up', tipo: 'tiron', pose: 'muscleup', musculos: { dorsal: 1, triceps: 0.6, pecho: 0.5, antebrazo: 0.6 }, carga: ['codo', 'hombro'], habilidad: true,
    pasos: [
      ['mu-explosiva', 'Dominada explosiva', 'r', 3, 6, 'Tira lo más rápido que puedas hasta el pecho bajo.', 'Seguir cuando ya pierdes velocidad.'],
      ['mu-transicion', 'Transición en barra baja', 'r', 4, 8, 'Con los pies en el suelo, pasa el pecho por encima de la barra.', 'Subir un codo antes que el otro.'],
      ['mu-negativo', 'Muscle-up negativo', 'r', 2, 5, 'Desde arriba, baja en 5 segundos pasando pegado a la barra.', 'Caer en la transición.'],
      ['mu-banda', 'Muscle-up con banda', 'r', 3, 6, 'Tira hacia la cadera y adelanta el pecho.', 'Tirar en línea recta hacia arriba.'],
      ['mu', 'Muscle-up en barra', 'r', 1, 6, 'Tirón alto, codos arriba a la vez y fondo final.', 'Entrar con un solo codo.'],
      ['mu-anillas', 'Muscle-up estricto en anillas', 'r', 1, 5, 'Agarre falso y transición lenta con las anillas pegadas.', 'Perder el agarre falso.'],
    ],
  },
  pierna: {
    nombre: 'Sentadillas', tipo: 'pierna', pose: 'pistol', musculos: { cuadriceps: 1, gluteo: 0.8, pantorrilla: 0.3 }, carga: ['rodilla'],
    pasos: [
      ['sent', 'Sentadilla', 'r', 12, 20, 'Pies al ancho de hombros; baja la cadera por debajo de la rodilla.', 'Levantar los talones.'],
      ['zancada', 'Zancada atrás', 'r', 8, 15, 'Paso largo hacia atrás y tronco estable. Cuenta por pierna.', 'Meter la rodilla hacia dentro.'],
      ['bulgara', 'Sentadilla búlgara', 'r', 8, 12, 'Pie trasero en un banco; baja recto. Cuenta por pierna.', 'Empujar con la pierna de atrás.'],
      ['pistol-caja', 'Pistol a cajón', 'r', 5, 10, 'Siéntate en un cajón con una pierna y levántate. Cuenta por pierna.', 'Dejarte caer en el cajón.'],
      ['pistol', 'Pistol squat', 'r', 3, 8, 'Brazos al frente y bajada completa sin perder el talón. Cuenta por pierna.', 'Redondear mucho la espalda.'],
      ['camaron', 'Sentadilla camarón', 'r', 3, 6, 'Agarra el pie de atrás y toca con la rodilla. Cuenta por pierna.', 'Rebotar abajo.'],
    ],
  },
  posterior: {
    nombre: 'Cadena posterior', tipo: 'pierna', pose: 'puente', musculos: { isquio: 1, gluteo: 0.9, lumbar: 0.5 }, carga: ['lumbar'],
    pasos: [
      ['puente', 'Puente de glúteo', 'r', 12, 20, 'Talones cerca y costillas abajo; aprieta 1 segundo arriba.', 'Arquear la lumbar.'],
      ['puente-una', 'Puente a una pierna', 'r', 8, 15, 'Cadera nivelada todo el tiempo. Cuenta por pierna.', 'Dejar caer un lado.'],
      ['curl-toalla', 'Curl femoral deslizante', 'r', 6, 12, 'Talones en una toalla; estira despacio y recoge.', 'Bajar la cadera al suelo.'],
      ['nordico-neg', 'Curl nórdico negativo', 'r', 3, 6, 'Baja lo más lento posible con la cadera extendida.', 'Doblarte por la cadera.'],
      ['nordico', 'Curl nórdico', 'r', 2, 6, 'Baja y sube sin empujar con las manos.', 'Empezar sin meses de negativas.'],
    ],
  },
  core: {
    nombre: 'L-sit y abdomen', tipo: 'core', pose: 'lsit', musculos: { abdomen: 1, cuadriceps: 0.2, antebrazo: 0.2 }, carga: [],
    pasos: [
      ['hollow', 'Posición hueca', 's', 20, 45, 'Tumbado, lumbar pegada al suelo, brazos y piernas elevados.', 'Que se despegue la lumbar.'],
      ['rodillas-colgado', 'Rodillas al pecho colgado', 'r', 8, 15, 'Sube las rodillas por encima de la cadera sin balanceo.', 'Tomar impulso.'],
      ['lsit-tuck', 'L-sit agrupado', 's', 10, 25, 'Brazos bloqueados, rodillas recogidas y cadera despegada.', 'Encoger los hombros.'],
      ['piernas-colgado', 'Piernas rectas colgado', 'r', 6, 12, 'Lleva las piernas al menos a la horizontal.', 'Doblar las rodillas al final.'],
      ['lsit', 'L-sit', 's', 8, 20, 'Piernas rectas y paralelas al suelo.', 'Hundir el pecho.'],
      ['pies-barra', 'Pies a la barra', 'r', 5, 10, 'Toca la barra con los pies y baja lento.', 'Balancearte entre repeticiones.'],
      ['dragon', 'Dragon flag', 'r', 3, 6, 'Cuerpo recto apoyado en los hombros; baja en 4 segundos.', 'Doblar la cadera.'],
    ],
  },
  back: {
    nombre: 'Back lever', tipo: 'tiron', pose: 'back', musculos: { dorsal: 0.8, pecho: 0.6, biceps: 0.6, hombro: 0.6, abdomen: 0.5 }, carga: ['codo', 'hombro'], habilidad: true,
    pasos: [
      ['back-aleman', 'Colgado alemán', 's', 10, 30, 'Pasa los pies entre los brazos y deja que los hombros se abran atrás, sin prisa.', 'Bajar hasta el tope en frío.'],
      ['back-tuck', 'Back lever agrupado', 's', 10, 25, 'Rodillas al pecho, espalda paralela al suelo y brazos rectos.', 'Doblar los codos.'],
      ['back-tuck-adv', 'Back lever agrupado avanzado', 's', 8, 20, 'Aleja las rodillas hasta que la espalda quede plana.', 'Arquear la lumbar.'],
      ['back-straddle', 'Back lever abierto', 's', 5, 12, 'Piernas rectas y abiertas, glúteos apretados.', 'Dejar caer la cadera.'],
      ['back-full', 'Back lever completo', 's', 5, 15, 'Cuerpo en línea, boca abajo y paralelo al suelo.', 'Subir el volumen de golpe: carga el bíceps.'],
    ],
  },
  bandera: {
    nombre: 'Bandera humana', tipo: 'tiron', pose: 'bandera', musculos: { dorsal: 0.8, hombro: 0.9, abdomen: 1, antebrazo: 0.5 }, carga: ['hombro', 'muneca'], habilidad: true,
    pasos: [
      ['bandera-soporte', 'Soporte lateral en barra', 's', 10, 25, 'Un brazo tira arriba, el otro empuja abajo y los pies siguen en el suelo.', 'Doblar el brazo de abajo.'],
      ['bandera-tuck', 'Bandera agrupada', 's', 5, 15, 'Rodillas al pecho y cadera a la altura de los hombros.', 'Girar el pecho hacia el suelo.'],
      ['bandera-tuck-adv', 'Bandera a una pierna', 's', 5, 12, 'Estira la pierna de arriba y deja recogida la otra.', 'Perder la línea del costado.'],
      ['bandera-straddle', 'Bandera abierta', 's', 3, 10, 'Piernas rectas y abiertas, costado apretado.', 'Encoger el hombro de arriba.'],
      ['bandera-full', 'Bandera completa', 's', 3, 8, 'Cuerpo recto de lado y piernas juntas.', 'Entrenar un solo lado.'],
    ],
  },
};

// Complementos con peso: [id, nombre, músculos, mínimo, máximo, técnica, error, tipo, zonas que carga]
export const GIMNASIO = [
  ['banca', 'Press de banca', { pecho: 1, triceps: 0.6, hombro: 0.4 }, 6, 10, 'Escápulas juntas y pies firmes. La barra baja al pecho medio.', 'Rebotar la barra.', 'empuje', ['hombro']],
  ['militar', 'Press militar', { hombro: 1, triceps: 0.6 }, 6, 10, 'Glúteos apretados; la barra sube pegada a la cara.', 'Arquear la espalda.', 'empuje', ['hombro', 'lumbar']],
  ['lateral', 'Elevación lateral', { hombro: 1 }, 12, 20, 'Codos un poco doblados, sube hasta la altura del hombro.', 'Usar impulso.', 'empuje', []],
  ['triceps-polea', 'Extensión de tríceps en polea', { triceps: 1 }, 10, 15, 'Codos fijos junto al cuerpo.', 'Mover los hombros.', 'empuje', []],
  ['jalon', 'Jalón al pecho', { dorsal: 1, biceps: 0.5 }, 8, 12, 'Lleva la barra a la clavícula con el pecho alto.', 'Echarte hacia atrás.', 'tiron', []],
  ['remo-polea', 'Remo en polea', { trapecio: 1, dorsal: 0.8, biceps: 0.4 }, 8, 12, 'Tronco quieto y pausa con las escápulas juntas.', 'Balancearte.', 'tiron', []],
  ['face-pull', 'Face pull', { hombro: 0.6, trapecio: 0.8 }, 12, 20, 'Cuerda a la frente con los codos altos.', 'Cargar demasiado.', 'tiron', []],
  ['curl', 'Curl de bíceps', { biceps: 1, antebrazo: 0.4 }, 8, 12, 'Codos quietos y bajada lenta.', 'Balancear el tronco.', 'tiron', []],
  ['sentadilla-barra', 'Sentadilla con barra', { cuadriceps: 1, gluteo: 0.8, lumbar: 0.4 }, 5, 8, 'Tensa el abdomen antes de bajar; rodillas en línea con los pies.', 'Perder la tensión abajo.', 'pierna', ['rodilla', 'lumbar']],
  ['rumano', 'Peso muerto rumano', { isquio: 1, gluteo: 0.8, lumbar: 0.6 }, 6, 10, 'Cadera atrás con la barra pegada a las piernas.', 'Redondear la espalda.', 'pierna', ['lumbar']],
  ['talones', 'Elevación de talones', { pantorrilla: 1 }, 10, 20, 'Recorrido completo con pausa abajo.', 'Rebotar.', 'pierna', []],
];

// 1RM de una persona intermedia dividido por su peso corporal
const REF = { banca: 1.23, militar: 0.81, lateral: 0.3, 'triceps-polea': 0.62, jalon: 0.98, 'remo-polea': 1, 'face-pull': 0.5, curl: 0.6, 'sentadilla-barra': 1.62, rumano: 1.4, talones: 1.5 };
const POSE_GIMNASIO = { banca: 'banca', militar: 'militar', lateral: 'lateral', 'triceps-polea': 'curl', jalon: 'jalon', 'remo-polea': 'sentado', 'face-pull': 'remo-inclinado', curl: 'curl', 'sentadilla-barra': 'sentadilla', rumano: 'bisagra', talones: 'gemelo' };

// Nombre en inglés: sirve para buscar el video y para reconocer ejercicios al importar de Hevy o Strong
const EN = {
  'flex-inclinada': 'Incline Push Up', flex: 'Push Up', 'flex-diamante': 'Diamond Push Up', 'flex-arquera': 'Archer Push Up', 'flex-pseudo': 'Pseudo Planche Push Up', 'flex-una-asistida': 'Incline One Arm Push Up', 'flex-una': 'One Arm Push Up',
  colgado: 'Dead Hang', 'dom-negativa': 'Negative Pull Up', 'dom-banda': 'Pull Up (Band)', dom: 'Pull Up', 'dom-pausa': 'Chest To Bar Pull Up', 'dom-arquera': 'Archer Pull Up', 'dom-una-asistida': 'Assisted One Arm Pull Up', 'dom-una': 'One Arm Pull Up',
  'remo-alto': 'Incline Inverted Row', 'remo-aus': 'Inverted Row|Australian Pull Up', 'remo-pies': 'Feet Elevated Inverted Row', 'remo-arquero': 'Archer Row', 'remo-tuck': 'Tuck Front Lever Row',
  'fondo-soporte': 'Parallel Bar Support Hold', 'fondo-negativo': 'Negative Dip', fondo: 'Triceps Dip|Chest Dip|Dip', 'fondo-recta': 'Straight Bar Dip', 'fondo-anillas': 'Ring Dip|Ring Dips', 'fondo-coreano': 'Korean Dip',
  pica: 'Pike Push Up|Pike Pushup', 'pica-elevada': 'Elevated Pike Push Up', 'pino-pared': 'Wall Handstand Hold|Handstand Hold', 'pino-negativo': 'Negative Handstand Push Up', 'pino-flex': 'Wall Handstand Push Up|Handstand Push Up', 'pino-libre': 'Freestanding Handstand', 'pino-flex-libre': 'Freestanding Handstand Push Up',
  'front-tuck': 'Tuck Front Lever', 'front-tuck-adv': 'Advanced Tuck Front Lever', 'front-una': 'One Leg Front Lever', 'front-straddle': 'Straddle Front Lever', 'front-full': 'Front Lever|Front Lever Hold',
  'planche-lean': 'Planche Lean', 'planche-rana': 'Frog Stand', 'planche-tuck': 'Tuck Planche', 'planche-tuck-adv': 'Advanced Tuck Planche', 'planche-straddle': 'Straddle Planche', 'planche-full': 'Full Planche|Planche',
  'mu-explosiva': 'Explosive Pull Up|High Pull Up', 'mu-transicion': 'Low Bar Muscle Up Transition', 'mu-negativo': 'Negative Muscle Up', 'mu-banda': 'Muscle Up (Band)', mu: 'Muscle Up|Bar Muscle Up', 'mu-anillas': 'Ring Muscle Up',
  sent: 'Squat (Bodyweight)|Bodyweight Squat|Air Squat', zancada: 'Reverse Lunge|Lunge', bulgara: 'Bulgarian Split Squat', 'pistol-caja': 'Box Pistol Squat', pistol: 'Pistol Squat', camaron: 'Shrimp Squat',
  puente: 'Glute Bridge', 'puente-una': 'Single Leg Glute Bridge', 'curl-toalla': 'Sliding Leg Curl', 'nordico-neg': 'Negative Nordic Curl', nordico: 'Nordic Hamstrings Curls|Nordic Curl',
  hollow: 'Hollow Body Hold|Hollow Hold', 'rodillas-colgado': 'Hanging Knee Raise', 'lsit-tuck': 'Tuck L-Sit', 'piernas-colgado': 'Hanging Leg Raise', lsit: 'L-Sit Hold|L Sit', 'pies-barra': 'Toes To Bar', dragon: 'Dragon Flag',
  'back-aleman': 'German Hang', 'back-tuck': 'Tuck Back Lever', 'back-tuck-adv': 'Advanced Tuck Back Lever', 'back-straddle': 'Straddle Back Lever', 'back-full': 'Back Lever',
  'bandera-soporte': 'Human Flag Support Hold', 'bandera-tuck': 'Tuck Human Flag', 'bandera-tuck-adv': 'One Leg Human Flag', 'bandera-straddle': 'Straddle Human Flag', 'bandera-full': 'Human Flag',
  banca: 'Bench Press (Barbell)', militar: 'Overhead Press (Barbell)|Shoulder Press (Barbell)|Standing Military Press (Barbell)', lateral: 'Lateral Raise (Dumbbell)', 'triceps-polea': 'Triceps Pushdown|Triceps Rope Pushdown|Triceps Extension (Cable)', jalon: 'Lat Pulldown (Cable)', 'remo-polea': 'Seated Cable Row - V Grip (Cable)|Seated Row (Cable)|Seated Cable Row', 'face-pull': 'Face Pull|Face Pull (Cable)', curl: 'Bicep Curl (Barbell)', 'sentadilla-barra': 'Squat (Barbell)|Full Squat', rumano: 'Romanian Deadlift (Barbell)', talones: 'Standing Calf Raise (Machine)|Calf Raise (Machine)|Standing Calf Raise',
};

export const TIPOS = { empuje: 'Empuje', tiron: 'Tirón', pierna: 'Pierna', core: 'Abdomen', movilidad: 'Movilidad', cardio: 'Cardio' };
export const ZONAS = { muneca: 'Muñeca', codo: 'Codo', hombro: 'Hombro', lumbar: 'Espalda baja', rodilla: 'Rodilla' };
export const EQUIPO = { barra: 'Barra', paralelas: 'Paralelas', anillas: 'Anillas', bandas: 'Bandas', mancuernas: 'Mancuernas', banco: 'Banco o cajón', gimnasio: 'Máquinas y pesas' };
export const LUGARES = { casa: 'Casa', parque: 'Parque', gimnasio: 'Gimnasio' };
export const EQUIPO_DE = { casa: [], parque: ['barra', 'paralelas'], gimnasio: ['gimnasio', 'barra', 'paralelas', 'mancuernas', 'banco'] };

// Índice plano por id. peso: se anotan kilos externos; lastre: kilos sumados (o restados) al peso corporal.
export const EJ = {};
for (const [fam, f] of Object.entries(FAMILIAS)) f.pasos.forEach((p, i) => {
  EJ[p[0]] = { id: p[0], nombre: p[1], unidad: p[2], min: p[3], max: p[4], tecnica: p[5], error: p[6], fam, paso: i, musculos: f.musculos, tipo: f.tipo, carga: f.carga, pose: f.pose, habilidad: !!f.habilidad, en: EN[p[0]] };
});
for (const g of GIMNASIO) EJ[g[0]] = { id: g[0], nombre: g[1], musculos: g[2], min: g[3], max: g[4], tecnica: g[5], error: g[6], tipo: g[7], carga: g[8], unidad: 'r', peso: true, equipo: 'gimnasio', ref: REF[g[0]], pose: POSE_GIMNASIO[g[0]], en: EN[g[0]] };
for (const { kg, ...e } of CATALOGO) EJ[e.id] = { ...e, peso: kg };

// Poses propias de algunos escalones
Object.assign(EJ.pica, { pose: 'pica' }); Object.assign(EJ['pica-elevada'], { pose: 'pica' });
Object.assign(EJ.colgado, { pose: 'colgado' }); Object.assign(EJ.sent, { pose: 'sentadilla' });
for (const id of ['zancada', 'bulgara']) EJ[id].pose = 'zancada';
for (const id of ['nordico', 'nordico-neg']) EJ[id].pose = 'nordico';
for (const id of ['rodillas-colgado', 'piernas-colgado', 'pies-barra']) EJ[id].pose = 'colgado';
EJ.hollow.pose = 'abdomen'; EJ.dragon.pose = 'dragon';

// Se hacen con el peso del cuerpo más (o menos) unos kilos. parte: cuánto del cuerpo se mueve; como: escala con la que se puntúan
const cargan = { flex: 0.64 };
for (const e of Object.values(EJ)) if (e.unidad === 'r' && (e.fam === 'dominada' || e.fam === 'fondo')) e.lastre = { parte: 1, como: e.id };
for (const [id, como] of [['dom-lastre', 'dom'], ['fondo-lastre', 'fondo'], ['flex-lastre', 'flex']]) Object.assign(EJ[id], { peso: false, ref: undefined, lastre: { parte: cargan[como] || 1, como } });
for (const [id, como] of [['dom-asistida-maquina', 'dom'], ['fondo-asistido-maquina', 'fondo']]) EJ[id].lastre = { parte: 1, como, ayuda: true };

// Ejercicios creados por la persona
export function sumarPropios(lista = []) {
  for (const id of Object.keys(EJ)) if (EJ[id].propio) delete EJ[id];
  for (const e of lista) EJ[e.id] = { tecnica: '', error: '', carga: [], pose: { empuje: 'flexion', tiron: 'remo', pierna: 'sentadilla', core: 'plancha', movilidad: 'estirar', cardio: 'correr' }[e.tipo], ...e, propio: true };
}

// Equipo que pide cada ejercicio (sirve cualquiera de la lista); null: se hace sin nada
const NECESITA = {
  dominada: ['barra', 'anillas'], remo: ['barra', 'anillas'], front: ['barra', 'anillas'], back: ['anillas', 'barra'], bandera: ['barra'], muscleup: ['barra'], fondo: ['paralelas'],
  'dom-banda': ['bandas'], 'mu-banda': ['bandas'], 'fondo-anillas': ['anillas'], 'mu-anillas': ['anillas'], 'fondo-recta': ['barra'], 'fondo-coreano': ['barra'],
  'rodillas-colgado': ['barra'], 'piernas-colgado': ['barra'], 'pies-barra': ['barra'],
};
export const necesita = (e) => (e.equipo ? [e.equipo] : NECESITA[e.id] || NECESITA[e.fam] || null);
