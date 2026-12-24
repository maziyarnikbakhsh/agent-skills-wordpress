# Personal data

Required when the plugin stores anything about a person: name, email, phone, IP address, address, messages, order details, files, tracking IDs.

- **Collect less.** Do not store the IP address or browser unless a feature needs it. Offer a switch to turn it off.
- **Keep it for a limited time.** A setting for automatic deletion, done by a daily job in batches.
- **Exporter and eraser.** Tools → Export / Erase Personal Data must include this plugin.
- **Policy text.** `wp_add_privacy_policy_content()` on `admin_init`: what is stored, why, how long, who receives it.
- **Other services.** Name every service that receives data, and send nothing before the owner turns it on. No tracking of the plugin's users without a clear opt-in.
- **Access.** Only the people who need it see it, and lists show no more than necessary.

```php
add_filter( 'wp_privacy_personal_data_exporters', static function ( array $exporters ): array {
	$exporters['smart-orders'] = array(
		'exporter_friendly_name' => __( 'Smart Orders', 'smart-orders' ),
		'callback'               => array( Privacy::class, 'export' ),
	);
	return $exporters;
} );

public static function export( $email, $page = 1 ): array {
	$rows = Entries::for_email( (string) $email, (int) $page, 100 );
	return array(
		'data' => array_map( array( self::class, 'export_item' ), $rows ), // group_id, group_label, item_id, data[] of name and value.
		'done' => count( $rows ) < 100,
	);
}
```

The eraser (`wp_privacy_personal_data_erasers`) returns `items_removed`, `items_retained`, `messages` and `done`.

- Erase in batches **from the start each time**. Using `$page` as an offset skips rows, because the erased ones are already gone.
- Keep what the law requires (orders, invoices), return `items_retained => true` and say why in `messages`.
- WooCommerce exports and erases its own order data. Add only the plugin's own order meta: `woocommerce_privacy_export_order_personal_data` and `woocommerce_privacy_remove_order_personal_data`.
- Files are erased with their rows.

Test: create data for one address, export it, erase it, check that it is gone and that another person's data is still there.

This covers the technical side. The legal text and the retention period are the site owner's decision.

Sources: https://developer.wordpress.org/plugins/privacy/adding-the-personal-data-exporter-to-your-plugin/, https://developer.wordpress.org/plugins/privacy/adding-the-personal-data-eraser-to-your-plugin/
