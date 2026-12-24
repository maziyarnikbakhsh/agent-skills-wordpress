# Checks before "done"

Report every check as **pass**, **fail** or **not run**, with the reason. A check that did not run is never a pass, and a plugin with a failed or missing required check is not "ready".

Use the project's own commands first (`composer.json`, `package.json`, `tools/`, CI file). Do not install tools without asking: they take several hundred MB and a lot of data. If a tool is missing, do the rest, review by hand, and report "not run".

| Check | Required | How |
| --- | --- | --- |
| PHP syntax | always | `php -l` for every file, with the lowest supported version if available |
| Coding standard | always | `phpcs` with `WordPress` and `PHPCompatibilityWP` |
| Static analysis | new plugin, large change | PHPStan with `szepeviktor/phpstan-wordpress`, level 6 or the project's (`wp-phpstan` skill) |
| Security review | always | the list at the end of `security.md` |
| Behaviour | always | the steps below in a real WordPress |
| Automated tests | rules, calculations, permissions, fixed bugs | PHPUnit, or the project's own runner |
| WooCommerce | if used | the list in `woocommerce.md` |
| Languages | if multilingual | the list in `wpml-polylang.md` |
| Personal data | if stored | export and erase, `privacy.md` |
| Screens | if changed | Persian and English, light and dark, phone and desktop, keyboard |
| Plugin Check | WordPress.org; useful for all | `wp plugin check <slug>` (`wp-plugin-directory-guidelines` skill) |

A local WordPress without Docker: the `wp-playground` skill. Playground uses SQLite, so also test own SQL (indexes, `ON DUPLICATE KEY`, transactions) on MySQL or MariaDB before release. Never test on a live site.

## Behaviour, step by step

With `WP_DEBUG_LOG` on and an empty log at the end:

1. Activate on a clean site: no output, no notice.
2. Save every setting; reload; save again without changes: the stored value stays the same.
3. Do the main task as each kind of user: visitor, customer, editor, administrator.
4. Try what must fail: no nonce, wrong nonce, too low a role, another person's ID, empty, very long, Persian digits, `<script>`, quotes.
5. Send the same request twice quickly.
6. Update from the last released version with real old data.
7. Turn off WooCommerce or the language plugin: no fatal error.
8. Deactivate, activate, and delete with "delete data" off and on.

## Coding standard file

```xml
<?xml version="1.0"?>
<ruleset name="Smart Orders">
	<file>.</file>
	<exclude-pattern>/(vendor|node_modules|dist|lib)/*</exclude-pattern>
	<arg name="extensions" value="php"/>
	<config name="minimum_wp_version" value="6.5"/>
	<config name="testVersion" value="8.1-"/>
	<rule ref="WordPress">
		<exclude name="WordPress.Files.FileName"/>
	</rule>
	<rule ref="PHPCompatibilityWP"/>
</ruleset>
```

Every `phpcs:ignore` names one rule and gives a reason. Do not silence a security rule to get a clean report.

## Report

```text
Plugin 1.2.0, WordPress 7.2, PHP 8.3, WooCommerce 11.4
PASS     syntax, coding standard, settings, permissions, HPOS
FAIL     block checkout: the field is not saved (src/Checkout.php:88)
NOT RUN  WPML: no licence on this machine; checked by reading only
Ready for release: no
```
