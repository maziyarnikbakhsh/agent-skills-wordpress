# Settings API (admin options)

Use this file when adding settings pages or storing user-configurable options.

Core APIs:

- `register_setting()`
- `add_settings_section()`
- `add_settings_field()`

Upstream references:

- Settings API overview: https://developer.wordpress.org/plugins/settings/settings-api/
- Register settings: https://developer.wordpress.org/plugins/settings/registration/
- Add settings fields: https://developer.wordpress.org/plugins/settings/settings-fields/

Practical guardrails:

- Use `sanitize_callback` to validate/sanitize data.
- Use capability checks (commonly `manage_options`) for settings screens and saves.
- Escape values on output (`esc_attr`, `esc_html`, etc.).

Admin UI kit & bilingual (LTR + RTL) screens:

- `references/php-integration.md` — enqueueing the `assets/wpui.css` + `assets/wpui.js` kit on `load-{$hook}`, JS localization via `wp_add_inline_script()`, Settings API field callbacks (switch, multi-select, segmented), and `sanitize_callback` pitfalls (unchecked switches / empty multi-selects).
- `references/naming-and-prefix.md` — renaming the `wpui` / `WPUI` prefix to the plugin's prefix.
- `references/components.md` — markup and accessibility for app shell, cards, fields, toasts, unsaved-changes bar, modals, and light/dark mode.
- `references/tables-and-pagination.md` — client-side (`data-wpui-table`) vs server-side (`paginate_links()`) tables.
- `references/rtl-ltr.md` — logical CSS properties, `dir="ltr"` / `.wpui-ltr`, `.wpui-flip`, and localized sorting.


