// Los textos de las notificaciones. Cada tipo tiene grupos por racha: la llave es desde cuántos días aplica (en «hito», el hito).
// {n} es el número de días, {dias} es «1 día» o «12 días» y {horas} son las horas que quedan del día. Cada par es [título, cuerpo].
// Reglas: título hasta 40 caracteres y cuerpo hasta 110 ya rellenos; sin emojis, sin insultos, nada sobre el cuerpo ni datos inventados.
export const HITOS = [3, 7, 14, 30, 50, 100, 200, 365];

export const FRASES = {
  entreno: {
    0: [
      ['Día {n}. Aquí empieza.', 'Toda campaña arranca con una primera orden. Esta es la tuya.'],
      ['{dias} en el marcador', 'El rango no se regala. Gánate el primero hoy.'],
      ['Marcador en {n}', 'La forja está encendida. Entra y da el primer golpe.'],
      ['Recluta, día {n}', 'Nadie nace veterano. Preséntate en la barra.'],
      ['De {n} a 1', 'Un entreno separa querer de haber empezado. Ve.'],
    ],
    1: [
      ['Día {n}. La barra te espera.', 'La disciplina se forja temprano. Entra y cumple.'],
      ['{dias} de hierro', 'La racha es joven. Dale otro golpe de martillo.'],
      ['Orden del día {n}', 'Calienta, ejecuta y vuelve con la misión cumplida.'],
      ['Llevas {dias}', 'Los rangos altos empezaron justo aquí. Sigue marchando.'],
      ['Día {n} de campaña', 'Hoy se entrena. No se negocia con el primer paso atrás.'],
    ],
    7: [
      ['Día {n}. A formar.', 'Ya no eres recluta. Entrena como quien cuida su rango.'],
      ['{dias} de hierro', 'Lo que forjaste pide otro golpe. Es tu hora.'],
      ['El hierro llama, día {n}', 'Tienes tus {dias} detrás. Súmales uno con trabajo.'],
      ['Guardia del día {n}', 'Un soldado constante no espera ganas. Entra.'],
      ['Llevas {dias} en pie', 'La disciplina ya tiene forma. Afílala hoy.'],
    ],
    30: [
      ['Día {n}. Veterano, a la barra.', 'Sabes lo que toca. Hazlo limpio y con mando.'],
      ['{dias} de campaña', 'Esto ya no es un impulso. Es tu código. Cúmplelo.'],
      ['Rango de hierro: día {n}', 'Tus {dias} hablan por ti. Que hoy también.'],
      ['El frente te espera, día {n}', 'La constancia manda más que las ganas. A entrenar.'],
      ['Llevas {dias} sin ceder', 'Otra jornada, otra muesca en el acero.'],
    ],
    100: [
      ['Día {n}. Comandante.', 'La tropa que llevas dentro obedece. Da la orden y entrena.'],
      ['{dias} de guerra ganada', 'Pocas cosas se defienden así. Hoy se defiende entrenando.'],
      ['Leyenda en curso: día {n}', 'Lo grande se sostiene con lo de hoy. A la barra.'],
      ['Tus {dias} exigen mando', 'No hay relevo para esta guardia. Es tuya.'],
      ['Día {n} de acero', 'El hierro ya te conoce. No lo hagas esperar.'],
    ],
  },
  insistencia: {
    0: [
      ['Sigues en {n}', 'La primera victoria está a un entreno de distancia. Tómala.'],
      ['{dias}. Eso cambia hoy.', 'Aplazar no forja nada. Levántate y empieza.'],
      ['El marcador dice {n}', 'Corto y bien hecho también cuenta. Ve por el primero.'],
      ['Día {n}, segunda orden', 'La barra sigue ahí. Todavía es tu jornada.'],
    ],
    1: [
      ['Aún falta el entreno', 'Tu racha de {dias} quiere otro golpe hoy. No la dejes fría.'],
      ['Día {n}, segunda llamada', 'El plan sigue en pie. Cúmplelo antes de que se cierre el día.'],
      ['{dias} no crecen solos', 'Entra, haz lo tuyo y cierra la jornada.'],
      ['La orden sigue abierta', 'Llevas {dias}. Quien termina lo que empieza sube de rango.'],
    ],
    7: [
      ['{dias} esperan respuesta', 'El entreno de hoy sigue pendiente. Ve y ciérralo.'],
      ['Día {n}. No bajes la guardia.', 'Lo que más cuesta es arrancar. Arranca ya.'],
      ['Falta tu firma de hoy', 'Tus {dias} se construyeron cumpliendo. Cumple otra vez.'],
      ['Segunda llamada, día {n}', 'La disciplina no discute la hora. Entra.'],
    ],
    30: [
      ['Veterano, falta hoy', 'Tus {dias} no se ganaron aplazando. A la barra.'],
      ['Día {n} sin cerrar', 'El hierro sigue esperando. Dale lo suyo.'],
      ['Tu guardia sigue abierta', '{dias} de constancia piden que termines la jornada.'],
      ['La campaña no para en {n}', 'Queda la batalla de hoy. Pelea y descansa ganando.'],
    ],
    100: [
      ['Comandante, falta hoy', '{dias} de mando. Da la orden y entrena.'],
      ['Día {n} todavía abierto', 'Lo que levantaste merece cierre. Ve por él.'],
      ['{dias} te miran', 'No es por un número: es tu palabra. Cúmplela hoy.'],
      ['El acero espera, día {n}', 'Un golpe más al yunque antes de cerrar el día.'],
    ],
  },
  riesgo: {
    1: [
      ['Racha en riesgo: {dias}', 'Hoy es el último día para sostenerla. Un entreno basta.'],
      ['No apagues la forja', 'Tu racha de {dias} cae si hoy no entrenas.'],
      ['Defiende tu racha de {dias}', 'Quedan {horas} del día. Entra y asegúrala.'],
      ['Alerta en el frente', 'Llevas {dias}. Hoy se sostienen o se pierden.'],
    ],
    7: [
      ['{dias} de hierro', 'No los entierres hoy. Un entreno los mantiene en pie.'],
      ['Tus {dias} están en la línea', 'Hoy se deciden. Ve a la barra y defiéndelos.'],
      ['Racha en riesgo: {dias}', 'Quedan {horas}. Lo forjado se defiende entrenando.'],
      ['La muralla cruje, día {n}', 'Sostén tus {dias} con un entreno antes de medianoche.'],
    ],
    30: [
      ['{dias} en peligro', 'Un veterano no entrega su rango sin pelear. Entrena hoy.'],
      ['El estandarte tiembla', 'Tus {dias} caen a medianoche si no entrenas.'],
      ['Defiende el día {n}', 'Quedan {horas}. Haz lo necesario y conserva lo tuyo.'],
      ['Racha en riesgo: {dias}', 'Campañas así no se abandonan. A la barra.'],
    ],
    100: [
      ['{dias} contra la pared', 'Esto se levantó jornada a jornada. Hoy te toca defenderlo.'],
      ['Comandante: {dias} en juego', 'Quedan {horas}. Un entreno y el estandarte sigue arriba.'],
      ['La fortaleza pide guardia', 'Tus {dias} terminan hoy si no entrenas. No la dejes sola.'],
      ['Racha en riesgo: {dias}', 'Llegaste lejos. Entra y que siga contando.'],
    ],
  },
  ultima: {
    1: [
      ['Última llamada', 'Quedan {horas}. Tu racha de {dias} depende de este entreno.'],
      ['Quedan {horas}', 'Salva tu racha de {dias}. Corto y bien hecho sirve.'],
      ['Ahora o desde cero', 'Llevas {dias}. A medianoche se apaga si no entrenas.'],
    ],
    7: [
      ['Quedan {horas}', 'Defiende tus {dias}.'],
      ['Última llamada: {dias}', 'No habrá otro aviso hoy. Entra y cierra la jornada.'],
      ['Las puertas se cierran', 'Tus {dias} necesitan un entreno en las próximas {horas}.'],
    ],
    30: [
      ['Quedan {horas}', 'Defiende tus {dias}. El resto puede esperar.'],
      ['Última línea: {dias}', 'Es el momento de los que no sueltan. Entrena ya.'],
      ['El estandarte, día {n}', 'Levántalo en las próximas {horas} o cae.'],
    ],
    100: [
      ['Quedan {horas}', '{dias} de guerra no se entregan en la última noche.'],
      ['Última llamada, comandante', 'Tus {dias} esperan la orden. Dala ya.'],
      ['La última guardia: {dias}', 'Un entreno antes de medianoche y la leyenda sigue.'],
    ],
  },
  perdida: {
    1: [
      ['Se rompió en {n}', 'Los fuertes vuelven a empezar. Tu próximo día 1 está listo.'],
      ['Caída en {n}', 'Perder una batalla no es perder la guerra. Vuelve a la barra.'],
      ['La racha paró en {dias}', 'El hierro no guarda rencor. Entra y enciende otra.'],
    ],
    7: [
      ['Se rompió en {n}', 'Los fuertes vuelven a empezar.'],
      ['{dias} no se borran', 'El trabajo se hizo. La próxima racha arranca con uno.'],
      ['Cayó el estandarte en {n}', 'Recógelo. Un entreno abre la siguiente campaña.'],
    ],
    30: [
      ['Se rompió en {n}', 'Lo que forjaste una vez lo puedes forjar otra vez. Vuelve.'],
      ['{dias}: marca a vencer', 'Ya sabes el camino. Vuelve y pasa esa cifra.'],
      ['Retirada en el día {n}', 'Un veterano se reagrupa y regresa. Te toca regresar.'],
    ],
    100: [
      ['Se rompió en {n}', 'Una campaña así no se olvida. Abre la siguiente cuando entres.'],
      ['{dias} de historia', 'Eso ya es tuyo. El próximo capítulo empieza con un entreno.'],
      ['El comandante regresa', 'La racha paró en {n}. El mando sigue siendo tuyo.'],
    ],
  },
  hito: {
    3: [
      ['{dias}. Primera muesca.', 'La disciplina ya dejó marca en el acero. Sigue.'],
      ['Hito: {dias}', 'Dejaste de intentarlo y empezaste a hacerlo.'],
    ],
    7: [
      ['{dias}. Rango de soldado.', 'Una semana en pie. Así se forma un hábito de hierro.'],
      ['Hito: {dias}', 'La primera semana es tuya. A defenderla.'],
    ],
    14: [
      ['{dias}. Sargento.', 'Dos semanas cumpliendo. Ya marcas el paso.'],
      ['Hito: {dias}', 'La línea aguantó. Lo tuyo va en serio.'],
    ],
    30: [
      ['{dias}. Veterano.', 'Un mes de campaña. Ese rango se ganó a pulso.'],
      ['Hito: {dias}', 'Treinta quedaron atrás. El hierro ya te reconoce.'],
    ],
    50: [
      ['{dias}. Capitán.', 'Cincuenta superados. Mandas sobre tus excusas.'],
      ['Hito: {dias}', 'Media centena en pie. Que se note en la próxima.'],
    ],
    100: [
      ['{dias}. Comandante.', 'Tres cifras. Pocas órdenes te cuestan tanto y las cumpliste.'],
      ['Hito: {dias}', 'La centena cayó. Esto ya es carácter.'],
    ],
    200: [
      ['{dias}. General.', 'Dos centenas de disciplina. El estandarte está alto.'],
      ['Hito: {dias}', 'Sostuviste lo que muchos solo anuncian. Sigue.'],
    ],
    365: [
      ['{dias}. Leyenda.', 'Un año entero de guardia. Te ganaste el nombre.'],
      ['Hito: {dias}', 'Un año forjando. Hoy se saluda, mañana se sigue.'],
    ],
  },
  tras: {
    1: [
      ['Misión cumplida. Día {n}', 'Golpe dado. Recupérate y vuelve cuando toque.'],
      ['{dias} en el marcador', 'Hoy cumpliste. Así se empieza a subir de rango.'],
      ['Orden ejecutada', 'Llevas {dias}. La forja queda caliente.'],
    ],
    7: [
      ['Jornada ganada: día {n}', 'Cumpliste la guardia. Descansa como se debe.'],
      ['{dias} de hierro', 'Uno más al acero. Buen trabajo, soldado.'],
      ['El frente aguanta', 'Llevas {dias}. Nada quedó pendiente hoy.'],
    ],
    30: [
      ['Así pelea un veterano', 'Día {n} asegurado. A recuperar fuerzas.'],
      ['{dias} y contando', 'Otra muesca. La constancia sigue al mando.'],
      ['Guardia entregada', 'Tus {dias} siguen en pie gracias a hoy.'],
    ],
    100: [
      ['Comandante, cumplido', 'Día {n} en el registro. El estandarte sigue arriba.'],
      ['{dias} de acero', 'Hoy también mandó la disciplina.'],
      ['La leyenda suma', 'Llevas {dias}. Descansa: te lo ganaste.'],
    ],
  },
  comida: {
    0: [
      ['Parte del día {n}', 'Falta anotar la comida. Un buen mando conoce sus provisiones.'],
      ['Intendencia, día {n}', 'No has registrado comidas hoy. Anótalas en un minuto.'],
      ['Racha: {dias}', 'Antes de cerrar la jornada, anota lo que comiste.'],
      ['Informe pendiente', 'Llevas {dias} de racha y hoy no hay comidas anotadas.'],
      ['Las provisiones, día {n}', 'La disciplina también se escribe. Registra tu comida.'],
      ['Bitácora de campaña', 'Racha: {dias}. Falta el registro de comida de hoy.'],
    ],
  },
};

const conDias = (n) => `${n} ${n === 1 ? 'día' : 'días'}`;
export const rellenar = (frase, n, horas = 2) => frase.replaceAll('{dias}', conDias(n)).replaceAll('{n}', String(n)).replaceAll('{horas}', `${horas} horas`);

// El grupo que corresponde a esa racha: el de llave más alta que no la pase
export const grupoDe = (tipo, n) => Object.keys(FRASES[tipo]).map(Number).sort((a, b) => b - a).find((desde) => n >= desde) ?? Number(Object.keys(FRASES[tipo])[0]);

// Saca una frase sin repetir hasta haber usado todas las del grupo. Anota en usadas cuáles van
export function elegir(tipo, grupo, usadas, azar = Math.random) {
  const lista = FRASES[tipo][grupo], clave = `${tipo}.${grupo}`;
  let van = usadas[clave] || [], libres = lista.map((_, i) => i).filter((i) => !van.includes(i));
  if (!libres.length) {
    const ultima = van.at(-1);
    van = [];
    libres = lista.map((_, i) => i).filter((i) => i !== ultima || lista.length === 1);
  }
  const i = libres[Math.floor(azar() * libres.length)];
  usadas[clave] = [...van, i];
  return lista[i];
}
