# Plugin structure

For a new plugin, or when moving an old one in steps. An existing plugin keeps its own layout unless the user asks for a refactor.

```text
smart-orders/
├─ smart-orders.php      header, constants, autoloader, lifecycle hooks, boot; nothing else
├─ uninstall.php
├─ wpml-config.xml       only with translatable options, meta, types or blocks
├─ readme.txt            only for WordPress.org
├─ src/                  namespaced classes, one per file
│  ├─ autoload.php
│  ├─ Plugin.php         connects the parts
│  ├─ Installer.php      activation and data upgrades
│  ├─ Settings.php
│  └─ Support/Language.php
├─ assets/               built CSS and JS
├─ languages/
└─ tests/                not in the release zip
```

## Rules

- **Namespace and prefix on everything global:** options, meta keys, transients, hooks, cron hooks, tables, REST namespace, AJAX actions, script handles, CSS classes, JS globals, shortcodes, nonce actions. Namespaces protect only PHP names.
- **No side effects while files load.** The main file registers hooks; work happens in them. No queries and no `current_user_can()` before `init`.
- **Each part registers its own hooks** in one `register()` method called from `Plugin::boot()`. No service container for a small plugin.
- **Load by context:** admin code on admin hooks, assets only on the screen or page that uses them.
- **No runtime Composer packages.** Two plugins with different versions of one library break each other. If a library is truly needed, prefix its namespace (PHP-Scoper or Strauss). Composer is fine for development tools.
- **`defined( 'ABSPATH' ) || exit;`** in every PHP file except `uninstall.php`, which checks `WP_UNINSTALL_PLUGIN`.
- **SQL in one class per table.** Business rules do not print HTML; templates do not query.

## Main file

```php
<?php
/**
 * Plugin Name:       Smart Orders
 * Description:       One plain sentence.
 * Version:           1.0.0
 * Requires at least: 6.5
 * Requires PHP:      8.1
 * Requires Plugins:  woocommerce
 * Author:            Maziyar Nikbakhsh
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       smart-orders
 * Domain Path:       /languages
 */

namespace SmartOrders;

defined( 'ABSPATH' ) || exit;

const VERSION = '1.0.0';
const FILE    = __FILE__;

require_once __DIR__ . '/src/autoload.php';

register_activation_hook( __FILE__, array( Installer::class, 'activate' ) );
register_deactivation_hook( __FILE__, array( Installer::class, 'deactivate' ) );
add_action( 'plugins_loaded', array( Plugin::class, 'boot' ) );
```

`Requires Plugins` (WordPress 6.5+) only when the plugin is useless without the other one. It stops activation, but not a missing or broken dependency later, so `boot()` still checks `class_exists( 'WooCommerce' )`. For optional integrations, check at run time and leave the header out.

```php
// src/autoload.php: SmartOrders\Support\Language => src/Support/Language.php
spl_autoload_register(
	static function ( $class_name ) {
		if ( ! str_starts_with( $class_name, 'SmartOrders\\' ) ) {
			return;
		}
		$file = __DIR__ . '/' . str_replace( '\\', '/', substr( $class_name, strlen( 'SmartOrders\\' ) ) ) . '.php';
		if ( is_readable( $file ) ) {
			require_once $file;
		}
	}
);
```

File names are case-sensitive on the server but not on Windows or macOS: the name must match the class exactly.

## Public hooks

Offer a filter or action where a site really needs to change behaviour. Name it `<prefix>_<what>`, document its parameters, and treat it as a promise: renaming one is a breaking change (`apply_filters_deprecated()`, `do_action_deprecated()`).

Source: https://developer.wordpress.org/plugins/plugin-basics/ and https://developer.wordpress.org/plugins/plugin-basics/header-requirements/
