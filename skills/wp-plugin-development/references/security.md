# Security

Read this for every change that receives input, prints output, stores data or calls another service. Every rule applies to every entry point; one protected path says nothing about the next.

## Every entry point

AJAX actions, REST routes, `admin_post_*`, forms, shortcode attributes, block attributes, webhooks, cron, WP-CLI, imports, uploaded files. For each one, in this order:

1. **Who may do this?** `current_user_can()` with the narrowest capability, on the object where there is one: `current_user_can( 'edit_post', $id )`, not only `edit_posts`.
2. **Did they mean to?** Nonce: `check_admin_referer()`, `check_ajax_referer()`, or the REST cookie nonce. A nonce is not a permission check. `is_admin()` is not one either: it is true for every AJAX request.
3. **Is it theirs?** An order, file or entry ID from the request must belong to the current customer. Changing the number must not open another person's data.
4. **Is it valid?** Read named keys only, `wp_unslash()`, then convert, then validate against allowed values, lengths and ranges. On the server, also when the browser checks the same.
5. **Escape at the last moment** when printing.

```php
public static function delete_entry(): void {
	check_ajax_referer( 'smart_orders_delete_entry' );
	if ( ! current_user_can( 'manage_woocommerce' ) ) {
		wp_send_json_error( array( 'message' => __( 'You are not allowed to do this.', 'smart-orders' ) ), 403 );
	}
	$id = absint( $_POST['id'] ?? 0 );
	if ( ! $id || ! Entries::delete( $id ) ) {
		wp_send_json_error( array( 'message' => __( 'The entry was not found.', 'smart-orders' ) ), 404 );
	}
	wp_send_json_success();
}
```

## REST

- Every route has a `permission_callback`. `__return_true` only for data that is really public, with a comment that says so.
- `args` with `type`, `required`, `enum`, `maxLength`, `minimum`, `maximum`; `sanitize_callback` where the type is not enough.
- Errors: `WP_Error` with a status, without SQL, paths or tokens. `rest_authorization_required_code()` gives 401 or 403.
- More: the `wp-rest-api` skill.

## Output

| Place | Function |
| --- | --- |
| Text in HTML | `esc_html()`, `esc_html__()` |
| Attribute | `esc_attr()` |
| Link or image address | `esc_url()`; stored or redirected: `esc_url_raw()` |
| Textarea | `esc_textarea()` |
| HTML from an editor | `wp_kses_post()` or `wp_kses()` with an allowed list |
| Data for JavaScript | `wp_add_inline_script( $handle, 'const x = ' . wp_json_encode( $data ), 'before' )` |
| CSS value from a setting | allow a pattern only: `sanitize_hex_color()`, a number with a unit, a known keyword |

In JavaScript, `textContent` for text; no `innerHTML` with data. Translations and database values are escaped too.

## Database

Values through `$wpdb->prepare()`. Names through `%i` or an allowed list. `esc_sql()` does not make an unquoted value safe. For `IN ( … )`, build one placeholder per value.

## Files

- Upload: `wp_handle_upload()` with an explicit `mimes` list, a size limit, and `wp_check_filetype_and_ext()`. Never trust the name or type sent by the browser. No SVG or HTML without sanitizing.
- Private files: random name, outside the web root where possible, sent by PHP after a permission check. A `.htaccess` rule does nothing on Nginx.
- Paths from a request: never use them directly. Take an ID and look the path up, or compare `realpath()` with the allowed folder.
- No `include` with a variable that came from a request, and no `unserialize()` on data from outside: use JSON.

## Calls to other addresses (SSRF)

An address typed by a user is fetched only with `wp_safe_remote_*()`, over HTTPS, and against a list of allowed hosts where possible. Redirects: `wp_safe_redirect()` followed by `exit`.

## Public forms and cached pages

- A nonce in a cached page expires while the page is still served, and is the same for all visitors. Fetch a fresh one by REST, or use a signed, single-use token with a time limit.
- Rate limit with an atomic counter. A strict limit per IP address blocks a whole office or mobile network: combine it with a form or account key and show a clear message for 429.
- Use `REMOTE_ADDR`. Read `X-Forwarded-For` or `CF-Connecting-IP` only when the owner says which proxy stands in front; anyone can send these headers.
- Honeypots and time checks: log the refusal. A silent "success" hides lost messages from real people.
- One-time codes: `random_int()`, stored hashed, short life, few attempts, compared with `hash_equals()`. The same answer whether or not the account exists.

## Exports and imports

- CSV: a cell starting with `=`, `+`, `-`, `@`, tab or carriage return can run as a formula in Excel. Prefix it with `'`, but leave real phone numbers (`+98…`) and negative numbers readable: check them by pattern first.
- Import: check the structure, types, sizes and allowed values of the whole file before saving anything. It passes through the same sanitizer as the form.
- Exports need a capability, a nonce, and pages instead of 10,000 rows at once.

## Secrets

- API keys: a constant in `wp-config.php` first, an option with `autoload` off second. Show only the last four characters and never print the full value in HTML, JavaScript, logs, REST or exports.
- An empty key field on save means "keep the old one".
- Payment and signing keys never go in the plugin, in Git or in a chat. Only public keys ship.
- Logs: no passwords, codes, tokens, card data or full personal data. Not in a public folder.

## Webhooks and callbacks

Verify the signature over the raw body with `hash_equals()`, refuse old timestamps, and handle the same event twice without doing the work twice. Never believe an amount or a "paid" status from the browser (`woocommerce-gateways.md`).

## Review before delivery

1. List all entry points: search for `wp_ajax_`, `admin_post_`, `register_rest_route`, `add_shortcode`, `register_block_type`, `woocommerce_api_`, `$_GET`, `$_POST`, `$_REQUEST`, `$_COOKIE`, `$_FILES`, `php://input`.
2. Check the five steps above for each and write the result down.
3. List the dangerous endings: `$wpdb->`, `echo`, `innerHTML`, `file_put_contents`, `unlink`, `include`, `unserialize`, `wp_remote_`, `wp_redirect`, `eval`, `exec`. Follow each input to them.
4. Report only what has a real path from an attacker to a result. Say what was not checked.

For a separate review: `apx-security-review`, `wordpress-devkit:security-audit` or `claude-security` when installed.

Sources: https://developer.wordpress.org/apis/security/, https://developer.wordpress.org/apis/security/nonces/, https://developer.woocommerce.com/docs/best-practices/security/security-best-practices/
