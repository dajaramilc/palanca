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
- `NVIDIA_API_KEY` (opcional): créala en [build.nvidia.com](https://build.nvidia.com). El coach, los ajustes y la comida la usan cuando Gemini no responde. Para publicarla: `npx wrangler secret put NVIDIA_API_KEY`.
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
| El coach no responde | Falta la llave, no es válida o no hay internet. | Revisa `GEMINI_API_KEY`. |
| «Se acabó el cupo gratuito de Gemini» | Límite del nivel gratuito. | Espera un minuto. Si sigue, vuelve al día siguiente. |
| La cámara no abre en el teléfono | La página no usa HTTPS o negaste el permiso. | Usa el túnel o la app publicada y revisa el permiso en los ajustes del navegador. |
| La pantalla se apaga durante el entreno | El navegador no permite mantenerla encendida, o la página no usa HTTPS. | Usa HTTPS y, si sigue, sube el tiempo de bloqueo del teléfono. |
| Veo la versión vieja | El service worker muestra lo guardado. | Cierra la app del todo y ábrela dos veces. Si cambiaste `public/`, sube `CACHE` en `public/sw.js`. |
| Mis datos no aparecen | Cambió la dirección, el navegador, o instalaste la app después de registrar. | Vuelve a donde los registraste, haz la copia y restáurala en la nueva. |
