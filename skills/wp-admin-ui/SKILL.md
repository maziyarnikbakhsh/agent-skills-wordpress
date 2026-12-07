---
name: wp-admin-ui
description: "Use when building a WordPress plugin admin UI that must work in both English (LTR) and Persian/Farsi or Arabic (RTL): settings pages, data tables with search/filter/sort/pagination, form fields (toggle switches, multi-select dropdowns, segmented controls, checkboxes/radios), tabs, notices, badges and modals. Ships a dependency-free CSS/JS kit (assets/) built on CSS logical properties plus runnable HTML demos (examples/)."
compatibility: "Targets WordPress 7.0+ (PHP 7.4.0+). Filesystem-based agent with bash + node. Kit is vanilla CSS/JS (no build step); demos open directly in a browser."
---

# WP Admin UI (LTR + RTL)

## When to use

- Building or restyling a plugin's admin screens (settings page, list/table screen, dashboard card).
- The plugin must look right in both `en_US` (LTR) and `fa_IR` / `ar` (RTL).
- The user asks for switches/toggles, multi-select with chips, paginated tables, tabs, or modals in wp-admin without React/`@wordpress/components`.

Do not use it for block editor UI (use `wp-block-development` + `@wordpress/components`) or front-end theme styling.

## Inputs required

- Plugin root, text domain, and a short prefix (e.g. `smnt`) to rename the kit's `wpui` prefix.
- Which screens are needed (settings, list table, both) and the data source for tables (option, CPT, custom table, REST).
- Expected table size: up to a few hundred rows → client-side mode; larger → server-side pagination.

## Procedure

### 1) Preview the kit first

Open `examples/index.html`, `examples/settings.html`, `examples/table.html` in a browser (no server needed). Use the **English / فارسی** toggle to check both directions. Reuse markup from these files instead of inventing new markup.

### 2) Copy the kit into the plugin

- Copy `assets/wpui.css` and `assets/wpui.js` to e.g. `assets/admin/` in the plugin.
- Rename the `wpui` prefix (classes, `WPUI` global, `wpuiL10n`) to the plugin prefix. See `references/naming-and-prefix.md`.
- Do **not** copy `examples/demo.css` or `examples/demo.js`; they are demo-only chrome.

### 3) Register the page and enqueue only on it

- `add_menu_page()` / `add_submenu_page()` with a capability check; enqueue from `load-{$hook}` so assets never load on other screens.
- Pass UI strings to JS through `wp_add_inline_script( …, 'window.wpuiL10n = …', 'before' )` built from `__()`.
- Wrap the page output in `<div class="wrap"><div class="wpui">…</div></div>`.

See `references/php-integration.md` (enqueue, l10n, Settings API rendering for switch / multi-select / segmented, sanitize callback).

### 4) Build the screens from components

- Settings: tabs + `.wpui-card` + `.wpui-field--row`. Keep all tabs inside **one** `<form>` so hidden tabs still submit.
- Tables: choose client-side (`data-wpui-table`) or server-side (`paginate_links()` inside `.wpui-pages`). See `references/tables-and-pagination.md`.
- Component markup and accessibility notes: `references/components.md`.

### 5) Make RTL correct, not just mirrored

Follow `references/rtl-ltr.md`: logical properties only, `dir="ltr"` + `.wpui-ltr` for URLs/emails/keys/code, `.wpui-flip` for directional icons, `data-value` for sortable localized numbers/dates, bundled Persian font.

## Verification

- `node skills/wp-admin-ui/scripts/check_rtl_css.mjs <css files…>` reports physical properties (`margin-left`, `padding-right`, `left:`, `text-align: left`, `float: right`, …) that break RTL. Expect no findings for plugin CSS.
- Switch the site language to فارسی (Settings → General → Site Language) or open the demo with `?lang=fa`: the menu, labels, switch knobs, chevrons, pagination arrows and table alignment must all mirror; URLs/emails must stay LTR.
- Keyboard: Tab reaches every control; multi-select supports ↑/↓, Enter, Esc, Backspace; tabs move with ←/→ (mirrored in RTL); modal closes with Esc and returns focus.
- Save the settings form with nothing selected in a multi-select and with a switch off: the saved option must contain an empty array / `false`, not the old value.
- Assets load only on the plugin's screen (check another admin page's source).

## Failure modes / debugging

- **Styles look like core WP inputs:** a selector lost to core `forms.css` (`input[type=text]` is 0-1-1). Keep the `.wpui .wpui-x` two-class pattern and wrap the page in `.wpui`.
- **Switch knob moves the wrong way in RTL:** someone used `left`/`transform: translateX()` instead of `inset-inline-start`.
- **Multi-select with nothing selected doesn't clear the option:** browsers send no field for an empty `<select multiple>`; sanitize must default to `array()`.
- **Settings on other tabs are wiped on save:** tabs were split into separate forms posting a partial array. Use one form or merge with `get_option()` in the sanitize callback.
- **Persian sorting/search wrong:** sort by `data-value` (raw number / ISO date), and rely on `WPUI.normalize()` for ی/ي, ک/ك and Persian digits.
- **Mixed-direction text garbled** (e.g. "Order #123 ثبت شد"): wrap embedded LTR runs in `<bdi>` or `dir="ltr"`.

## Escalation

- Needs complex, data-heavy React UI (DataViews, live REST editing): consider `@wordpress/components` / `@wordpress/dataviews` and the `wp-rest-api` skill instead.
- Plugin directory submission: check `wp-plugin-directory-guidelines` (no remote font/CDN loading in admin, proper escaping).
- Security of settings handling (nonces, capabilities, escaping): `wp-plugin-development` → `references/security.md`.
