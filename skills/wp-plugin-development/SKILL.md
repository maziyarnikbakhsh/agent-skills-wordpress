---
name: wp-plugin-development
description: "Use when developing WordPress plugins: architecture and hooks, activation/deactivation/uninstall, modern bilingual (English LTR + Persian/Arabic RTL) admin UI and Settings API (app shell, dashboards, settings pages, paginated data tables, switches, multi-select, segmented controls, toasts, modals, light/dark mode via dependency-free CSS/JS kit in assets/ and runnable demos in examples/), data storage, cron/tasks, security (nonces/capabilities/sanitization/escaping), and release packaging."
compatibility: "Targets WordPress 7.0+ (PHP 7.4.0+). Filesystem-based agent with bash + node. Some workflows require WP-CLI. Admin UI kit is vanilla CSS/JS (no build step); demos open directly in a browser."
---

# WP Plugin Development

## When to use

Use this skill for plugin work such as:

- creating or refactoring plugin structure (bootstrap, includes, namespaces/classes)
- adding hooks/actions/filters
- activation/deactivation/uninstall behavior and migrations
- building or restyling plugin admin screens (app shell with notices, plugin header, sidebar navigation, settings pages, dashboards, list/data tables) that work in both `en_US` (LTR) and `fa_IR` / `ar` (RTL), light and dark mode, without React/`@wordpress/components`
- adding settings pages / options / Settings API (including switches/toggles, multi-select with chips, segmented controls, toasts, unsaved-changes bar, modals)
- security fixes (nonces, capabilities, sanitization/escaping, SQL safety)
- packaging a release (build artifacts, readme, assets)

Do not use the bundled admin UI kit for block editor UI (use `wp-block-development` + `@wordpress/components`) or front-end theme styling.

## Inputs required

- Repo root + target plugin(s) (path to plugin main file if known).
- Where this plugin runs: single site vs multisite; WP.com conventions if applicable.
- Target WordPress + PHP versions (affects available APIs and placeholder support in `$wpdb->prepare()`).
- When building admin UI: text domain, a short prefix (e.g. `smnt`) to rename the kit's `wpui` prefix, which screens are needed (settings, list table, dashboard), data source for tables (option, CPT, custom table, REST), and expected table size (up to a few hundred rows → client-side mode; larger → server-side pagination).

## Procedure

### 0) Triage and locate plugin entrypoints

1. Run triage:
   - `node skills/wp-project-triage/scripts/detect_wp_project.mjs`
2. Detect plugin headers (deterministic scan):
   - `node skills/wp-plugin-development/scripts/detect_plugins.mjs`

If this is a full site repo, pick the specific plugin under `wp-content/plugins/` or `mu-plugins/` before changing code.

### 1) Follow a predictable architecture

Guidelines:

- Keep a single bootstrap (main plugin file with header).
- Avoid heavy side effects at file load time; load on hooks.
- Prefer a dedicated loader/class to register hooks.
- Keep admin-only code behind `is_admin()` (or admin hooks) to reduce frontend overhead.

See:
- `references/structure.md`

### 2) Hooks and lifecycle (activation/deactivation/uninstall)

Activation hooks are fragile; follow guardrails:

- register activation/deactivation hooks at top-level, not inside other hooks
- flush rewrite rules only when needed and only after registering CPTs/rules
- uninstall should be explicit and safe (`uninstall.php` or `register_uninstall_hook`)

See:
- `references/lifecycle.md`

### 3) Settings and Admin UI (Settings API + Bilingual LTR/RTL UI Kit)

Prefer Settings API for options:

- `register_setting()`, `add_settings_section()`, `add_settings_field()`
- sanitize via `sanitize_callback`

See `references/settings-api.md` for Settings API guardrails. When building or restyling the plugin's admin screens, use the bundled dependency-free UI kit (`assets/wpui.css`, `assets/wpui.js`) and runnable demos (`examples/`):

1. **Build and preview as an HTML demo first (wait for approval):**
   - Before writing WordPress PHP admin templates, build/adapt the plugin's UI as a standalone HTML demo (reusing markup from `examples/app.html` and `examples/index.html`, with the **English / فارسی** toggle and dark mode).
   - Run/open the HTML demo in a browser so the user can inspect the layout, sections, components, and RTL/LTR behavior.
   - **Wait for explicit user approval** of the HTML demo before converting and integrating it into the WordPress PHP dashboard (steps 2–5).
2. **Copy the kit into the plugin:**
   - Copy `assets/wpui.css` and `assets/wpui.js` to e.g. `assets/admin/` in the plugin.
   - Rename the `wpui` prefix (classes, `WPUI` global, `wpuiL10n`) to the plugin prefix. See `references/naming-and-prefix.md`.
   - Do **not** copy `examples/demo.css` or `examples/demo.js`; they are demo-only chrome.
3. **Register the page and enqueue only on it:**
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
4. **Build the screens from components:**
   - Sections: sidebar (`.wpui-sidenav`) in client mode (`data-wpui-tabs data-wpui-hash`, all sections in one page) or server mode (links with `aria-current="page"` to `?page=slug&section=x`). Pick server mode when sections are heavy or have separate forms.
   - Settings: `.wpui-card` + `.wpui-field--row`; put all settings sections inside **one** `<form data-wpui-dirty>` so hidden sections still submit, with one `.wpui-savebar`.
   - After saving, print `<div data-wpui-toast="success" hidden>…</div>` to confirm with a toast.
   - Tables: choose client-side (`data-wpui-table`) or server-side (`paginate_links()` inside `.wpui-pages`). See `references/tables-and-pagination.md`.
   - Component markup and accessibility notes: `references/components.md`.
5. **Make RTL correct, not just mirrored:**
   - Follow `references/rtl-ltr.md`: logical properties only, `dir="ltr"` + `.wpui-ltr` for URLs/emails/keys/code, `.wpui-flip` for directional icons, `data-value` for sortable localized numbers/dates, bundled Persian font (no remote font/CDN in wp-admin).

### 4) Security baseline (always)

Before shipping:

- Validate/sanitize input early; escape output late.
- Use nonces to prevent CSRF *and* capability checks for authorization.
- Avoid directly trusting `$_POST` / `$_GET`; use `wp_unslash()` and specific keys.
- Use `$wpdb->prepare()` for SQL; avoid building SQL with string concatenation.

See:
- `references/security.md`

### 5) Data storage, cron, migrations (if needed)

- Prefer options for small config; custom tables only if necessary.
- For cron tasks, ensure idempotency and provide manual run paths (WP-CLI or admin).
- For schema changes, write upgrade routines and store schema version.

See:
- `references/data-and-cron.md`

## Verification

- Plugin activates with no fatals/notices.
- Settings save and read correctly (capability + nonce enforced).
- Uninstall removes intended data (and nothing else).
- Run repo lint/tests (PHPUnit/PHPCS if present) and any JS build steps if the plugin ships assets.
- For admin UI:
  - `node skills/wp-plugin-development/scripts/check_rtl_css.mjs <css files…>` reports no physical properties (`margin-left`, `padding-right`, `left:`, `text-align: left`, `float: right`, …) that break RTL.
  - Switch the site language to فارسی (Settings → General → Site Language) or open the demo with `?lang=fa`: menu, labels, switch knobs, chevrons, pagination arrows and table alignment mirror; URLs/emails stay LTR.
  - Keyboard: Tab reaches every control; multi-select supports ↑/↓, Enter, Esc, Backspace; tabs move with ←/→ (mirrored in RTL); sidebar moves with ↑/↓; modal closes with Esc and returns focus.
  - Toggle dark mode: every surface, text and border stays readable; choice persists after reload.
  - Responsive: at < 960px the sidebar becomes a horizontal strip; at < 782px field rows stack; at < 640px tables stack into cards.
  - Admin notices from core/other plugins appear above the plugin header (needs `<hr class="wp-header-end">` first in `.wrap`).
  - Save the settings form with nothing selected in a multi-select and with a switch off: the saved option contains an empty array / `false`, not the old value.
  - Assets load only on the plugin's screen (check another admin page's source).

## Failure modes / debugging

- **Activation hook not firing:**
  - hook registered incorrectly (not in main file scope), wrong main file path, or plugin is network-activated
- **Settings not saving:**
  - settings not registered, wrong option group, missing capability, nonce failure
- **Security regressions:**
  - nonce present but missing capability checks; or sanitized input not escaped on output
- **Styles look like core WP inputs:** a selector lost to core `forms.css` (`input[type=text]` is 0-1-1). Keep the `.wpui .wpui-x` two-class pattern and wrap the page in `.wpui`.
- **Switch knob moves the wrong way in RTL:** someone used `left`/`transform: translateX()` instead of `inset-inline-start`.
- **Multi-select with nothing selected doesn't clear the option:** browsers send no field for an empty `<select multiple>`; sanitize must default to `array()`.
- **Settings on other sections are wiped on save:** sections were split into separate forms posting a partial array. Use one form, or post a `section` field and sanitize only that section's keys (merge the rest from `get_option()`).
- **Notices appear between the header and the sidebar / inside the content:** `<hr class="wp-header-end">` is missing or not the first child of `.wrap`; WordPress then inserts notices after the first heading.
- **Persian sorting/search wrong:** sort by `data-value` (raw number / ISO date), and rely on `WPUI.normalize()` for ی/ي, ک/ك and Persian digits.
- **Mixed-direction text garbled** (e.g. "Order #123 ثبت شد"): wrap embedded LTR runs in `<bdi>` or `dir="ltr"`.

See:
- `references/debugging.md`

## Escalation

- For canonical detail, consult the Plugin Handbook and security guidelines before inventing patterns.
- Needs complex, data-heavy React UI (DataViews, live REST editing): consider `@wordpress/components` / `@wordpress/dataviews` and the `wp-rest-api` skill instead.
- Plugin directory submission: check `wp-plugin-directory-guidelines` (no remote font/CDN loading in admin, proper escaping).
