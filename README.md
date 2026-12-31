# dsh-plugin-immersive-ui

English | [中文](README.zh.md)

Immersive conversation and sidebar backgrounds for DeepSeek Harness (DSH).

> **Status: v0.1.0.** This is the first feature of a UI customization plugin: put an image or video behind the conversation and/or the left sidebar. More appearance controls can build on the same panel and slot structure.

## What it does

- Adds a **Background** entry (`沉浸背景` in Chinese) to the DSH sidebar.
- Opens a settings panel whose preview is a miniature DSH window, showing coverage, scrim, blur and the glass surfaces before you leave the panel.
- Switches DSH between **Light**, **Dark**, and **Auto** (follow system) from an **Appearance** card above **Coverage**, using DSH's persisted appearance preference so the choice stays in sync with Settings.
- Uses a local image or video, or an `http(s)` media link, as a backdrop for the conversation panel and/or the left sidebar.
- Provides a theme-aware **scrim** (0–90%) and **blur** (0–24 px) so the transcript stays readable.
- Shows video backgrounds muted and looping; they pause when the system requests reduced motion and while the page is hidden.
- Persists settings and uploaded media on the Host, so they survive page reloads, restarts and changing local ports.

The background fills the whole conversation panel — behind the header, transcript and composer — and can optionally continue behind the left sidebar. **One** image or video is painted on a single frame-wide layer spanning the union of the ticked areas, so ticking both gives one continuous backdrop across the sidebar and conversation rather than two independent videos. While it is active, the header stays above the media and the composer uses a translucent glass surface; text and controls keep their DSH theme styling. A **Coverage** section lets you tick **Conversation panel** and/or **Left sidebar** independently. The selected background is global, not per Session.

While the wallpaper is active, Markdown code blocks and inline code, user message bubbles, the Session panel, and the expanded reasoning header use translucent, theme-tinted glass surfaces instead of their solid fills. Their text, border, and syntax-highlight tokens continue to follow the DSH light/dark theme, so the wallpaper is not blurred or dimmed globally.

## Requirements

- DeepSeek Harness **0.4.x**. Developed and tested locally against `0.4.0-rc.1` on macOS Desktop.
- No runtime npm dependencies and no build step. Node.js 20.3+ is only needed for development and tests.
- A modern browser engine is assumed (DSH Desktop/Web already provide one). The UI uses CSS `color-mix()` and `aspect-ratio`.

Windows and Linux behavior follows the same web UI, but has not been visually verified by the author yet. If DSH changes its layout or slot contracts, the plugin may need an update.

## Install

1. Clone this repository, or unpack a release, into a folder on your machine.
2. In DSH open **Plugins → Add plugin** and choose this folder (the folder containing `package.json`).
3. Enable **Immersive UI** if it is not enabled already.
4. Click the new **Background** entry in the left sidebar.

This version has no build output to generate and no post-install script to run.

## Use

1. Open **Background** from the sidebar.
2. Under **Local file**, choose a file or drag one anywhere onto the panel. Or switch to **Media link**, paste a URL and pick **Image** / **Video** (preselected from the file extension).
3. Check the preview, then adjust **Coverage** (**Left sidebar** and/or **Conversation**; at least one stays selected).
4. Under **Picture**, pick a preset (**Original** 0% / 0 px, **Default** 30% / 4 px, **Soft** 60% / 14 px) or tune **Scrim** and **Blur**. The header reports **Saving… / Saved / Not saved**; a failed save offers **Retry** and **Undo changes**.
5. Below the preview, **Show background** turns it off without discarding it, **Replace** reopens the source picker, and **Remove** (after a confirmation) clears the source and deletes the stored local copy.
6. Use **Back to chat** to return to the conversation.

Leaving the panel while an upload is running lets the upload finish in the background; coming back shows its progress. **Cancel** aborts it; the panel then re-checks Host state in case the file had already been stored. **Escape** closes the replace picker or the removal confirmation.

The **Appearance** card sits at the top of the settings column, above **Coverage**. **Light** and **Dark** apply immediately; **Auto** follows the operating system's current appearance and updates when it changes. The preference is stored by DSH's theme service, not in the plugin's `state.json`, so it is the same value shown in DSH Settings.

### Supported media

| Kind | Formats | Storage extension |
| --- | --- | --- |
| Image | PNG, JPEG, WebP, GIF, AVIF | `png`, `jpg`, `webp`, `gif`, `avif` |
| Video | MP4, WebM, OGG | `mp4`, `webm`, `ogv` |

Local uploads are limited to **128 MB**. The browser must be able to decode the codec inside the container; for example, an MP4 using a codec the embedded browser does not support will upload successfully but fail to play, and the preview will report that it cannot be loaded.

SVG is intentionally not accepted for uploads. Bitmap files and videos are served with the MIME type derived from their validated storage extension and with `X-Content-Type-Options: nosniff`.

### Links

Link mode stores the URL and lets the browser load it directly. The plugin does not proxy or download remote links. A remote host that blocks hotlinking, requires cookies, or uses a protocol the page cannot load will fail; the settings preview reports the failure. Prefer `https` links when DSH itself is served over HTTPS.

## Storage and privacy

The Host stores:

```text
~/.dsh/immersive-ui/
├── state.json
└── media/
    └── <uuid>.<ext>
```

- `$DSH_HOME/immersive-ui` is used when `DSH_HOME` is set.
- The optional row config `dataDir` overrides the directory. `DSH_IMMERSIVE_UI_DATA_DIR` is an environment fallback for development.
- Uploaded bytes stay on the machine and are served only from the DSH Host over the existing authenticated session. They are never sent to a third party.
- Replacing or removing a background deletes the previous stored copy after the new state is durable. The media route sends `Cache-Control: private, no-store`, so a long-lived HTTP cache does not keep it. A crash at exactly the wrong moment can still leave an orphan file under `media/`; you can remove it with the data directory.
- Disabling or uninstalling the plugin restores the original DSH background. The data directory is not deleted automatically; remove it yourself if you want to erase uploaded copies.
- Links are fetched by your browser directly from the remote address, so that host can see your browser's request according to its normal privacy policy.
- The plugin adds no telemetry, analytics, remote scripts, fonts or images.

### HTTP surface

All routes are registered on DSH's WebServer and require an authenticated owner session:

| Route | Purpose |
| --- | --- |
| `GET /plugins/immersive-ui/state` | Read the current settings. Requires `x-dsh-immersive-ui: 1`. |
| `PATCH /plugins/immersive-ui/state` | Apply an `enabled`, `appearance` or URL/`none` source patch. Requires the same header and JSON. |
| `POST /plugins/immersive-ui/media` | Upload a local image or video. Requires the same header and an allowed MIME type. |
| `GET`/`HEAD /plugins/immersive-ui/media/<uuid>.<ext>` | Serve the stored file. Single-range requests are supported for video seeking. |

The state-changing routes also check that the request's DSH principal is the local owner. File sources can only be created by the upload route; a JSON patch cannot point at an arbitrary file.

## Known limitations

- One global background for all conversations; per-Session backgrounds are not part of the first version.
- No built-in gallery or bundled media. Bring your own image/video or link.
- Remote media is not proxied, cached or transcoded.
- Settings changes propagate immediately within the open page. Other tabs pick them up on their next load or when the window regains focus.
- Video backgrounds are decoded by the browser/GPU; because the single video can span a large or high-DPI area, high-resolution clips can increase CPU, memory and battery use.
- The wallpaper is one frame-level layer portaled from a hidden `shell.overlay` entry. It relies on the AppFrame frame element (`[data-shell-overlay]`'s parent), the sidebar `[data-slot="sidebar"]` outlet, the main Conversation root (`[data-conversation-content][data-conversation-variant="main"]` / `[data-phase]`), the composer's `data-composer-seat` / `data-composer-card` hooks, and the `--dsw-specific-sidebar-fill` token. While active, the frame is temporarily an isolated stacking context and covered column backgrounds are transparent. Hosts that change these contracts, or compositions without the `react-dom` module provider, will need a plugin update.
- `prefers-reduced-motion` pauses video and disables UI transitions; animated image formats such as GIF may still animate.

## Development

```sh
npm test
npm run check
npm run pack:check
```

There are no dependencies to install. Host logic lives in `src/` with Node built-in tests under `test/`. The browser half is the hand-authored `client.js` loaded directly by DSH's module loader; it is not compiled.

The tests cover state validation, durable storage, uploads and cleanup, HTTP route authorization, byte ranges, and the Client module's slot registration. UI rendering and DSH's real layout are verified separately in a running DSH where browser control is available.

See [CONTRIBUTING.md](CONTRIBUTING.md) for architecture notes and review expectations.

## License

[MIT](LICENSE) © dsh-plugin-immersive-ui contributors

This repository contains no third-party media or bundled third-party code.
