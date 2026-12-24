# Data, background work, performance

## Where to store it

| Data | Place |
| --- | --- |
| Settings | one array option; `autoload` on only if needed on most pages |
| Content the owner edits, with a URL or translations | custom post type, taxonomy |
| A few values about a post, user or product | meta |
| Anything about an order | the order object, never post meta (`woocommerce.md`) |
| Many rows, own searches, logs, counters | own table |
| Temporary results | object cache or transient; it may vanish at any time |

Large or fast-growing values never go in options: without a persistent object cache, transients are options too, and counters or cached searches fill `wp_options`.

## Own table

- `dbDelta()`: one field per line, two spaces after `PRIMARY KEY`, `KEY` with a name, `$wpdb->get_charset_collate()`. It adds columns but does not remove or rename them.
- An index for every column used in `WHERE` and `ORDER BY` on a large table. Text columns in an index: at most 191 characters.
- `UNIQUE` keys enforce "only once". Checking first and inserting afterwards fails when two requests come together.
- Dates in UTC (`current_time( 'mysql', true )`), money as decimal or as the smallest unit in an integer, never float.
- `$wpdb->prepare()` with `%s`, `%d`, `%f`, and `%i` for table and column names (WordPress 6.2+). `ORDER BY` direction and columns come from an allowed list.
- `LIKE`: `'%' . $wpdb->esc_like( $term ) . '%'` passed as a parameter.
- Check the result: `$wpdb->insert()` returns `false` on failure.
- Several writes that belong together: a transaction, and roll back on failure.
- Saving a list (questions, fields, rows): update by stable ID, insert new ones, delete removed ones. Deleting everything and inserting again breaks every reference to the old IDs.

## Background work

- **WP-Cron** for simple repeating jobs. It runs only when the site has visitors, so late or doubled runs are normal.
- **Action Scheduler** (part of WooCommerce) for queues, retries and per-order jobs: `as_enqueue_async_action()`, `as_schedule_single_action()`, always with a group. It needs no copy of the library when WooCommerce is required.
- Jobs work in batches with a limit, continue where they stopped, and can run twice without harm.
- A lock must be atomic: `add_option()` or a `UNIQUE` key, not "read, then write". Give it an expiry time.
- Offer a way to run it by hand (WP-CLI command or a button with nonce and capability).
- Deactivation: `wp_unschedule_hook()` and `as_unschedule_all_actions( '', array(), $group )`.

## Remote services

- `wp_safe_remote_get()` / `wp_safe_remote_post()` with a timeout of about 5 to 10 seconds, never on a normal front-end page load.
- Handle all three failures: `is_wp_error()`, an HTTP status that is not 2xx, and a body that is not what you expect.
- Cache good answers, and cache failures for a short time, so a broken service does not slow every request.

## Performance limits

- No query inside a loop: prime caches (`update_meta_cache()`, `_prime_post_caches()`) or load in one query.
- No `posts_per_page => -1` on data that grows. Exports run in pages.
- No front-end asset on pages that do not use the feature; scripts with `array( 'strategy' => 'defer', 'in_footer' => true )`.
- Page caches: nothing personal, no nonce that must stay valid, in cached HTML. Load it by REST afterwards.

Deeper work: the `wp-performance` skill.

Sources: https://developer.wordpress.org/reference/functions/dbdelta/, https://developer.wordpress.org/reference/classes/wpdb/prepare/, https://actionscheduler.org/api/
