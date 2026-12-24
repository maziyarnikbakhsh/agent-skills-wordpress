# WooCommerce

Checked against WooCommerce's documentation on 2026-12-24 (current version 11.4). Every plugin that touches orders or checkout supports **both order storages** (HPOS and posts) and **both checkouts** (block and shortcode), or says clearly that it does not.

## Loading

- `Requires Plugins: woocommerce` when it is required. Check `class_exists( 'WooCommerce' )` on `plugins_loaded`; use WooCommerce functions from `woocommerce_init` on.
- Headers `WC requires at least` and `WC tested up to`, with versions really tested. The second one also makes WooCommerce show compatibility warnings.
- Capability: `manage_woocommerce` for settings, `edit_shop_orders` for orders.

## Declaring compatibility

In the main file. It is a promise to the shop, so add each line only after testing it:

```php
add_action(
	'before_woocommerce_init',
	static function () {
		if ( class_exists( \Automattic\WooCommerce\Utilities\FeaturesUtil::class ) ) {
			\Automattic\WooCommerce\Utilities\FeaturesUtil::declare_compatibility( 'custom_order_tables', __FILE__, true );
			\Automattic\WooCommerce\Utilities\FeaturesUtil::declare_compatibility( 'cart_checkout_blocks', __FILE__, true );
		}
	}
);
```

Not compatible yet? Pass `false`: the shop gets a warning instead of a silent failure.

## Orders (HPOS)

Orders may not be posts. Never use post functions or `wp_posts` queries for them.

| Instead of | Use |
| --- | --- |
| `get_post( $id )` | `wc_get_order( $id )`, and check for `false` and refunds |
| `get_post_meta( $id, … )` | `$order->get_meta( '_key' )` |
| `update_post_meta( $id, … )` | `$order->update_meta_data( '_key', $value ); $order->save();` |
| `WP_Query`, `get_posts()` with `shop_order` | `wc_get_orders()` with a limit |
| `get_post_type( $id )` | `OrderUtil::get_order_type( $id )`, `OrderUtil::is_order( $id )` |
| `save_post_shop_order` | `woocommerce_process_shop_order_meta`, or `woocommerce_update_order` for every change |
| `wp_posts` in SQL | `wc_get_orders()`; for reports `wc_order_stats` |
| link by `post.php?post=` | `$order->get_edit_order_url()` |

`OrderUtil` is `Automattic\WooCommerce\Utilities\OrderUtil`. Call `save()` once after all changes. Calling it inside `woocommerce_update_order` starts an endless loop unless guarded.

Order screens have different hooks for each storage:

```php
add_action( 'add_meta_boxes', static function () {
	$screen = \Automattic\WooCommerce\Utilities\OrderUtil::custom_orders_table_usage_is_enabled()
		? wc_get_page_screen_id( 'shop-order' )
		: 'shop_order';
	add_meta_box( 'smart-orders', __( 'Smart Orders', 'smart-orders' ), 'smart_orders_box', $screen, 'side' );
} );

function smart_orders_box( $post_or_order ) {
	$order = $post_or_order instanceof WP_Post ? wc_get_order( $post_or_order->ID ) : $post_or_order;
	// Only $order from here on.
}
```

| | Posts | HPOS |
| --- | --- | --- |
| Add a list column | `manage_edit-shop_order_columns` | `manage_woocommerce_page_wc-orders_columns` |
| Print it | `manage_shop_order_posts_custom_column` (post ID) | `manage_woocommerce_page_wc-orders_custom_column` (order) |
| Bulk actions | `bulk_actions-edit-shop_order` | `bulk_actions-woocommerce_page_wc-orders` |

To find old code, search for `get_post_meta|update_post_meta|add_post_meta|delete_post_meta|get_post\(|WP_Query|get_posts|shop_order|save_post|wp_insert_post|\$wpdb` and look at each match: does it concern an order?

## Products, prices, stock

- `wc_get_product()`, getters and setters, then `save()`. Never write `_price` or `_stock` directly: lookup tables and caches go out of step.
- Prices are strings. Calculate with `wc_get_price_decimals()` and `wc_format_decimal()`; print with `wc_price()`.
- `wc_get_price_to_display()` follows the shop's tax setting.
- Changing cart prices: `woocommerce_before_calculate_totals`, from the original price each time, because it runs several times per request.
- Stock: `wc_update_product_stock()`, which is safe when two people buy at once.

## Checkout: both kinds

The block checkout ignores `woocommerce_checkout_fields`, `woocommerce_after_order_notes`, `woocommerce_checkout_process`, the templates in `checkout/` and jQuery events such as `update_checkout`.

| Need | Shortcode checkout | Block checkout |
| --- | --- | --- |
| Extra field | `woocommerce_checkout_fields` | `woocommerce_register_additional_checkout_field()` (WooCommerce 8.9+) |
| Check before the order | `woocommerce_after_checkout_validation` | field validation, or `woocommerce_store_api_checkout_update_order_from_request` with an exception |
| After the order is placed | `woocommerce_checkout_order_processed` | `woocommerce_store_api_checkout_order_processed` |
| Extra cost | `woocommerce_cart_calculate_fees` | the same |
| Own content | template hooks | slot fills, or an inner block with `IntegrationInterface` |
| Payment method | `WC_Payment_Gateway` | the same class plus a registered block method (`woocommerce-gateways.md`) |

```php
add_action( 'woocommerce_init', static function () {
	if ( ! function_exists( 'woocommerce_register_additional_checkout_field' ) ) {
		return;
	}
	woocommerce_register_additional_checkout_field(
		array(
			'id'       => 'smart-orders/gift-message',
			'label'    => __( 'Gift message', 'smart-orders' ),
			'location' => 'order', // Or "contact" and "address", which are saved to the customer too.
			'type'     => 'text',  // Or "select", "checkbox", "date".
		)
	);
} );
```

Put the rule itself in one method and call it from both hooks. Do not copy it.

- React to payment with `woocommerce_payment_complete` and the status hooks, not with the thank-you page: customers close it, or open it twice.
- Work done once per order (points, codes, messages): set a marker on the order and check it first.

## Tests

HPOS and posts, block and shortcode checkout, guest and customer, simple and variable product, coupon, tax, shipping, refund, cancelled order, order made by hand in the admin. With PHP errors logged.

Sources: https://developer.woocommerce.com/docs/features/orders/high-performance-order-storage/recipe-book/, https://developer.woocommerce.com/docs/block-development/extensible-blocks/cart-and-checkout-blocks/, https://developer.woocommerce.com/docs/block-development/tutorials/how-to-additional-checkout-fields-guide/
