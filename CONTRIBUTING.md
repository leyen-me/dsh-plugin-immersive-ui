# Contributing

Thanks for taking a look. Issues and focused pull requests are welcome.

## Development setup

- Use Node.js 20.3 or newer (CI uses Node 22).
- There is nothing to install: the plugin has no npm dependencies and no build step.
- Run the full check before opening a pull request:

```sh
npm run check
npm run pack:check
```

`npm run check` syntax-checks the Host and Client entry points and runs the `node:test` suite.

## Architecture

- `index.js` activates the Host plugin, resolves the data directory and mounts the HTTP routes.
- `src/state.js` owns the versioned state schema, patch semantics, URL/file validation and media MIME maps.
- `src/store.js` is the single writer for `state.json` and `media/`. It writes the state atomically and removes replaced media after a durable state write.
- `src/routes.js` registers the owner-only routes on `ctx.webServer`. State changes need the `x-dsh-immersive-ui: 1` header. Uploaded bytes are streamed to a temporary file and validated before becoming the active background.
- `client.js` is the hand-authored DSH Client module. It registers:
  - `sidebar.panellist` id `immersive-ui` for the left-sidebar entry and icon;
  - `main` key `immersive-ui` for the settings panel;
  - `shell.overlay` id `immersive-ui-wallpaper` as a layout-neutral portal host. It renders nothing in the overlay seat; it portals a single wallpaper element under the AppFrame columns. The layer spans the union of the visible selected regions (main conversation root and/or sidebar column), so the same video continues across the sidebar and conversation instead of being rendered twice.

The Client module keeps a small optimistic store shared by the panel and the frame-wide wallpaper layer. Upload progress lives in the same store, so it survives the panel being closed and reopened. The panel preview is a decorative miniature of the DSH window: it must not use the `data-immersive-ui-*`, `data-slot` or other host hooks, and it paints a single media layer behind the union of the covered columns. Host state remains authoritative: successful writes replace the local state, and failed writes surface a retryable status. `coverage.conversation` and `coverage.leftSidebar` are persisted alongside the media source and appearance settings.

The Client module injects DSH's `theme` service. The **Appearance** card above **Coverage** reads the persisted preference through the standard `useTheme` slot prop and calls `ctx.theme.setTheme()` with `light`, `dark`, or `system`. Do not add a plugin-owned theme preference or a second global stylesheet override: the host theme service persists the choice, updates DSH Settings, and resolves `system` from the operating system.

## Guidelines

- Keep the plugin dependency-free unless there is a strong reason. Host code must use Node built-ins only for the current feature set.
- Do not add a build step to `client.js` without updating the exports, packaging checks, README and CI. The template style used by DSH plugins expects a browser module registered through `window.__ModuleLoader__.load`.
- Use DSH theme tokens (`--dsw-alias-*`) for UI colours; literal colours belong in artwork such as `icon.svg`.
- Keep the global wallpaper architecture to one media element and one portal. The host entry in `shell.overlay` must stay visually inert; the actual layer is a direct child of the AppFrame frame at `z-index: -1`. The frame gets `isolation: isolate` only while a visible region exists, so the layer paints above the frame background and below every column and AppFrame chrome. Chat content and the sidebar content are not wrapped in a new stacking context. Do not append a second application or wallpaper to `document.body`. `react-dom` is taken from DSH's shared module table — do not add it as an npm dependency.
- The global layer measures visible DOM regions and marks host elements with the `data-immersive-ui-*` attributes used by its stylesheet. The conversation region is only included when the conversation panel is selected (`usePanelInfo`), so covered columns' backgrounds must be restored when switching panels, collapsing the sidebar, or toggling coverage. Keep the geometry observers (`ResizeObserver`, frame attribute `MutationObserver`, window resize) in sync if you add another coverage region.
- The conversation stylesheet also gives the solid material modules (Markdown code blocks, inline code, user message bubbles, the Session panel, the sticky reasoning header) a translucent tinted surface via scoped custom-property overrides and `backdrop-filter`. Keep their text and syntax tokens inherited from the host light/dark theme; do not replace individual colours or make code/menus fully transparent, since that would break contrast and syntax readability.
- Route every visible string through the Client locale service and add matching `zh` and `en` entries. Keep `locale/*.json` display metadata in both languages too.
- Never persist or expose secrets in `state.json`. Local media is intentionally limited to validated bitmap/video MIME types; keep SVG excluded from uploads.
- Validate every JSON patch and route input on the Host. Do not trust file names, MIME strings, URL schemes or client-provided paths.
- When adding a route, keep it owner-only and preserve the custom request-header check for state-changing requests.
- Add or update tests for pure state logic, store cleanup, range parsing and route behavior. If a UI change cannot be tested automatically, describe the manual verification in the pull request and note any environment limits.

## Pull request checklist

- [ ] `npm run check` passes.
- [ ] `npm run pack:check` includes all new runtime files and locale/icon resources.
- [ ] New UI text exists in both `zh` and `en` dictionaries.
- [ ] Existing background media is cleaned up when it is replaced or removed.
- [ ] The README or locale metadata describes any new user-visible setting or limitation.

By contributing, you agree that your contribution is licensed under the repository's MIT license.
