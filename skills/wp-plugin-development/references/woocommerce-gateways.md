# Payment, shipping, emails, multi-currency

Read `woocommerce.md` first. Checked against the vendors' documentation on 2026-12-24.

## Payment gateway

A class that extends `WC_Payment_Gateway`, added with the `woocommerce_payment_gateways` filter. Prefer a gateway where the customer pays on the provider's page: card numbers never touch the site.

`process_payment( $order_id )` returns `array( 'result' => 'success', 'redirect' => $url )`. On failure add a notice with `wc_add_notice()` and return `array( 'result' => 'failure' )`.

**The callback decides, not the browser.** In this order:

1. Read the order and the transaction ID from the request, and check that this transaction was started for this order (saved in order meta in `process_payment()`).
2. Already paid (`$order->is_paid()`)? Stop politely. Callbacks arrive twice.
3. Take a lock for this order, so two callbacks at once do not both continue.
4. Ask the provider's server to verify the transaction (server to server, with the secret key), or check the webhook signature over the raw body.
5. Compare **amount and currency** from the provider with the order.
6. `$order->payment_complete( $transaction_id )`. It sets the status and reduces stock. Add a note with the reference number.
7. Anything unclear: `on-hold` with a note, never "paid" and never silently cancelled.

- Address: `WC()->api_request_url( 'smart_gateway' )` with the hook `woocommerce_api_smart_gateway`, or a REST route. It works without a login, so everything in it comes from strangers.
- The order key (`$order->key_is_valid( $key )`) shows that a visitor belongs to the order. It does not show that money arrived.
- Refunds: `'refunds'` in `$this->supports` and `process_refund()`; return a `WP_Error` with the provider's reason.
- Test mode is clearly visible, with separate keys.
- Log with `wc_get_logger()` and the plugin's own `source`, without keys, card data or full responses.
- A provider that does not answer: the order stays pending, and a scheduled job asks again.

**Checkout block:** without this the method does not appear there.

```php
use Automattic\WooCommerce\Blocks\Payments\Integrations\AbstractPaymentMethodType;

final class BlockMethod extends AbstractPaymentMethodType {

	protected $name = 'smart_gateway'; // Same as the gateway's ID.

	public function initialize() {
		$this->settings = get_option( 'woocommerce_smart_gateway_settings', array() );
	}

	public function is_active() {
		return filter_var( $this->get_setting( 'enabled', false ), FILTER_VALIDATE_BOOLEAN );
	}

	public function get_payment_method_script_handles() {
		wp_register_script( 'smart-gateway-blocks', $url, array( 'wc-blocks-registry', 'wc-settings', 'wp-element', 'wp-html-entities' ), VERSION, true );
		return array( 'smart-gateway-blocks' );
	}

	public function get_payment_method_data() {
		return array( // Public: visible to every visitor. No keys.
			'title'       => $this->get_setting( 'title' ),
			'description' => $this->get_setting( 'description' ),
			'supports'    => array( 'products' ),
		);
	}
}

add_action(
	'woocommerce_blocks_payment_method_type_registration',
	static fn( $registry ) => $registry->register( new BlockMethod() )
);
```

```js
( () => {
	const settings = window.wc.wcSettings.getSetting( 'smart_gateway_data', {} );
	const { createElement } = window.wp.element;
	const text = ( value ) => window.wp.htmlEntities.decodeEntities( value || '' );
	const Content = () => createElement( 'span', null, text( settings.description ) );

	window.wc.wcBlocksRegistry.registerPaymentMethod( {
		name: 'smart_gateway',
		label: createElement( 'span', null, text( settings.title ) ),
		ariaLabel: text( settings.title ),
		content: createElement( Content ),
		edit: createElement( Content ),
		canMakePayment: () => true,
		supports: { features: settings.supports || [] },
	} );
} )();
```

The block checkout then calls the same `process_payment()`.

## Shipping method

- Extend `WC_Shipping_Method` inside `woocommerce_shipping_init`, register with `woocommerce_shipping_methods`, support `shipping-zones` and `instance-settings`.
- `calculate_shipping( $package )` runs often: cache answers of remote services by address and contents, use a short timeout, and have a fallback price or show no rate.
- `$this->add_rate()` with `id => $this->get_rate_id()`. WooCommerce adds the tax.
- Weight and size in the shop's units: convert with `wc_get_weight()` and `wc_get_dimension()`.

## Emails

- Extend `WC_Email`, register with `woocommerce_email_classes`. Templates in `templates/emails/` and `templates/emails/plain/`, loaded with `wc_get_template_html()` and `template_base`, so a theme can override them.
- In `trigger()`: `setup_locale()`, build and send, `restore_locale()`.
- Send from order status hooks, once per order.
- WooCommerce's block email editor: opt in with the `woocommerce_transactional_emails_for_block_editor` filter and a block template. Optional.

## Multi-currency and order language (WPML for WooCommerce)

- `wcml_raw_price_amount` converts an amount in the shop's main currency to the visitor's: `apply_filters( 'wcml_raw_price_amount', $amount, $currency )`. Use it for the plugin's own fixed amounts (fees, limits, free-shipping threshold). Product prices are already converted: converting them again is the usual mistake.
- AJAX actions that return prices: add the action name with `wcml_multi_currency_ajax_actions`.
- Existing orders: always `$order->get_currency()` and the amounts saved in the order. Never convert them again.
- Reports: do not add up amounts in different currencies.
- Messages about an order use the order's language. WPML for WooCommerce saves it in the order meta `wpml_language`: read it with `$order->get_meta( 'wpml_language' )`, and fall back to the site language when it is empty. Verify this on the site, because it is not part of the documented hooks.
- Without the add-on the filters return their input, so no extra check is needed.

Sources: https://developer.woocommerce.com/docs/features/payments/payment-gateway-api/, https://developer.woocommerce.com/docs/block-development/extensible-blocks/cart-and-checkout-blocks/checkout-payment-methods/payment-method-integration/, https://developer.woocommerce.com/docs/features/shipping/shipping-method-api/, https://developer.woocommerce.com/docs/features/email/email-editor-integration/, https://wpml.org/documentation/support/wcml-hooks-reference/
