# Release and updates

The project's own `CLAUDE.md` decides about branches, commits and pushes. Without such a rule: commit only when asked, ask before every push, never force-push, and make tags, releases and uploads only on request.

A release is finished only when three things exist and agree: the **code on GitHub**, a **version tag**, and an **installable zip** made from that tag. A plugin that lives only on one computer or one site has no history, no backup and no safe way back.

## GitHub

- **From the first day.** A new plugin gets its own repository, with the plugin folder as the root. If the plugin has no repository or no remote, say so and offer to set it up. Creating it, making it public and pushing need the user's yes. Private by default.
- **Before the first push,** look for keys, passwords, customer data, database dumps and licensed fonts or plugins, also in old commits. A secret that was pushed counts as leaked: replace the key, deleting the file is not enough.
- **`.gitignore`:** `*.zip`, `node_modules/`, `vendor/`, `.env*`, `*.log`, `*.pem`, `*.key`. The zip belongs to the GitHub Release, not to the history.
- **`README.md` and `CHANGELOG.md`** are updated in the same commit as the change.
- **One version, one tag, once.** `v1.2.0` never moves and is never used again with other content. Two different zips with the same number cannot be told apart later; make `1.2.1`.

## Steps

1. Semantic version `MAJOR.MINOR.PATCH`: breaking change, feature or fix. The same number in the plugin header, version constant, `readme.txt` (stable tag) and changelog.
2. Changelog in the user's words: what changed for them, plus security fixes and anything they must do.
3. Update translations, then all checks in `testing.md`, including the update from the previous version.
4. Commit, push, and tag that commit `v1.2.0`.
5. Build the zip from the tag and check it (below).
6. Install that zip on a clean site and try the main function.
7. GitHub Release for the tag: changelog section as the text, zip attached.
8. Upload the same zip where it is needed: Plugins → Add New → Upload, or SmartWP. Keep the previous zip for a rollback.

If the project has a release script or workflow, use that instead of steps 4 to 7.

## The zip

One format for everything: `<slug>-<version>.zip` with a single folder `<slug>/` inside. WordPress and SmartWP both take it. GitHub's own "Source code (zip)" and "Download ZIP" do **not** work: their folder carries the version or branch name, so WordPress installs a second plugin instead of updating.

What stays out is written once, in `.gitattributes`:

```text
* text=auto eol=lf

/.gitattributes    export-ignore
/.gitignore        export-ignore
/.github           export-ignore
/CLAUDE.md         export-ignore
/README.md         export-ignore
/CHANGELOG.md      export-ignore
/composer.json     export-ignore
/composer.lock     export-ignore
/package.json      export-ignore
/package-lock.json export-ignore
/phpcs.xml.dist    export-ignore
/phpstan.neon.dist export-ignore
/docs              export-ignore
/tests             export-ignore
/tools             export-ignore
```

Then, in the plugin's repository, into a `release/` folder that Git ignores through `*.zip`:

```bash
mkdir -p release
git archive --format=zip --prefix=smart-orders/ -o release/smart-orders-1.2.0.zip v1.2.0
unzip -l release/smart-orders-1.2.0.zip
unzip -p release/smart-orders-1.2.0.zip smart-orders/smart-orders.php | grep -m1 "Version:"
sha256sum release/smart-orders-1.2.0.zip
```

`git archive` takes only committed files of that tag, so an old or unsaved file cannot slip in. Built assets that are not in Git (after `npm run build`) are missing from it: commit them, or build the zip with the project's script.

Read the list before using the zip:

- one top folder, named exactly like the installed plugin's folder
- the version inside equals the file name
- present: main file, `uninstall.php`, `languages/`, `wpml-config.xml` if used, `lib/update-client/` for SmartWP, licences of bundled libraries
- absent: `.git`, `.env`, keys, dumps, logs, `node_modules`, development `vendor`, tests, demos, notes, reports, other zips

A zip once shipped the previous, vulnerable version, and another one lacked `uninstall.php`.

GitHub Release, after the user's yes:

```bash
gh release create v1.2.0 release/smart-orders-1.2.0.zip --verify-tag --title "Smart Orders 1.2.0" --notes-file release/notes-1.2.0.md
```

Without `gh`: repository → Releases → Draft a new release → choose the tag → attach the zip.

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

### Uploading a version to SmartWP

SmartWP takes the zip above when:

- every file is inside `<slug>/`, and the slug is the one registered in the dashboard
- the main file has `Plugin Name:` and `Version:`
- the version is plain `MAJOR.MINOR.PATCH` (no `-beta`) and higher than every version already there
- at most 5,000 files and 100 MB unpacked
- the update client and the `Update URI` header are in it. Otherwise the sites that install it get no further updates.

Order: upload (draft) → sign → publish to a small share of sites → watch → all sites.

- SmartWP packs the file again, so its SHA-256 can differ from the one of the local zip. Sign the exact text `<slug>:<version>:<sha256>` that the dashboard shows, not a hash calculated locally.
- The owner signs and publishes. Do not ask for the private key, and do not read it.
- A bad version: pause it, then release a higher number. Sites never install a lower one.
- The first version with the client must be installed on each site by hand; updates arrive on their own after that.

The client's README is the source for details: `smartwp-update-client/wp-client/README.md`.

## WordPress.org

Only when that is the goal: `readme.txt`, GPL-compatible code, no own updater, no remote scripts, no tracking without consent, readable source for built files. Use the `wp-plugin-directory-guidelines` skill.
