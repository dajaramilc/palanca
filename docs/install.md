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
- `NVIDIA_API_KEY` (optional): create it at [build.nvidia.com](https://build.nvidia.com). The coach, workout adjustments and food logging use it when Gemini does not respond. To publish it: `npx wrangler secret put NVIDIA_API_KEY`.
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
| `node` or `npm` is not recognized, or `command not found` | Node.js is missing, or the terminal was open before you installed it. | Install it and open a new terminal. |
| PowerShell says running scripts is disabled | Windows policy blocks `npm.ps1`. | Use Command Prompt, or run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` in PowerShell. |
| `engine` error, or Wrangler does not start | Node.js older than 22.19, or an unsupported system. | Update Node.js and check the requirements table. |
| `Address already in use` | Another program uses port 8787. | Close it, or run `npm run dev -- --port 8788`. |
| "El código de acceso no coincide" (wrong access code) | What you typed differs from `CODIGO`, the Cloudflare secret is missing, or it has capital letters. | Use lowercase. Locally, restart `npm run dev` after editing `.dev.vars`. Published, run `npx wrangler secret put CODIGO` again. |
| The coach does not answer | Missing or invalid key, or no internet. | Check `GEMINI_API_KEY`. |
| "Se acabó el cupo gratuito de Gemini" (free quota used up) | Free tier limit. | Wait a minute. If it persists, come back the next day. |
| The camera does not open on the phone | The page is not HTTPS, or you denied permission. | Use the tunnel or the published app and check the browser's permission settings. |
| The screen turns off during a workout | The browser does not allow keeping it on, or the page is not HTTPS. | Use HTTPS and, if it persists, raise the phone's auto-lock time. |
| I still see the old version | The service worker serves the cached copy. | Fully close the app and open it twice. If you changed `public/`, bump `CACHE` in `public/sw.js`. |
| My data is gone | The address or browser changed, or you installed the app after logging. | Go back to where you logged it, make a backup and restore it in the new place. |
