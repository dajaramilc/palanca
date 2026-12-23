# Installation guide

[Español](instalacion.md) · [Back to the README](../README.md)

You will run Palanca on your computer, open it on your phone and, if you want, publish it to your Cloudflare account. Commands go in a terminal: "Terminal" on Linux and macOS, "PowerShell" on Windows. The app interface is in Spanish.

## 1. Requirements

| What | Detail |
|---|---|
| System | Linux with glibc 2.35 or newer, macOS 13.5 or newer, or Windows 11. These are the ones [Wrangler supports](https://developers.cloudflare.com/workers/wrangler/install-and-update/). |
| Node.js | 22.19 or newer. It includes `npm`. |
| Git | To download and update the project. |
| Gemini key | Optional and free. Without it the coach, AI workout adjustment and AI scan analysis do not work. |
| Cloudflare account | Only to publish it. The free plan is enough. |

Install Node.js from [nodejs.org/en/download](https://nodejs.org/en/download) and Git from [git-scm.com/downloads](https://git-scm.com/downloads). Close the terminal, open it again and check:

```bash
node --version
git --version
```

If you use [nvm](https://github.com/nvm-sh/nvm), running `nvm install` inside the project folder picks the version in `.nvmrc`.

## 2. Download and install

```bash
git clone https://github.com/dajaramilc/palanca.git
cd palanca
npm install
```

## 3. Create `.dev.vars`

This file keeps your two secrets on your computer. Git ignores it.

Linux and macOS:

```bash
cp .dev.vars.example .dev.vars
```

Windows (PowerShell):

```powershell
Copy-Item .dev.vars.example .dev.vars
```

Open it in a text editor and change both values:

```text
GEMINI_API_KEY=your-key
CODIGO=your-code
```

- `GEMINI_API_KEY`: create it at [aistudio.google.com/apikey](https://aistudio.google.com/apikey).
- `NVIDIA_API_KEY` (optional): create it at [build.nvidia.com](https://build.nvidia.com). The coach, workout adjustments, food logging and the body scan use it when Gemini does not respond. To publish it: `npx wrangler secret put NVIDIA_API_KEY`.
- `CODIGO`: make it up. It is the password that stops others from spending your AI quota. Use only lowercase letters, numbers and hyphens, because the app lowercases what you type. Make it long and hard to guess.

If you do not want the AI features, skip this step.

## 4. Run it and open it on the computer

```bash
npm run dev
```

Open <http://localhost:8787>. To turn on the coach, go to the "Coach" section and type your `CODIGO`. Press `Ctrl` + `C` to stop the server.

## 5. Open it on your phone

Browsers only allow the camera, offline use and keeping the screen on for secure pages: HTTPS, or `localhost` on the same machine. An address like `http://192.168.1.20:8787` does not count.

### Recommended: a temporary HTTPS tunnel

Wrangler can open a [Cloudflare Quick Tunnel](https://developers.cloudflare.com/workers/local-development/local-dev-tunnels/), with no account or domain:

```bash
npm run dev -- --tunnel
```

The terminal prints an address ending in `.trycloudflare.com`. Open it on your phone. If the server is already running, press `t`.

Before you use it:

- Anyone with that address can reach your server. Set your own `CODIGO`, not the example one, and do not share the address.
- Cloudflare offers it [for testing](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/do-more-with-tunnels/trycloudflare/), with no uptime guarantee.
- The address changes every time and stops working when you stop the command. Data is stored per address, so what you log there will not show up in the next one. To train for real, publish the app (step 6).

### Without HTTPS: same Wi-Fi network

Good enough to look at the screens. Camera, offline use and keeping the screen on will not work.

```bash
npm run dev -- --ip 0.0.0.0
```

Find your computer's IP:

| System | Command |
|---|---|
| Linux | `hostname -I` |
| macOS | `ipconfig getifaddr en0` |
| Windows | `ipconfig` ("IPv4 Address" line) |

On the phone, on the same network, open `http://THE-IP:8787`. If it does not load, a firewall may be blocking the port:

- Windows: accept the firewall prompt for private networks.
- Fedora: `sudo firewall-cmd --add-port=8787/tcp` (lost on reboot).
- Ubuntu with ufw: `sudo ufw allow 8787/tcp`, and `sudo ufw delete allow 8787/tcp` when done.

## 6. Publish to Cloudflare

1. Create a [Cloudflare account](https://dash.cloudflare.com/sign-up) and verify your email.
2. Authorize Wrangler. Your browser opens.

   ```bash
   npx wrangler login
   ```

3. Publish. The first time it may ask you to pick a `workers.dev` subdomain.

   ```bash
   npm run deploy
   ```

4. Upload both secrets. Each command asks for the value; do not type it on the same line.

   ```bash
   npx wrangler secret put GEMINI_API_KEY
   npx wrangler secret put CODIGO
   ```

The address is printed at the end of `npm run deploy` and looks like `https://palanca.YOUR-SUBDOMAIN.workers.dev`. For another name, change `name` in `wrangler.jsonc` before publishing.

## 7. Install on your phone

Use the published address. Install the app before you start logging: the installed app may keep its data separate from the browser.

iPhone, with [Safari](https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/ios):

1. Open the address.
2. Tap the page menu button, then Share. If your tab bar is at the bottom or top, tap Share directly.
3. Choose "Add to Home Screen". If it is missing, scroll to "Edit Actions" and add it.
4. Leave "Open as Web App" on and tap Add.

Android, with [Chrome](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid):

1. Open the address.
2. Tap "More" (the three dots) next to the address bar.
3. Choose "Install and create shortcut", then "Install".

Menu labels vary a little between versions.

## Turn on AI with your own key

The coach, workout adjustments, food by photo or text and the scan assessment need a language model (LLM) API. The key lives on the server of your own copy of Palanca, never on the phone. You cannot add another key on app.palanca.workers.dev.

| API | Key | Notes |
|---|---|---|
| Google Gemini (suggested) | [aistudio.google.com/apikey](https://aistudio.google.com/apikey) | Free tier with daily limits. Best at searching the notes and the food list. |
| Claude, by Anthropic | [platform.claude.com](https://platform.claude.com/settings/keys) | Pay per use. A Claude subscription is not a key. When set, it answers first and the others are fallbacks. |
| NVIDIA | [build.nvidia.com](https://build.nvidia.com) | Free access with limits. Works alone or as a fallback for Gemini. It sometimes rejects photos. |

1. Publish your copy with steps [1 to 3](#1-requirements) and [6](#6-publish-to-cloudflare) of this guide.
2. Create one of the keys, or both.
3. Store them in Cloudflare. Each command asks for the value; set only the ones you have:

   ```bash
   npx wrangler secret put GEMINI_API_KEY
   npx wrangler secret put NVIDIA_API_KEY
   npx wrangler secret put ANTHROPIC_API_KEY
   npx wrangler secret put CODIGO
   ```

4. Open your copy, go to the Coach and type the `CODIGO` you made up.

With Claude the model is `claude-opus-5-6`. To spend less, also set `CLAUDE_MODELO` to `claude-haiku-5-5`. Opus 5.6 requires Anthropic to retain what you send for 30 days.

Do not publish the keys or push them to GitHub. What you send to the AI reaches Google, Anthropic or NVIDIA: read their terms before using sensitive data.

## Sign in with Google and automatic backup

Optional. Without it the app shows nothing about accounts. It needs the published app with its `CODIGO`.

1. Open [Google Auth Platform › Clients](https://console.developers.google.com/auth/clients), create or pick a project and fill in the app branding if asked. Under Audience choose External and publish it so anyone can sign in (only `openid email` is requested), or leave it in testing and add by hand who can sign in.
2. Create client, type Web application.
3. Under Authorized redirect URIs enter your address followed by `/api/cuenta/vuelta`, with no trailing slash:

   ```text
   https://palanca.YOUR-SUBDOMAIN.workers.dev/api/cuenta/vuelta
   ```

   To test on your computer also add `http://localhost:8787/api/cuenta/vuelta`. No JavaScript origins are needed.
4. Put the client ID (ends in `.apps.googleusercontent.com`) in `GOOGLE_CLIENT_ID`, under `vars` in `wrangler.jsonc`, then `npm run deploy`. It is public. The client secret is not used: do not copy it.
5. On the phone, open the app and tap «Continuar con Google» (or Perfil y ajustes, Cuenta). No code is needed. Each person who signs in gets a separate backup and separate notifications.
6. Sharing your app? Also set `GEMINI_API_KEY_2` and `CODIGO_2` with `npx wrangler secret put`: whoever types that second code uses only the second key, not yours. For more people, use the same names ending in `_3`, `_4` and `_5`.
7. AI spends your quota, so it only answers with the `CODIGO` (typed in the Coach) or on the main account: the first one to sign in from a phone where the code is already active.

On an iPhone with the installed app, Google opens on top and ends on a page with a 6-digit number: close it, go back to Palanca and type it. It lasts 5 minutes and 5 attempts. Give it to nobody: whoever has it, plus the link you used, can reach your backup. If you got to Google through a link someone sent you, close the page.

What the backup does:

- It uploads a few seconds after saving, when the app goes to the background and when the network returns. The last 5 versions are kept.
- An empty phone downloads it automatically. If both sides changed, they are merged against what was last copied: the side that changed wins, what you deleted stays deleted and, if both changed the same thing, the newest wins. The first time two phones meet, histories are added up.
- Nothing is uploaded or downloaded while a workout is running.
- Restoring a version, or undoing, uploads what that phone ends up with, as is.
- «Borrar la copia de la nube» (delete the cloud backup) pauses the backup on all your phones until you tap «Copiar ahora».
- Before replacing data on the phone it keeps a local copy so you can undo.
- It never includes the code or photos: for photos keep using Tus datos, Descargar copia.
- If a different account signs in on a phone, the app does not mix data: it asks to erase what is there first.

## Notifications

On iPhone they need iOS 16.4 or newer and the app installed on the Home Screen (step 7). They also need the published app with its `CODIGO`: `npm run dev` does not install the service worker, so nothing arrives.

1. Open Palanca from its icon.
2. Go to Perfil y ajustes, Coach, and enter the code if you have not yet.
3. Go to Notificaciones, tap «Activar notificaciones» and allow the phone's prompt.
4. Pick the days and time, then tap «Enviar una de prueba» (send a test).

There are three reminders, each with its own switch: workout, streak and food (off at first; only if you logged nothing that day). You choose how insistent it is: «Tranquilo» (1 a day), «Firme» (up to 2) or «Sin excusas» (up to 4, the default: at your time, 2 hours later and, only if the streak is lost that day, at 20:00 and 21:30).

- On rest days with a safe streak it does not nag. It stops once you train or pause. Nothing is sent between 22:00 and 7:00.
- If the streak breaks, you get one notice the next morning and another on day 3; then silence until you train again.
- After training you get a notice when you cross a milestone (3, 7, 14, 30, 50, 100, 200 or 365 days), or a closing one that replaces the reminder already shown.
- The texts live in `src/frases.js` (Spanish).

The phone updates the server when you open the app and when you save something; if you log while offline, you may get a reminder you no longer needed. Scheduled pauses are sent ahead (up to 10), so they are honored even if you do not open the app. With two phones, the one with older data does not push the other one's reminders back.

There is nothing to create in Cloudflare and no extra secret: `npm run deploy` creates the Durable Object (included in the free plan), and it generates its own VAPID keys the first time.

## 8. Update

Back up your data from the app first. Then:

```bash
git pull
npm install
npm test
npm run deploy
```

Open the app, close it and open it again: the cached version shows first while the new one downloads.

`npm run indexar` is only needed if you changed the notes in `rag/`. It needs the key in `.dev.vars`; without it the index is saved without vectors.

## Common problems

| Problem | Cause | Fix |
|---|---|---|
| Notifications do not arrive | The app is not installed, permission is off or the iPhone is in a Focus mode. | In iPhone Settings, Notifications, Palanca, allow them. Then send a test; if it fails, turn them off and on again. |
| `node` or `npm` is not recognized, or `command not found` | Node.js is missing, or the terminal was open before you installed it. | Install it and open a new terminal. |
| PowerShell says running scripts is disabled | Windows policy blocks `npm.ps1`. | Use Command Prompt, or run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` in PowerShell. |
| `engine` error, or Wrangler does not start | Node.js older than 22.19, or an unsupported system. | Update Node.js and check the requirements table. |
| `Address already in use` | Another program uses port 8787. | Close it, or run `npm run dev -- --port 8788`. |
| "El código de acceso no coincide" (wrong access code) | What you typed differs from `CODIGO`, the Cloudflare secret is missing, or it has capital letters. | Use lowercase. Locally, restart `npm run dev` after editing `.dev.vars`. Published, run `npx wrangler secret put CODIGO` again. |
| The coach does not answer | Missing or invalid key, or no internet. | Check the key you set (`GEMINI_API_KEY`, `ANTHROPIC_API_KEY` or `NVIDIA_API_KEY`). |
| "Se acabó el cupo gratuito de Gemini" (free quota used up) | Free tier limit. | Wait a minute. If it persists, come back the next day. |
| The camera does not open on the phone | The page is not HTTPS, or you denied permission. | Use the tunnel or the published app and check the browser's permission settings. |
| The screen turns off during a workout | The browser does not allow keeping it on, or the page is not HTTPS. | Use HTTPS and, if it persists, raise the phone's auto-lock time. |
| I still see the old version | The service worker serves the cached copy. | Fully close the app and open it twice. If you changed `public/`, bump `CACHE` in `public/sw.js`. |
| My data is gone | The address or browser changed, or you installed the app after logging. | Go back to where you logged it, make a backup and restore it in the new place. |
