# ArtCraft Hub <a href='https://ko-fi.com/christianjameswatkins' target='_blank'><img height='35' align='right' style='border:0px;height:46px;' src='https://storage.ko-fi.com/cdn/kofi1.png?v1' border='0' alt='Buy Me a Coffee at ko-fi.com' /></a>

A small self-hosted launcher for the ArtCraft web apps (WordCraft, GridCraft, DeckCraft, PdfCraft, DesignCraft, PhotoCraft and any others you add). One container, one page, each app in its own tab.

<p align="center"><img src="docs/screenshots/home-dark.png" alt="ArtCraft Hub home page in the dark theme" width="900"></p>

- **Dark by default**, in a near-black palette with filled grey cards and one blue accent to sit alongside the ArtCraft apps, with a matching light theme toggle. The layout and text scale with the screen, and the header uses compact icon buttons (Help, theme, Settings).
- **Works on phones and tablets.** Home is a single clear column on a phone. Apps get a larger virtual window scaled to fit the screen, with zoom (+ and −), a fit button, and a Move view mode for looking around when zoomed in. Switch it off under Settings → Preferences if you prefer apps at their normal size.
- **Tabs stay alive** while you switch between apps, so nothing reloads or loses state.
- **Several tabs of one app.** Clicking an app on Home always opens a new tab, so the same app can be open more than once (WordCraft, WordCraft 2, …). The **+** in the title bar and Shift-click on a rail icon do the same. Tabs are named after the open document when the app reports one (like a desktop window), and after the app otherwise.
- **Launcher rail.** While an app is open, a scrollable column of app icons on the left switches between apps. It can be hidden, and on phones it becomes a drawer opened from the top-left button. Tabs show whether each app is showing or running in the background, and the open app sits in a framed window with a title bar (icon, name, version, document name) and window controls: **+** (another tab of the app), **−** (minimise: back to the last app you used, or Home), **full screen** (the app fills the whole browser tab; press again or Esc to return) and **×** (close).
- **Home grid fits the screen.** Groups share the same columns, as many as fit (4, 5 or more on wide screens, limited by the biggest group), and the whole block stays centred.
- **Warns before you close the page** while apps are open, and **reopens your tabs** after a refresh or crash.
- **Updates itself.** The container checks each app's GitHub releases every few hours and installs new versions without a restart. Visitors see a banner offering to refresh.
- **Progress you can hide.** While an app installs or updates, a card at the bottom-left shows what is happening with a moving progress bar. Hide it and carry on working; it comes back to say the app is ready, or why it could not be installed.
- **Updates never disturb open apps.** An open tab stays on the version it started with until you refresh or reload it, so an update cannot swap files underneath you.
- **Checks what it installs.** Every download is checked before use, including against GitHub's SHA-256 checksum when the project's release has one. Misplaced files are moved into place, and if the newest release is broken the hub keeps or installs the newest one that works and tells you why in Settings.
- **Settings screen**, opened as its own tab from the gear in the header or at the bottom of the rail (the **?** opens it on the help pages). **Preferences** (theme, close warning, reopening tabs, small screens) are for every visitor, and **Admin sign-in** unlocks pages to add, edit, remove and update apps, switch automatic updates on or off per app, pin an app to a version, rename groups, choose group colours, and set an optional contact line for the home page footer. The admin pages need your admin token.
- **App store.** Admins can browse the projects in the official ArtCraft Launcher, see which ones have a web build that can run here, and add them with one click (or all the ready ones together). The list refreshes itself on the same schedule as app updates. Adding any other GitHub project by hand still works.
- **Backup and restore.** Download your app list, groups, pins and footer as one file, and load it into this or another hub.
- **Help and support inside Settings.** Using the apps, fixing problems, adding apps, limits and privacy, and a contact page (using the footer contact if the owner set one) are pages in the Settings sidebar. There is no separate help pop-up.
- **Explains failures.** If an app cannot start, a bar above it says why, and Settings → Help and support has a page on what to try.
- **No uploads.** The server has no endpoint that accepts documents. (Restoring a backup sends only the hub's own setup, and only for a signed-in admin.) Opening and saving happen in the visitor's browser.
- **amd64, arm64 and armv7**, so it runs on a Raspberry Pi and on normal PCs.

## Deploy

You need a long random admin token. Generate one with `openssl rand -hex 24`.

### Portainer stack

*Stacks → Add stack → Web editor*, paste `docker-compose.yml`, add `ADMIN_TOKEN` under *Environment variables*, and deploy. The data lives in a Docker volume named `artcraft-data`, which survives updates.

### Build it yourself on GitHub

Fork or copy this repository. The workflow in `.github/workflows/docker.yml` tests the hub, then publishes a multi-architecture image to `ghcr.io/<you>/<repository>` when the hub's files change on `main`, and every Monday (see [Versions and weekly updates](#versions-and-weekly-updates)). Set the package to **Public** (profile → Packages → your package → Package settings → Change visibility) so other people's Portainer can pull it.

After the first start, open `http://<server>:8086/`, open **Settings** (the gear), choose **Admin sign-in**, and watch the apps install.

## Versions and weekly updates

**Portainer shows an update every week, even when nothing in this repository has changed. That is deliberate.** The hub runs on Alpine Linux and Node.js, which get security fixes of their own, and a Docker image only picks those up when it is rebuilt. So the image is rebuilt every Monday at 04:00 UTC. Updating is recommended, and your apps and settings are kept.

Versions look like `1.4.2`:

| What changed | What it means |
|---|---|
| Only the **last** number (1.4.2 → 1.4.3) | Usually the weekly security refresh, sometimes a small fix |
| The **first or second** number (1.4.3 → 1.5.0) | The hub itself has changed |

To see the reason for a particular update, look at the [Releases](https://github.com/CJ0206/ArtCraftHub/releases) page, or **Settings → About this hub** for the version you are running.

`latest` is always the newest version. To stay on one, or go back to one, use its number instead, such as `ghcr.io/cj0206/artcrafthub:1.0.0`. A fixed version does not get the weekly security fixes.

### Setting the version (for the repository owner)

- Edit the **`VERSION`** file to set any of the three numbers yourself, such as `1.1.0`. Saving it publishes that version.
- Builds only ever raise the **last** number. Each one looks up the last version published and adds one, so after `1.1.0` come `1.1.1`, `1.1.2` and so on. If you change the hub's files without editing `VERSION`, that also adds one.
- The `VERSION` file itself is not rewritten, so it shows the number you last chose. The newest published number is on the Releases page.
- A `VERSION` lower than what is already published stops the build with a message, so `latest` never goes backwards.
- Changes to the README, `docs/`, tests, `docker-compose.yml` or `templates.json` do not publish anything, because they are not part of the image.
- Every build is tested first, including starting the container. If a test fails, nothing is published and `latest` stays as it was.
- GitHub pauses scheduled workflows in public repositories after 60 days without activity. If the weekly builds stop, turn the workflow back on in the **Actions** tab.

## HTTPS is required for public use

Browsers only offer the file picker, clipboard access and persistent storage on secure pages (HTTPS, or `localhost`). Over plain `http://192.168.x.x` the apps load but may not be able to save to the visitor's device. Put the container behind HTTPS with a Cloudflare Tunnel, Caddy, Nginx Proxy Manager or Traefik, forwarding to the container's port 8080.

## Configuration

| Variable | Default | Purpose |
|---|---|---|
| `ADMIN_TOKEN` | none | Enables admin sign-in under Settings. Without it the admin pages are off and the app list is read-only. |
| `UPDATE_INTERVAL_HOURS` | `6` | How often to check GitHub. `0` turns automatic checks off. |
| `GITHUB_TOKEN` | none | Optional. Raises GitHub's 60 requests per hour limit. |
| `KEEP_VERSIONS` | `2` | Installed versions kept per app. Up to three more are kept while someone still has them open, until 48 hours after they were last seen. |
| `MAX_ZIP_MB` | `400` | Refuse release files bigger than this. |
| `QUIET_APPS` | on | Hides routine log, info and debug messages from apps so the browser console shows warnings and errors only. Set to `0` to see everything. |
| `STORE_URL` | the official launcher's README | Where the App store reads its list of projects. Set it empty to use only the built-in list. |
| `STORE_REFRESH_HOURS` | `24` | How often the store list is refreshed and each project is re-checked for a web build. |
| `CROSS_ORIGIN_ISOLATION` | off | Set to `1` to send COOP/COEP headers, only if an app needs multi-threaded WebAssembly. |

Everything lives in the `/data` volume: `apps.json` (your list), `categories.json` (group colours), `state.json` (versions, errors and known-broken releases), `settings.json` (footer contact), `store.json` and `store-icons/` (the App store list and its cached icons), `defaults-seen.json` and `apps/` (the downloaded sites). Delete the volume to start over.

## Changing the default apps and groups

The apps every new install starts with are listed in **`default-apps.json`**. Edit it in your repository and commit; the next image build carries the change.

```json
{ "id": "photocraft", "name": "PhotoCraft", "repo": "storytold/photocraft", "category": "Create", "description": "Photo editing." }
```

- `category` is the group heading on the home page. Use any name; apps with the same name share a group.
- **New installs** get the whole list.
- **Existing installs** get any *new* app you add to the list the next time the container starts. An app the owner removed stays removed. Changes to an app that is already installed (its group, name or description) are not pushed, because the owner may have customised them. They use Settings → Apps → Edit instead.
- To change an app's description for existing installs too, add the old text to that entry's `oldDescriptions` list, as WordCraft does. Installs that still have the old, unedited text pick up the new one, and descriptions an owner has changed are left alone.
- Group **colours** are chosen in Settings → Groups, per install. Colours are only kept for groups that still have apps.

## Adding and updating apps

### Backup and restore

**Settings → Backup and restore** (after signing in as admin) downloads your app list, groups and colours, pins, update switches and footer as one file. Restoring checks the whole file first, then replaces apps with the same name and leaves the others alone, unless you tick **Also remove apps that are not in the backup**. The backup does not contain the admin token, the downloaded apps or anyone's documents.

### App store

**Settings → App store** (after signing in as admin) lists known projects from the official [ArtCraft Launcher](https://github.com/storytold/craft-launcher): name, description, icon, and whether it is a community project. The launcher keeps its list inside the app, so the hub reads the app table in the launcher's README. If that format ever changes, or GitHub cannot be reached, the hub falls back to a built-in copy of the list (`store-fallback.json`).

- Each project is checked for a web build the same way installs are (a recognisable web zip in its newest releases). The card says **Web build found (version)** or **No web build yet**, and **Add** is only offered when one is found. **Check again** re-runs the check for one project.
- **Add** installs it like any other app, with progress in the card at the bottom-left, and gives it a starting group you can rename later. **Add all ready** adds every project with a web build, one after another, so a small server is not overloaded.
- **New** marks projects that appeared in the launcher's list recently. Projects already in your hub show as **Added**.
- The list refreshes on the same schedule as app updates (`STORE_REFRESH_HOURS`, default daily) and with **Refresh list**. It adds about one GitHub request per project per refresh, so setting `GITHUB_TOKEN` is a good idea.
- You stay in control: nothing is added without you, apps can be removed or edited in **Apps**, and any GitHub project can still be added under **Add or edit an app**.

### Adding any other project

In **Settings → Add or edit an app** (after signing in as admin), enter a GitHub repository such as `storytold/photocraft`, optionally with a group, description, release file pattern and icon address. The Group box suggests only the groups that exist now, and you can type a new one.

**How the hub finds and checks the web build**

1. It reads the repository's releases and looks for the web build in each: the usual `*-web-*.zip` name, then any web-looking zip that is not a Windows, macOS or Linux installer. A release file pattern you set takes priority.
2. It downloads the newest one and checks it: there must be an `index.html`, and every file the page's scripts import must be present. Files in the wrong folder are moved into place, and links that point outside the zip are removed.
3. If the newest release fails the check, the next newest is tried (up to four). The broken release is remembered, so it is not downloaded again, and Settings shows the reason. If every release is broken the app is not installed and Settings shows why.

**Updates and versions** (per app, in Settings → Apps)

- **Update automatically** (on by default). When off, the app stays on its installed version. Settings and the home page show an "update available" chip, and you press **Update to …** when ready.
- **Pin this version** holds an app on the version chosen in its list, even an older one, until you unpin it. Pinned apps never change on their own, but still show when something newer exists.
- **Check now** looks for a newer release immediately.

**Progress notices.** Adding, updating, pinning or checking an app starts a card at the bottom-left of the page: *Installing / Updating / Checking*, with what it is doing now (looking for a release, downloading, unpacking and checking). Press the cross to hide it; the work carries on, and the card returns when it finishes with **Open** (new install), **Refresh** (update to an app you have open), or the reason and an **Open Settings** button if it failed. Visitors see the same card while an update downloads, so they know a refresh is coming.

**Icons** are taken, in order, from: an icon address you set, the app's own page (apple-touch-icon or manifest), well-known paths in the repository, the first logo image in the README, then a scored search of the repository's image files. If none is found a lettered tile is shown, and you can set an icon address with **Edit**.

**Groups.** Rename a group in Settings → Groups to move every app in it, and pick its colour. **Home page footer** is off by default; when switched on it shows your email or web address at the bottom of the home page.

If something fails, **Settings → Help and support → Fixing problems** lists what visitors can try, and the app card in Settings → Apps shows the reason. The red bar above a failed app appears only when a file the app cannot run without (a script, WebAssembly or one of its parts) is missing. Optional files that apps ask for and can live without, such as extra fonts or manifests, are ignored.

## Icons and fonts

- The header logo is `public/logo-96.png`. The browser-tab and home-screen icons are `public/icon-32.png`, `icon-192.png`, `icon-512.png` and `apple-touch-icon.png`. To change the logo, replace those files with your own images of the same names and sizes.
- The hub's own page is in `public/` (`index.html`) and `public/_hub/` (`app.js`, `app.css`, `bridge.js`). Copies anywhere else are not used.
- The page uses the best modern font on each device. To use [Inter](https://rsms.me/inter/) everywhere, download it, put the variable font file `InterVariable.woff2` in `public/_hub/fonts/`, and remove the comment markers around the `@font-face` block at the top of `public/_hub/app.css`.

## Things to know

- **Apps share one origin.** Each app runs in an iframe at `/apps/<name>/` on the same domain. That keeps the file picker working and lets tabs share the page, but all apps then share the browser's localStorage and IndexedDB for your domain. If two apps use the same storage key they could overwrite each other. If you see that, the fix is to serve each app on its own subdomain.
- **Several tabs of one app share that app's saved data.** Save to files, and take care with apps that keep a library in the browser.
- **Treat releases as trusted code.** Because of the shared origin, an app can in principle see the dashboard's storage. Only add repositories you trust. The admin token is kept in memory only and is never written to browser storage.
- **Document names depend on the app.** The hub shows the name an app reports for its window: a change to `document.title`, or the web build of egui apps saying `Unhandled egui viewport command: Title(...)` (the hub passes the title on and hides that message). An app that reports nothing keeps the app name on its tab. App authors can also call `window.artcraftHub.setTitle('Name')`.
- **Crash recovery has limits.** The hub remembers which tabs were open. What is inside each document is up to the app: it survives a crash only if that app autosaves to browser storage. Saving to a file on the device is the only guarantee.
- **Close warnings depend on the browser.** Browsers show the warning only after you have clicked or typed on the page, most phone browsers never show it, and none can warn on a crash or shutdown. Settings → Preferences says whether it is active. Background-tab sleeping (Chrome's Memory Saver, Edge's sleeping tabs) can unload apps silently, so add the site to the always-active list.
- **The "unsaved changes" warning is generic.** Browsers do not let a page see what is unsaved inside an app, so the warning appears whenever any app tab is open. It cannot fire if the browser itself crashes.
- **Memory.** Every open tab is a running WebAssembly app in the visitor's browser. Tabs restored after a refresh load only when clicked.

## Screenshots

The app windows in these screenshots are placeholders, so the hub's own interface is the focus.

### Dark and light

<table>
  <tr><th width="50%">Dark</th><th width="50%">Light</th></tr>
  <tr><td colspan="2" align="center"><b>Home.</b> Groups share the same columns, and an <b>Update</b> tag marks an app with a newer version available.</td></tr>
  <tr>
    <td><img src="docs/screenshots/home-dark.png" alt="Home page, dark theme" width="100%"></td>
    <td><img src="docs/screenshots/home-light.png" alt="Home page, light theme" width="100%"></td>
  </tr>
  <tr><td colspan="2" align="center"><b>An app open.</b> The launcher rail on the left, tabs named after documents, and a framed window with a title bar.</td></tr>
  <tr>
    <td><img src="docs/screenshots/app-dark.png" alt="An app open, dark theme" width="100%"></td>
    <td><img src="docs/screenshots/app-light.png" alt="An app open, light theme" width="100%"></td>
  </tr>
  <tr><td colspan="2" align="center"><b>Settings.</b> Opens as its own tab. Preferences are for everyone; the gear at the bottom of the rail is highlighted.</td></tr>
  <tr>
    <td><img src="docs/screenshots/settings-dark.png" alt="Settings, dark theme" width="100%"></td>
    <td><img src="docs/screenshots/settings-light.png" alt="Settings, light theme" width="100%"></td>
  </tr>
</table>

### Tabs, window controls and wide screens

<table>
  <tr>
    <td valign="top"><img src="docs/screenshots/tabs.png" alt="Three tabs named after their open documents" width="100%"><br><sub><b>Tabs named after documents.</b> The title bar has <b>+</b> (another tab of the app), <b>&minus;</b> (minimise), full screen and <b>&times;</b>. A count on the launcher icon shows an app is open more than once.</sub></td>
    <td valign="top"><img src="docs/screenshots/full-screen.png" alt="An app in full screen" width="100%"><br><sub><b>Full screen.</b> The app fills the whole browser tab. Only its title bar stays, with a button to restore the normal view. Esc does the same.</sub></td>
  </tr>
  <tr>
    <td colspan="2" valign="top"><img src="docs/screenshots/wide-screen.png" alt="Home page on a wide screen with several columns" width="100%"><br><sub><b>Wide screens.</b> Tiles share the same columns, as many as fit, and the block stays centred.</sub></td>
  </tr>
</table>

### Help and support

Help lives in Settings. There is no separate pop-up.

<table>
  <tr>
    <td valign="top"><img src="docs/screenshots/settings-help.png" alt="Settings, Help and support, Using the apps" width="100%"><br><sub><b>Using the apps.</b> Help and support has its own group in the sidebar, with pages for fixing problems, adding apps and limits.</sub></td>
    <td valign="top"><img src="docs/screenshots/settings-support.png" alt="Settings, Contact support" width="100%"><br><sub><b>Contact support.</b> Shows the owner's contact from the home page footer, and what to include when asking for help.</sub></td>
  </tr>
</table>

### Settings for admins

The admin pages appear after signing in with the admin token.

<table>
  <tr>
    <td valign="top"><img src="docs/screenshots/settings-dark.png" alt="Preferences" width="100%"><br><sub><b>Preferences.</b> Theme, close warning, reopening tabs and small screens. Saved per browser, for every visitor.</sub></td>
    <td valign="top"><img src="docs/screenshots/settings-signin.png" alt="Admin sign-in" width="100%"><br><sub><b>Admin sign-in.</b> The only thing a visitor sees under Admin.</sub></td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/screenshots/settings-apps.png" alt="Apps" width="100%"><br><sub><b>Apps.</b> Updates, pinning and versions for each app, with an update-available chip.</sub></td>
    <td valign="top"><img src="docs/screenshots/settings-store.png" alt="App store" width="100%"><br><sub><b>App store.</b> Known projects from the official ArtCraft Launcher, each checked for a web build before it can be added.</sub></td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/screenshots/settings-store-more.png" alt="App store, further down" width="100%"><br><sub><b>App store, further down.</b> <b>New</b> and <b>Community</b> badges, and <b>Add all ready</b> to install every project with a web build.</sub></td>
    <td valign="top"><img src="docs/screenshots/settings-edit.png" alt="Add or edit an app" width="100%"><br><sub><b>Add or edit an app.</b> Any GitHub project can still be added by hand. Edit opens this page filled in.</sub></td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/screenshots/settings-groups.png" alt="Groups" width="100%"><br><sub><b>Groups.</b> Rename a group to move every app in it, and choose its colour.</sub></td>
    <td valign="top"><img src="docs/screenshots/settings-footer.png" alt="Home page footer" width="100%"><br><sub><b>Home page footer.</b> An optional contact line, off by default.</sub></td>
  </tr>
</table>

### Phones and tablets

<table>
  <tr>
    <td valign="top"><img src="docs/screenshots/phone-home.png" alt="Phone home page" width="100%"><br><sub><b>Home.</b> A single column.</sub></td>
    <td valign="top"><img src="docs/screenshots/phone-app.png" alt="An app on a phone" width="100%"><br><sub><b>An app.</b> Scaled to fit, with zoom, move and full screen controls.</sub></td>
    <td valign="top"><img src="docs/screenshots/phone-drawer.png" alt="The launcher drawer on a phone" width="100%"><br><sub><b>Launcher drawer.</b> Opened from the top-left button.</sub></td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/screenshots/phone-settings.png" alt="Settings on a phone" width="100%"><br><sub><b>Settings.</b> The sidebar becomes a strip across the top.</sub></td>
    <td valign="top"><img src="docs/screenshots/phone-store.png" alt="The App store on a phone" width="100%"><br><sub><b>App store.</b> The same pages, one column.</sub></td>
    <td valign="top"><img src="docs/screenshots/tablet.png" alt="An app on a tablet" width="100%"><br><sub><b>Tablet.</b> The launcher rail stays, with zoom controls.</sub></td>
  </tr>
</table>

### Install and update notices

A card at the bottom-left shows progress. It can be hidden while the work carries on, and it comes back when the app is ready or if it could not be installed.

<table>
  <tr>
    <td valign="top"><img src="docs/screenshots/notice-working.png" alt="The progress card while installing" width="100%"><br><sub><b>While it works.</b> A moving bar and what it is doing now.</sub></td>
    <td valign="top"><img src="docs/screenshots/notice-ready.png" alt="The card when the app is ready" width="100%"><br><sub><b>When it is ready.</b> With an Open button.</sub></td>
    <td valign="top"><img src="docs/screenshots/notice-failed.png" alt="The card when installing failed" width="100%"><br><sub><b>If it fails.</b> With the reason and a way to Settings.</sub></td>
  </tr>
  <tr>
    <td colspan="3" valign="top"><img src="docs/screenshots/notice-in-context.png" alt="The ready card at the bottom-left over an open app" width="100%"><br><sub><b>In context.</b> The card sits over the page without blocking it.</sub></td>
  </tr>
</table>
