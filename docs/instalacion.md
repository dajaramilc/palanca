# Guía de instalación

[English](install.md) · [Volver al README](../README.es.md)

Vas a correr Palanca en tu computador, abrirla en tu teléfono y, si quieres, publicarla en tu cuenta de Cloudflare. Los comandos se escriben en una terminal: «Terminal» en Linux y macOS, «PowerShell» en Windows.

## 1. Requisitos

| Qué | Detalle |
|---|---|
| Sistema | Linux con glibc 2.35 o más reciente, macOS 13.5 o más reciente, o Windows 11. Son los que [admite Wrangler](https://developers.cloudflare.com/workers/wrangler/install-and-update/). |
| Node.js | 22.19 o más reciente. Trae `npm`. |
| Git | Para descargar y actualizar el proyecto. |
| Llave de Gemini | Opcional y gratis. Sin ella no funcionan el coach, el ajuste con IA ni el análisis del escaneo con IA. |
| Cuenta de Cloudflare | Solo para publicarla. El plan gratuito sirve. |

Instala Node.js desde [nodejs.org/es/download](https://nodejs.org/es/download) y Git desde [git-scm.com/downloads](https://git-scm.com/downloads). Cierra la terminal, ábrela de nuevo y comprueba:

```bash
node --version
git --version
```

Si usas [nvm](https://github.com/nvm-sh/nvm), dentro de la carpeta del proyecto `nvm install` toma la versión de `.nvmrc`.

## 2. Descargar e instalar

```bash
git clone https://github.com/dajaramilc/palanca.git
cd palanca
npm install
```

## 3. Crear `.dev.vars`

Este archivo guarda tus dos secretos en tu computador. Git lo ignora.

Linux y macOS:

```bash
cp .dev.vars.example .dev.vars
```

Windows (PowerShell):

```powershell
Copy-Item .dev.vars.example .dev.vars
```

Ábrelo con un editor de texto y cambia los dos valores:

```text
GEMINI_API_KEY=tu-llave
CODIGO=tu-codigo
```

- `GEMINI_API_KEY`: créala en [aistudio.google.com/apikey](https://aistudio.google.com/apikey).
- `NVIDIA_API_KEY` (opcional): créala en [build.nvidia.com](https://build.nvidia.com). El coach, los ajustes, la comida y el escaneo la usan cuando Gemini no responde. Para publicarla: `npx wrangler secret put NVIDIA_API_KEY`.
- `CODIGO`: invéntalo tú. Es la contraseña que evita que otros gasten tu cupo de IA. Usa solo minúsculas, números y guiones, porque la app pasa a minúsculas lo que escribes. Que sea largo y difícil de adivinar.

Si no quieres la IA, salta este paso.

## 4. Correrla y abrirla en el computador

```bash
npm run dev
```

Abre <http://localhost:8787>. Para activar el coach, entra a su sección y escribe tu `CODIGO`. Para detener el servidor presiona `Ctrl` + `C`.

## 5. Abrirla en el teléfono

Los navegadores solo dan la cámara, el funcionamiento sin internet y la pantalla siempre encendida en páginas seguras: HTTPS, o `localhost` en el mismo equipo. Una dirección como `http://192.168.1.20:8787` no cuenta.

### Opción recomendada: túnel temporal con HTTPS

Wrangler puede abrir un [Quick Tunnel de Cloudflare](https://developers.cloudflare.com/workers/local-development/local-dev-tunnels/), sin cuenta ni dominio:

```bash
npm run dev -- --tunnel
```

La terminal muestra una dirección que termina en `.trycloudflare.com`. Ábrela en el teléfono. Si el servidor ya está corriendo, presiona la tecla `t`.

Antes de usarlo:

- Cualquiera que tenga esa dirección puede entrar a tu servidor. Pon un `CODIGO` propio, no el del ejemplo, y no compartas la dirección.
- Cloudflare lo ofrece [para pruebas](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/do-more-with-tunnels/trycloudflare/), sin garantía de disponibilidad.
- La dirección cambia cada vez y deja de funcionar al detener el comando. Como los datos se guardan por dirección, lo que registres ahí no aparece en la siguiente. Para entrenar de verdad, publica la app (paso 6).

### Opción sin HTTPS: misma red Wi-Fi

Sirve para mirar las pantallas. La cámara, la instalación sin internet y la pantalla encendida no van a funcionar.

```bash
npm run dev -- --ip 0.0.0.0
```

Busca la IP de tu computador:

| Sistema | Comando |
|---|---|
| Linux | `hostname -I` |
| macOS | `ipconfig getifaddr en0` |
| Windows | `ipconfig` (línea «Dirección IPv4») |

En el teléfono, conectado a la misma red, abre `http://LA-IP:8787`. Si no carga, el firewall puede estar bloqueando el puerto:

- Windows: acepta el aviso del firewall para redes privadas.
- Fedora: `sudo firewall-cmd --add-port=8787/tcp` (se pierde al reiniciar).
- Ubuntu con ufw: `sudo ufw allow 8787/tcp` y, al terminar, `sudo ufw delete allow 8787/tcp`.

## 6. Publicarla en Cloudflare

1. Crea una [cuenta de Cloudflare](https://dash.cloudflare.com/sign-up) y verifica tu correo.
2. Autoriza a Wrangler. Se abre el navegador.

   ```bash
   npx wrangler login
   ```

3. Publica. La primera vez puede pedirte que elijas un subdominio `workers.dev`.

   ```bash
   npm run deploy
   ```

4. Sube los dos secretos. Cada comando te pide el valor; no lo escribas en la misma línea.

   ```bash
   npx wrangler secret put GEMINI_API_KEY
   npx wrangler secret put CODIGO
   ```

La dirección aparece al final de `npm run deploy` y tiene la forma `https://palanca.TU-SUBDOMINIO.workers.dev`. Si quieres otro nombre, cambia `name` en `wrangler.jsonc` antes de publicar.

## 7. Instalar en el teléfono

Usa la dirección publicada. Instala la app antes de empezar a registrar: la app instalada puede guardar sus datos aparte del navegador.

iPhone, con [Safari](https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/ios):

1. Abre la dirección.
2. Toca el botón de menú de la página y luego Compartir. Si tu barra de pestañas está abajo o arriba, toca directamente Compartir.
3. Elige «Agregar a inicio». Si no aparece, baja hasta «Editar acciones» y añádela.
4. Deja activado «Abrir como app web» y toca Agregar.

Android, con [Chrome](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid):

1. Abre la dirección.
2. Toca «Más» (los tres puntos), junto a la barra de direcciones.
3. Elige «Instalar y crear acceso directo» y luego «Instalar».

Los textos de los menús cambian un poco según la versión.

## Activar la IA con tu propia llave

El coach, el ajuste del entreno, la comida por foto o texto y la valoración del escaneo necesitan la API de un modelo de lenguaje (LLM). La llave va en el servidor de tu propia copia de Palanca, nunca en el teléfono. En app.palanca.workers.dev no se puede poner otra llave.

| API | Llave | Qué tener en cuenta |
|---|---|---|
| Gemini, de Google (sugerida) | [aistudio.google.com/apikey](https://aistudio.google.com/apikey) | Nivel gratuito con límites por día. Es la que mejor busca en los apuntes y los alimentos. |
| Claude, de Anthropic | [platform.claude.com](https://platform.claude.com/settings/keys) | Se paga por uso. La suscripción de Claude no es una llave. Si está, responde de primero; las otras quedan de respaldo. |
| NVIDIA | [build.nvidia.com](https://build.nvidia.com) | Acceso gratuito con límites. Sirve sola o como respaldo de Gemini. A veces no acepta fotos. |

1. Publica tu copia con los pasos [1 a 3](#1-requisitos) y [6](#6-publicarla-en-cloudflare) de esta guía.
2. Crea una de las tres llaves, o varias.
3. Guárdalas en Cloudflare. Cada comando te pide el valor; pon solo las que tengas:

   ```bash
   npx wrangler secret put GEMINI_API_KEY
   npx wrangler secret put NVIDIA_API_KEY
   npx wrangler secret put ANTHROPIC_API_KEY
   npx wrangler secret put CODIGO
   ```

   Con Claude se usa `claude-opus-5-6`. Para gastar menos, guarda también `CLAUDE_MODELO` con `claude-haiku-5-5`: cuesta mucho menos y responde con menos detalle. Opus 5.6 exige que Anthropic guarde lo enviado 30 días.

4. Abre tu copia, entra al Coach y escribe el `CODIGO` que inventaste.

No publiques las llaves ni las subas a GitHub. Lo que envías a la IA llega a Google, a Anthropic o a NVIDIA: lee sus condiciones antes de usar datos sensibles.

## Entrar con Google y copia automática

Es opcional. Sin configurarlo, la app no muestra nada de cuentas. Necesita la app publicada con su `CODIGO`.

1. Abre [Google Auth Platform › Clientes](https://console.developers.google.com/auth/clients), crea o elige un proyecto y completa la marca de la app si te lo pide. En «Público» elige externo y publícala para que entre cualquiera (solo se pide `openid email`), o deja la app en prueba y agrega a mano a quienes pueden entrar.
2. «Crear cliente», tipo «Aplicación web».
3. En «URI de redirección autorizados» escribe tu dirección seguida de `/api/cuenta/vuelta`, sin barra final:

   ```text
   https://palanca.TU-SUBDOMINIO.workers.dev/api/cuenta/vuelta
   ```

   Para probar en el computador agrega también `http://localhost:8787/api/cuenta/vuelta`. No hacen falta orígenes de JavaScript.
4. Copia el ID de cliente (termina en `.apps.googleusercontent.com`) en `GOOGLE_CLIENT_ID`, dentro de `vars` en `wrangler.jsonc`, y publica con `npm run deploy`. Es un dato público. El secreto del cliente no se usa: no lo copies.
5. En el teléfono, abre la app y toca «Continuar con Google» (o Perfil y ajustes, Cuenta). No pide código. Cada persona que entra tiene su copia y sus notificaciones aparte.
6. ¿Vas a compartir tu app? Guarda también `GEMINI_API_KEY_2` y `CODIGO_2` con `npx wrangler secret put`: quien escriba ese segundo código usa solo la segunda llave, no la tuya. Para más personas, usa los mismos nombres terminados en `_3`, `_4` y `_5`.
7. La IA gasta tu cupo, así que solo responde con el `CODIGO` (se escribe en el Coach) o en la cuenta principal: la primera que entra desde un teléfono donde el código ya está activado.

En un iPhone con la app instalada, Google se abre aparte y termina en una página con un número de 6 dígitos: ciérrala, vuelve a Palanca y escríbelo. Vale 5 minutos y 5 intentos. No se lo des a nadie: quien lo tenga junto con el enlace que usaste puede entrar a tu copia. Si llegaste a Google por un enlace que te mandaron, cierra la página.

Qué hace la copia:

- Se sube unos segundos después de guardar, al pasar la app a segundo plano y al volver internet. Se guardan las últimas 5 versiones.
- En un teléfono vacío se descarga sola. Si los dos lados cambiaron, se unen comparando con lo último que se copió: gana el lado que cambió, lo que borraste sigue borrado y, si los dos cambiaron lo mismo, gana lo más nuevo. La primera vez que se juntan dos teléfonos se suman los historiales.
- Con un entreno en marcha no se copia ni se descarga nada.
- Restaurar una versión o deshacer sube tal cual lo que quedó en ese teléfono.
- «Borrar la copia de la nube» deja la copia en pausa en todos tus teléfonos hasta que toques «Copiar ahora».
- Antes de reemplazar datos del teléfono guarda una copia local para deshacer.
- No incluye el código ni las fotos: para las fotos sigue usando Tus datos, Descargar copia.
- Si en un teléfono entra otra cuenta, la app no mezcla los datos: pide borrar los que hay antes de seguir.

## Notificaciones

En iPhone necesitan iOS 16.4 o más reciente y la app instalada en inicio (paso 7). También la app publicada con su `CODIGO`: con `npm run dev` no se instala el service worker y no llegan.

1. Abre Palanca desde el icono.
2. Entra a Perfil y ajustes, Coach, y escribe el código si no lo has hecho.
3. Entra a Notificaciones, toca «Activar notificaciones» y permite el aviso del teléfono.
4. Elige los días y la hora, y toca «Enviar una de prueba».

Hay tres avisos, cada uno con su interruptor: entreno, racha y comida (apagado al inicio; solo si no registraste nada ese día). La insistencia se elige: «Tranquilo» (1 aviso al día), «Firme» (hasta 2) o «Sin excusas» (hasta 4, el valor inicial: a tu hora, 2 horas después y, solo si ese día pierdes la racha, a las 20:00 y a las 21:30).

- En descanso, con la racha a salvo, no se insiste. Al entrenar o en pausa se calla. Entre las 22:00 y las 7:00 no se envía nada.
- Si la racha se rompe, llega un aviso a la mañana siguiente y otro a los 3 días; después, silencio hasta que vuelvas a entrenar.
- Al entrenar llega un aviso cuando cruzas un hito (3, 7, 14, 30, 50, 100, 200 o 365 días), o un cierre que reemplaza el recordatorio que ya había salido.
- Los textos están en `src/frases.js`.

El teléfono pone al día al servidor cuando abres la app y cuando guardas algo; si registras sin internet, puede llegarte un aviso que ya no hacía falta. Las pausas programadas se mandan de una vez (hasta 10): se respetan aunque no abras la app. Con dos teléfonos, el que tenga datos más viejos no atrasa los avisos del otro.

No hay que crear nada en Cloudflare ni más secretos: `npm run deploy` crea el Durable Object (entra en el plan gratuito), y él genera sus propias claves VAPID la primera vez.

## 8. Actualizar

Haz primero una copia de tus datos desde la app. Luego:

```bash
git pull
npm install
npm test
npm run deploy
```

Abre la app, ciérrala y ábrela otra vez: la versión guardada se muestra primero y la nueva se descarga por detrás.

`npm run indexar` solo hace falta si cambiaste los apuntes de `rag/`. Necesita la llave en `.dev.vars`; sin ella guarda el índice sin vectores.

## Problemas comunes

| Problema | Causa | Solución |
|---|---|---|
| `node` o `npm` «no se reconoce» o `command not found` | Node.js no está instalado o la terminal es anterior a la instalación. | Instálalo y abre una terminal nueva. |
| PowerShell dice que la ejecución de scripts está deshabilitada | La política de Windows bloquea `npm.ps1`. | Usa «Símbolo del sistema», o ejecuta `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` en PowerShell. |
| Error de `engine` o Wrangler no arranca | Node.js anterior a 22.19, o un sistema no admitido. | Actualiza Node.js y revisa la tabla de requisitos. |
| `Address already in use` | Otro programa usa el puerto 8787. | Cierra el otro, o corre `npm run dev -- --port 8788`. |
| «El código de acceso no coincide» | El código escrito no es igual a `CODIGO`, falta el secreto en Cloudflare o tiene mayúsculas. | Usa minúsculas. En local, reinicia `npm run dev` tras editar `.dev.vars`. Publicada, repite `npx wrangler secret put CODIGO`. |
| El coach no responde | Falta la llave, no es válida o no hay internet. | Revisa la llave que pusiste (`GEMINI_API_KEY`, `ANTHROPIC_API_KEY` o `NVIDIA_API_KEY`). |
| «Se acabó el cupo de la IA» | Límite de la API que usas. | Espera un minuto. Si sigue, vuelve al día siguiente. |
| No llegan las notificaciones | La app no está instalada, el permiso está apagado o el iPhone está en un modo de concentración. | En Ajustes del iPhone, Notificaciones, Palanca, permítelas. Luego «Enviar una de prueba»; si falla, desactiva y vuelve a activar. |
| La cámara no abre en el teléfono | La página no usa HTTPS o negaste el permiso. | Usa el túnel o la app publicada y revisa el permiso en los ajustes del navegador. |
| La pantalla se apaga durante el entreno | El navegador no permite mantenerla encendida, o la página no usa HTTPS. | Usa HTTPS y, si sigue, sube el tiempo de bloqueo del teléfono. |
| Veo la versión vieja | El service worker muestra lo guardado. | Cierra la app del todo y ábrela dos veces. Si cambiaste `public/`, sube `CACHE` en `public/sw.js`. |
| Mis datos no aparecen | Cambió la dirección, el navegador, o instalaste la app después de registrar. | Vuelve a donde los registraste, haz la copia y restáurala en la nueva. |
