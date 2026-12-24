---
name: wp-plugin-development
description: "Use when building, changing, upgrading or reviewing a WordPress plugin: architecture and hooks, activation/upgrade/uninstall, settings and admin UI (Smart Nik UI kit or neutral kit, RTL + LTR, light/dark), security (capabilities, nonces, validation, escaping, SQL, uploads, webhooks), data and cron, personal data, translation and Persian, multilingual sites with WPML or Polylang, WooCommerce extensions (HPOS, block and shortcode checkout, payment, shipping, emails, multi-currency), testing, GitHub versioning, installable release zips and SmartWP updates. Not for themes: use wordpress-custom-theme or wp-block-themes."
compatibility: "Targets WordPress 7.0+ (PHP 7.4.0+); new plugins default to WordPress 6.5+ and PHP 8.1+ as their lowest versions. Filesystem-based agent with bash + node. Some workflows require WP-CLI."
---

# WP Plugin Development

Build plugins that are safe, work in several languages and with current WooCommerce, and can be updated without losing data.

## When to use

Any work on a plugin or must-use plugin. Not for theme design or theme templates: that is `wordpress-custom-theme` or `wp-block-themes`. A feature that must survive a theme change belongs in a plugin, also when it is requested during theme work.

## Inputs required

- Plugin folder and main file. In a site repository: `wp-content/plugins/` or `wp-content/mu-plugins/`.
- Lowest and tested versions of WordPress, PHP and, if used, WooCommerce: from the headers.
- The project's `CLAUDE.md`, `README.md` and changelog. Their rules come before the ones here.
- Single site or network; languages; WPML or Polylang.

## Procedure

### 1) Look first

- `node skills/wp-project-triage/scripts/detect_wp_project.mjs`
- `node skills/wp-plugin-development/scripts/detect_plugins.mjs`

### 2) Choose the path

| Task | Path |
| --- | --- |
| New plugin or large feature | questions in `references/intake.md`, short plan, wait for the go, then build |
| Small change or bug fix | no questions; find the cause, change as little as possible, test that behaviour |
| Old plugin to improve | `references/upgrade-old-plugin.md`: inventory and report first, then steps |
| Only a new look for old admin screens | `references/ui-upgrade.md` |
| Review only | report with file, line and effect; change nothing |

### 3) Read what the task touches

| The task touches | Read |
| --- | --- |
| Input, output, files, permissions, remote calls: nearly always | `references/security.md` |
| New plugin, moving code | `references/structure.md` |
| Activation, upgrade, uninstall | `references/lifecycle.md` |
| Options, tables, cron, queues, speed | `references/data-and-cron.md` |
| Names, emails, phones, IP addresses, orders | `references/privacy.md` |
| Any text people see | `references/i18n.md` |
| WPML, Polylang, more than one language | `references/wpml-polylang.md` |
| WooCommerce products, orders, checkout | `references/woocommerce.md` |
| Payment, shipping, shop emails, currencies | `references/woocommerce-gateways.md` |
| Rial or toman, Jalali dates, Iranian phones, SMS | `references/iran.md` |
| Settings page | `references/settings-api.md` |
| Admin design | step 4 |
| Something is broken | `references/debugging.md` |
| Before saying "done" | `references/testing.md` |
| Version, GitHub, tag, installable zip, SmartWP upload | `references/release.md` |

Related skills: `wp-rest-api`, `wp-block-development`, `wp-performance`, `wp-phpstan`, `wp-playground`, `wp-plugin-directory-guidelines`.

### 4) Admin screens

- **Smart Nik plugins:** the kit in `assets/ui-kit/`. Open `demo.html`, copy the kit with `node skills/wp-plugin-development/scripts/install_ui_kit.mjs <plugin>/assets/admin <prefix>`, and follow `references/ui-kit.md`.
- **Other brands:** the neutral kit in `assets/` with `examples/app.html`; see `references/components.md`, `references/php-integration.md`, `references/tables-and-pagination.md`, `references/rtl-ltr.md` and `references/naming-and-prefix.md`. A small plugin with a few options needs only core screens.
- For new screens, show an HTML demo in Persian and English and wait for approval before writing the PHP.
- CSS check: `node skills/wp-plugin-development/scripts/check_rtl_css.mjs <css files>`.

### 5) Rules that always apply

1. Every entry point checks capability, nonce or signature, and ownership of the object. Validate on the server, escape on output, prepare SQL.
2. Names in use stay: slug, options, meta keys, tables, hooks, shortcodes, routes. Changing one needs a migration.
3. Data survives updates and deletion of the plugin, unless the owner chose otherwise.
4. Every text is translatable, English in the code, Persian shipped with Smart Nik plugins.
5. The plugin works without WPML, Polylang and, if optional, WooCommerce.
6. Orders only through WooCommerce's order methods. Both order storages and both checkouts, or a clear statement that one is not supported.
7. No runtime Composer packages without prefixed namespaces, no assets from foreign servers.
8. No secret in code, Git, logs, HTML or chat.
9. Do not write an API of another service or plugin from memory: read its documentation or code.
10. Every plugin belongs in a GitHub repository, and every release has a tag and an installable `<slug>-<version>.zip` built from it. If either is missing, say so and offer it.
11. Live sites are read-only, unless the user approves the exact change.

## Verification

Work through `references/testing.md` and report each check as **pass**, **fail** or **not run**. Never call a plugin ready while a required check failed or did not run; name what is missing instead. A release also needs the checked zip from `references/release.md`. Compatibility with HPOS, the block checkout or WPML is claimed only after a test with it.

After a UI upgrade, `admin_ui_inventory.mjs --compare` also reports nothing missing without an explanation.

## Failure modes / debugging

- Activation hook does not fire: registered inside another hook, or the plugin was updated rather than activated.
- Settings are lost: a tab posted only its own keys, or the option group differs.
- Works for administrators only: missing `nopriv` hook, expired nonce in a cached page, or a capability that is too high.
- Works in one language only: saved ID not converted, language missing in a cache key, or AJAX without a language.
- Shop feature missing at checkout: written for the shortcode checkout, shop uses blocks.

More: `references/debugging.md`.

## Escalation

Ask the user before: deleting or migrating data, changing public names, raising minimum versions, replacing an existing updater, sending data to a new service, installing tools, creating a repository, pushing or releasing. For canonical detail, see the Plugin Handbook, WooCommerce's developer documentation and WPML's documentation.
