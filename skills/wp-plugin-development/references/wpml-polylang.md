# WPML and Polylang

Checked against the vendors' documentation on 2026-12-24. The plugin must work without either of them, and nothing outside one class may know which is installed.

## What needs what

| Content | Do this |
| --- | --- |
| Fixed texts in the code | normal translation functions (`i18n.md`) |
| Texts in an option | `admin-texts` in `wpml-config.xml` |
| Texts in own tables or built at run time | register and translate by hook |
| Custom post types, taxonomies | `custom-types`, `taxonomies` in `wpml-config.xml` |
| Post meta | `custom-fields` with the right action |
| Saved IDs of pages, products, terms | convert before use |
| Emails | switch to the recipient's language |
| Rows in own tables that belong to a language | a `language` column, and filter on it |

## wpml-config.xml

In the plugin's root folder. Polylang reads the same file.

```xml
<wpml-config>
	<custom-types>
		<custom-type translate="1">smart_offer</custom-type>
	</custom-types>
	<taxonomies>
		<taxonomy translate="1">smart_offer_type</taxonomy>
	</taxonomies>
	<custom-fields>
		<custom-field action="translate">_smart_offer_note</custom-field>
		<custom-field action="copy">_smart_offer_limit</custom-field>
		<custom-field action="copy-once">_smart_offer_color</custom-field>
		<custom-field action="ignore">_smart_offer_views</custom-field>
	</custom-fields>
	<admin-texts>
		<key name="smart_orders_settings">
			<key name="message" />
			<key name="terms_page" type="post-ids" sub-type="page" />
		</key>
	</admin-texts>
</wpml-config>
```

- `translate`: the translator writes it. `copy`: always the same as the original. `copy-once`: starts the same, then free. `ignore`: left alone.
- List only texts people read. Never API keys, switches, codes or private data: they would appear in the translation screens.
- `*` works in sub-keys, not in the option name itself.
- `type="post-ids"` or `taxonomy-ids` converts saved IDs on the front end (WPML 4.8+). Without it, convert them in code.
- Update the file with every new option, meta key, post type or block.

## The language class

WPML's API is made of hooks, so calls are safe without WPML: a filter returns its input. Polylang answers part of the WPML API; its own functions are used where that matters.

```php
final class Language {

	/** "fa", or '' on a site with one language. */
	public static function current(): string {
		if ( function_exists( 'pll_current_language' ) ) {
			return (string) pll_current_language();
		}
		$code = apply_filters( 'wpml_current_language', null );
		return is_string( $code ) && 'all' !== $code ? $code : '';
	}

	/** ID of the translation, or the same ID when there is none. $type: post type or taxonomy name. */
	public static function object_id( int $id, string $type, ?string $language = null ): int {
		if ( function_exists( 'pll_get_post' ) ) {
			$found = taxonomy_exists( $type ) ? pll_get_term( $id, $language ?? '' ) : pll_get_post( $id, $language ?? '' );
			return $found ? (int) $found : $id;
		}
		return (int) apply_filters( 'wpml_object_id', $id, $type, true, $language );
	}

	/** Call when the text is saved. */
	public static function register_text( string $name, string $value ): void {
		do_action( 'wpml_register_single_string', 'smart-orders', $name, $value );
	}

	/** Call when the text is shown. */
	public static function translate( string $name, string $value, ?string $language = null ): string {
		return (string) apply_filters( 'wpml_translate_single_string', $value, 'smart-orders', $name, $language );
	}
}
```

- The fourth argument `true` in `wpml_object_id` returns the original when a translation is missing. Without it the result is `null`, and a link or product disappears.
- `register_text()` runs on save, not on every page view. Domain and name must be exactly the same in both calls. An option listed in `admin-texts` needs neither call.
- `wpml_register_single_string` and `wpml_translate_single_string` need WPML's String Translation add-on.
- Do not call `icl_*` functions or read WPML's tables.

## Traps

- **Product or page ID in a setting:** compare after converting, or a rule for one product fails in the other language.
- **Stock, limits, counters:** each translated product is its own post. Save per original product: convert the ID to the default language first.
- **Queries:** `suppress_filters => true` (the default of `get_posts()`) switches the language filter off. Decide on purpose.
- **AJAX, REST, cron:** the language may be the default one. Send the language code from the page, check it against the active languages, and switch with `wpml_switch_language`, then switch back.
- **Caches:** the language is part of every cache key that holds text, links or prices.
- **Links:** `get_permalink( Language::object_id( $id, 'page' ) )`. Do not build addresses by hand; languages may be folders, domains or parameters.
- **Emails:** open and close the language scope, also when sending fails:

```php
do_action( 'wpml_switch_language_for_email', $email );
try {
	wp_mail( $email, $subject_builder(), $body_builder() ); // Build the texts inside the scope.
} finally {
	do_action( 'wpml_restore_language_from_email' );
}
```

- For customers of a shop, use the language of the order rather than the current page (`woocommerce-gateways.md`).
- **Activation order:** never decide by plugin load order; ask on `init` or later.

## Tests

Without any language plugin, then with two languages, one of them right-to-left:

- settings text shown in both languages, original shown when a translation is missing
- saved page and product IDs lead to the right language
- the action works from AJAX or REST in the second language
- the email arrives in the recipient's language, and the next email in its own

WPML is a paid plugin. If it was not available, say in the report: "written to WPML's documented API, **not tested with WPML**". A test with Polylang or with fake hooks does not change that sentence.

Sources: https://wpml.org/documentation/support/wpml-coding-api/wpml-hooks-reference/, https://wpml.org/documentation/support/language-configuration-files/, https://polylang.pro/documentation/support/developers/function-reference/
