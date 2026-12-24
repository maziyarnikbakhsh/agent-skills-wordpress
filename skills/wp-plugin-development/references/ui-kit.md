# Smart Nik UI kit

The house admin UI for Smart Nik plugins, taken from Smart Nik SMS 0.1.0: black and `#ffc300`, a full-height dark menu ("rail"), Persian and English from one stylesheet, light and dark. Vanilla CSS/JS, no build step.

Look at `assets/ui-kit/demo.html` first (open it in a browser; `?lang=en` for English) and copy markup from it.

## Files (`assets/ui-kit/`), in load order

| File | Holds |
| --- | --- |
| `wpui.css`, `wpui.js` | Base components, the same files as the neutral kit in `assets/`: fields, switches, multi-select, tabs, tables, toasts, modals, save bar |
| `wpui-brand.css` | Brand tokens (light, dark) and dashboard/settings components |
| `wpui-rail.css`, `wpui-rail.js` | Rail layout, menu search, small-screen drawer, breadcrumb, bar chart |
| `Frame.php` | Optional PHP class that prints the page frame around server-rendered pages |
| `wpui-legacy.css` | Optional, loads last: `form-table`, core buttons, tabs, `WP_List_Table` in the kit's look |
| `demo.html` | Working page with every component below; never ship it |

Markup of the base components: `components.md`; tables: `tables-and-pagination.md`; PHP enqueue, l10n and Settings API: `php-integration.md`.

## Install into a plugin

```bash
node skills/wp-plugin-development/scripts/install_ui_kit.mjs <plugin>/assets/admin <prefix>
```

It renames `wpui` to the prefix in classes, data attributes, events and the JS global (`WPUI` → `SMNT`), so two plugins never clash. The result is `smnt-ui.css`, `smnt-ui.js`, `smnt-brand.css`, `smnt-rail.css`, `smnt-rail.js`. It refuses to replace existing files without `--force`; compare them first, because the plugin may have its own changes. Markup copied from the demo needs the same rename. Add `--frame <php-dir> --domain <text-domain>` for the PHP frame and the legacy stylesheet.

Plugin that already has admin screens: follow `ui-upgrade.md`.

Enqueue from `load-{$hook}` only, each file depending on the one before:

```php
wp_enqueue_style( 'smnt-ui', $url . 'smnt-ui.css', array(), $ver );
wp_enqueue_style( 'smnt-brand', $url . 'smnt-brand.css', array( 'smnt-ui' ), $ver );
wp_enqueue_style( 'smnt-rail', $url . 'smnt-rail.css', array( 'smnt-brand' ), $ver );
wp_enqueue_script( 'smnt-ui', $url . 'smnt-ui.js', array(), $ver, true );
wp_enqueue_script( 'smnt-rail', $url . 'smnt-rail.js', array( 'smnt-ui' ), $ver, true );
```

If an app script renders the menu or the sections, load it **before** the `-ui` script, which enhances the markup it finds.

## Page frame

`Frame.php` prints this for pages rendered in PHP; its header comment shows the setup. For a one-page app, copy it from the demo:

```
.wrap.wpui-wrap
  hr.wp-header-end                      first child, so WordPress puts notices above the page
  .wpui[data-scheme="light"][data-layout="rail"]
    .wpui-app
      aside.wpui-sidebar#wpui-rail      brand (name, version, developer), close button, search, nav.wpui-sidenav
      .wpui-scrim
      .wpui-app__content
        header.wpui-appbar              menu button, .wpui-crumbs, .wpui-appbar__actions
        section.wpui-tabpanel#id …      one per menu item
    dialog.wpui-modal
```

- Menu item: icon + `.wpui-sidenav__text > span` (name) + `small` (live fact, such as "188 today"). Wrap the last one, Settings, in `.wpui-sidenav__end` to pin it to the bottom.
- `data-words="…"` on a direct child of the nav adds hidden search words.
- Without `data-layout="rail"` the same markup falls back to the light sidebar of the base kit.
- Menu changed by script: call `WPUI.railRefresh(root)`.
- Server mode (links with `aria-current="page"`) works too; leave out `data-wpui-tabs`.

## Components of the brand layer

| Need | Class |
| --- | --- |
| Setup steps, shown until all are done | `.wpui-launch` (`li.is-done`, `.wpui-launch__btn`) |
| Shortcut tiles | `.wpui-shortcuts > button[data-wpui-goto]` |
| Two-column row, 2:1 | `.wpui-cols > .wpui-card` |
| Counts along a process | `ol.wpui-route` (4 steps; `small.is-bad`) |
| One big number | `.wpui-card.wpui-figure`, `.wpui-figure__value` |
| Status and to-do lists | `ul.wpui-rows`, `.wpui-state` (`.is-warn`, `.is-bad`), `.wpui-grow`; `--wrap` when rows have buttons |
| Share per source | `.wpui-meter` (`i` with a width in %) |
| Daily good/bad columns | `.wpui-legend` + `WPUI.barChart(box, {…})`, with tooltip and table view |
| Integration with a switch | `.wpui-module` (`.is-missing` when not installed) |
| Provider choice cards | `.wpui-choices > span > input[type=radio] + label` |
| Provider initials | `.wpui-mark` |
| Key field with a button | `.wpui-secret`, error in `.wpui-error[role=alert]` |
| Which connection is used | `.wpui-source` (`.is-warn`) |
| Table column chooser | `details.wpui-colmenu`; `.is-hidden-3` … `.is-hidden-6` on the table |
| Details in a dialog | `dl.wpui-dl`, `.wpui-pre`, `.wpui-modal--wide` |
| Fact in the top bar | `.wpui-infochip` |

Draw a chart when its section is visible (event `wpui:section`, `detail.id`); hidden boxes have no width.

## Rules

- **Yellow is only a fill, with black on it.** On light surfaces, text, icons and borders are black: yellow on white cannot be read. In dark mode yellow is the accent.
- One primary (yellow) action per area.
- Colours come from tokens (`--wpui-brand`, `--wpui-primary`, `--wpui-chart-ok` …). For another brand, change the tokens at the top of `wpui-brand.css` and the `--rail-*` ones in `wpui-rail.css`; a few fixed `#141414` values (launch card, menu button, mark) assume a light brand colour.
- Dark values are written twice, for `dark` and `auto`. Change both.
- Bundle a Persian font (Vazirmatn is OFL) in the plugin; without it Tahoma is used. No CDN in wp-admin, and never copy a commercially licensed font such as IRANSans.
- Never print a saved key; show the last four characters only.
- Logical CSS properties only. Check with `scripts/check_rtl_css.mjs`.

## Check before finishing

Persian and English, light and dark, at 1440 and 375 px: no sideways page scroll, the menu drawer opens, closes with Esc and returns focus, search filters the menu, the address hash opens the right section.
