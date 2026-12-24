# Activation, updates, deactivation, uninstall

| Moment | Does | Never |
| --- | --- | --- |
| Activation | create tables, add default options and capabilities | print output, redirect in bulk activation, call remote services |
| Update | run missing upgrade steps | rely on the activation hook: it does not run on updates |
| Deactivation | remove cron events and scheduled actions, flush rewrite rules | delete data |
| Uninstall | delete data **if the owner turned that on** | delete by default, or touch anything not created by the plugin |

- Register activation and deactivation hooks at the top level of the main file, not inside another hook.
- Rewrite rules: register them first, then `flush_rewrite_rules()` once. Never on every request.
- The activation callback receives `$network_wide`. On a network, loop over the sites, and also cover sites created later: the upgrade check below does that.

## Upgrades

Store a number and run the missing steps on `plugins_loaded` or `admin_init`:

```php
public static function maybe_upgrade(): void {
	$from = (int) get_option( 'smart_orders_db_version', 0 );
	if ( $from >= self::DB_VERSION ) {
		return;
	}
	if ( $from < 1 ) {
		self::create_tables();
	}
	if ( $from < 2 ) {
		self::rename_status_values();
	}
	update_option( 'smart_orders_db_version', self::DB_VERSION, true );
}
```

- Two requests can arrive together: every step must be safe to run twice.
- Large tables: change rows in batches in the background (`data-and-cron.md`), not in one page load.
- Keep reading the old format until the migration is finished. Do not delete old data in the same release that copies it, so a rollback still works.

## Uninstall

A "Delete all data when the plugin is deleted" setting, off by default. `uninstall.php`:

```php
defined( 'WP_UNINSTALL_PLUGIN' ) || exit;

$settings = get_option( 'smart_orders_settings' );
if ( ! is_array( $settings ) || empty( $settings['delete_data'] ) ) {
	return;
}
// Options, tables, post/user/order meta, transients, cron events, capabilities, uploaded files. Per site on a network.
```

- Keep a list of everything the plugin stores, and check `uninstall.php` against it on every release. Forgotten options are a common mistake.
- `uninstall.php` runs without the plugin loaded: include what it needs.
- Check that the file is in the release zip. It was once missing from one, and the setting then did nothing.
- Records the shop must keep by law (orders, invoices) stay.

Sources: https://developer.wordpress.org/plugins/plugin-basics/activation-deactivation-hooks/, https://developer.wordpress.org/plugins/plugin-basics/uninstall-methods/
