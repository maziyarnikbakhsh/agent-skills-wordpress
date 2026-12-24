# Release and updates

The project's own `CLAUDE.md` decides about branches, commits and pushes. Without such a rule: commit only when asked, ask before every push, never force-push, and make tags, releases and uploads only on request.

## Steps

1. Semantic version: breaking change, feature or fix. The same number in the plugin header, version constant, `readme.txt` (stable tag) and changelog.
2. Changelog in the user's words: what changed for them, plus security fixes and anything they must do.
3. All checks in `testing.md`, including the update from the previous version.
4. Update translations.
5. Build the zip from a clean checkout, with one folder named like the slug.
6. **Compare the zip with the source**: same version, no missing or old file. A zip once shipped the previous, vulnerable version.
7. Install that zip on a clean site and try the main function.
8. Release, and keep the previous zip for a rollback.

Never in the zip: `.git`, `.env`, keys, database dumps, logs, `node_modules`, development `vendor`, tests, demo pages, notes, reports, `CLAUDE.md`. Always in it: `uninstall.php`, `languages/`, `wpml-config.xml`, licence files of bundled libraries.

## Own updates: SmartWP

Default for Smart Nik plugins. Ask for client plugins. Not allowed on WordPress.org.

1. Copy the current `update-client/` folder to `lib/update-client/`, unchanged.
2. Header: `Update URI: https://<update server>/<slug>`.
3. In the main file:

```php
require_once __DIR__ . '/lib/update-client/loader.php';
smartwp_uc_register( array(
	'slug'       => 'smart-orders',
	'file'       => __FILE__,
	'server'     => 'https://<update server>',
	'public_key' => '<public key>',
	'prefix'     => 'smart_orders',
) );
```

4. Settings page: `SmartWP_Update_Client::panel( 'smart-orders' )`. `uninstall.php`: load the same loader and call `smartwp_uc_uninstall( 'smart-orders' )`.

- Server address and public key: take them from another released plugin or ask. Never invent them.
- The client checks SHA-256 and an Ed25519 signature before installing. Do not weaken or skip that. **The private key stays off the server, out of the plugin, Git and the chat**; the owner signs.
- Licence key only for paid plugins (`license_key`, `<PREFIX>_LICENSE_KEY` or the option `<prefix>_license_key`). An expired licence stops updates; it never locks the site, its data or its orders.
- If the plugin has another updater already, stop and ask before replacing it.

The client's README is the source for details: `smartwp-update-client/wp-client/README.md`.

## WordPress.org

Only when that is the goal: `readme.txt`, GPL-compatible code, no own updater, no remote scripts, no tracking without consent, readable source for built files. Use the `wp-plugin-directory-guidelines` skill.
