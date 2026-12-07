---
name: wp-admin-ui
description: "Use when building a modern WordPress plugin admin UI that must work in both English (LTR) and Persian/Farsi or Arabic (RTL): an app shell (notices, plugin header with name/version/developer, sidebar section navigation), settings pages, dashboards, data tables with search/filter/sort/pagination, form fields (toggle switches, multi-select dropdowns, segmented controls), toasts, unsaved-changes bar, modals, light/dark mode. Ships a dependency-free CSS/JS kit (assets/) built on CSS logical properties plus runnable HTML demos (examples/)."
compatibility: "Targets WordPress 7.0+ (PHP 7.4.0+). Filesystem-based agent with bash + node. Kit is vanilla CSS/JS (no build step); demos open directly in a browser."
---

# WP Admin UI (modern, LTR + RTL)

## When to use

- Building or restyling a plugin's admin screens (multi-section plugin page with sidebar, settings, list/table screen, dashboard).
- The plugin must look right in both `en_US` (LTR) and `fa_IR` / `ar` (RTL).
- The user asks for switches/toggles, multi-select with chips, paginated tables, tabs, or modals in wp-admin without React/`@wordpress/components`.

Do not use it for block editor UI (use `wp-block-development` + `@wordpress/components`) or front-end theme styling.

## Inputs required

- Plugin root, text domain, and a short prefix (e.g. `smnt`) to rename the kit's `wpui` prefix.
- Which screens are needed (settings, list table, both) and the data source for tables (option, CPT, custom table, REST).
- Expected table size: up to a few hundred rows → client-side mode; larger → server-side pagination.

## Procedure

### 1) Preview the kit first

Open in a browser (no server needed) and use the **English / فارسی** toggle and the moon button (dark mode):

- `examples/app.html` — full plugin page: notices → plugin header → sidebar sections (Dashboard, General, Channels, Customers, Logs).
- `examples/index.html` — every component on one page.

Reuse markup from these files instead of inventing new markup.

### 2) Copy the kit into the plugin

- Copy `assets/wpui.css` and `assets/wpui.js` to e.g. `assets/admin/` in the plugin.
- Rename the `wpui` prefix (classes, `WPUI` global, `wpuiL10n`) to the plugin prefix. See `references/naming-and-prefix.md`.
- Do **not** copy `examples/demo.css` or `examples/demo.js`; they are demo-only chrome.

### 3) Register the page and enqueue only on it

- `add_menu_page()` / `add_submenu_page()` with a capability check; enqueue from `load-{$hook}` so assets never load on other screens.
- Pass UI strings to JS through `wp_add_inline_script( …, 'window.wpuiL10n = …', 'before' )` built from `__()`.
- Page skeleton (order matters):

  ```html
  <div class="wrap wpui-wrap">
    <hr class="wp-header-end">          <!-- core/other plugins' notices are inserted here -->
    <div class="wpui">
      <div class="wpui-notices">…</div>  <!-- this plugin's notices -->
      <header class="wpui-appbar">…name · version · developer…</header>
      <div class="wpui-app"><aside class="wpui-sidebar">…</aside><div class="wpui-app__content">…</div></div>
    </div>
  </div>
  ```

See `references/php-integration.md` (enqueue, l10n, Settings API rendering for switch / multi-select / segmented, sanitize callback).

### 4) Build the screens from components

- Sections: sidebar (`.wpui-sidenav`) in client mode (`data-wpui-tabs data-wpui-hash`, all sections in one page) or server mode (links with `aria-current="page"` to `?page=slug&section=x`). Pick server mode when sections are heavy or have separate forms.
- Settings: `.wpui-card` + `.wpui-field--row`; put all settings sections inside **one** `<form data-wpui-dirty>` so hidden sections still submit, with one `.wpui-savebar`.
- After saving, print `<div data-wpui-toast="success" hidden>…</div>` to confirm with a toast.
- Tables: choose client-side (`data-wpui-table`) or server-side (`paginate_links()` inside `.wpui-pages`). See `references/tables-and-pagination.md`.
- Component markup and accessibility notes: `references/components.md`.

### 5) Make RTL correct, not just mirrored

Follow `references/rtl-ltr.md`: logical properties only, `dir="ltr"` + `.wpui-ltr` for URLs/emails/keys/code, `.wpui-flip` for directional icons, `data-value` for sortable localized numbers/dates, bundled Persian font.

## Verification

- `node skills/wp-admin-ui/scripts/check_rtl_css.mjs <css files…>` reports physical properties (`margin-left`, `padding-right`, `left:`, `text-align: left`, `float: right`, …) that break RTL. Expect no findings for plugin CSS.
- Switch the site language to فارسی (Settings → General → Site Language) or open the demo with `?lang=fa`: the menu, labels, switch knobs, chevrons, pagination arrows and table alignment must all mirror; URLs/emails must stay LTR.
- Keyboard: Tab reaches every control; multi-select supports ↑/↓, Enter, Esc, Backspace; tabs move with ←/→ (mirrored in RTL); sidebar moves with ↑/↓; modal closes with Esc and returns focus.
- Toggle dark mode: every surface, text and border must stay readable; the choice persists after reload.
- At < 960px the sidebar becomes a horizontal strip with the active section visible; at < 782px field rows stack; at < 640px tables stack into cards.
- Admin notices from core/other plugins appear above the plugin header (needs `<hr class="wp-header-end">` first in `.wrap`).
- Save the settings form with nothing selected in a multi-select and with a switch off: the saved option must contain an empty array / `false`, not the old value.
- Assets load only on the plugin's screen (check another admin page's source).

## Failure modes / debugging

- **Styles look like core WP inputs:** a selector lost to core `forms.css` (`input[type=text]` is 0-1-1). Keep the `.wpui .wpui-x` two-class pattern and wrap the page in `.wpui`.
- **Switch knob moves the wrong way in RTL:** someone used `left`/`transform: translateX()` instead of `inset-inline-start`.
- **Multi-select with nothing selected doesn't clear the option:** browsers send no field for an empty `<select multiple>`; sanitize must default to `array()`.
- **Settings on other sections are wiped on save:** sections were split into separate forms posting a partial array. Use one form, or post a `section` field and sanitize only that section's keys (merge the rest from `get_option()`).
- **Notices appear between the header and the sidebar / inside the content:** `<hr class="wp-header-end">` is missing or not the first child of `.wrap`; WordPress then inserts notices after the first heading.
- **Persian sorting/search wrong:** sort by `data-value` (raw number / ISO date), and rely on `WPUI.normalize()` for ی/ي, ک/ك and Persian digits.
- **Mixed-direction text garbled** (e.g. "Order #123 ثبت شد"): wrap embedded LTR runs in `<bdi>` or `dir="ltr"`.

## Escalation

- Needs complex, data-heavy React UI (DataViews, live REST editing): consider `@wordpress/components` / `@wordpress/dataviews` and the `wp-rest-api` skill instead.
- Plugin directory submission: check `wp-plugin-directory-guidelines` (no remote font/CDN loading in admin, proper escaping).
- Security of settings handling (nonces, capabilities, escaping): `wp-plugin-development` → `references/security.md`.
