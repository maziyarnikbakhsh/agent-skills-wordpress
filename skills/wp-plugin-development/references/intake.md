# Questions before a new plugin

Ask only for a new plugin or a large feature. A bug fix, a small change or a request that already gives the answers gets no questions. Never ask what the code, the site or the project's `CLAUDE.md` can tell you.

Ask in the user's language, all in one round, each with a recommended answer, so that "yes" accepts everything. At most seven:

1. **Goal:** what must be possible afterwards that is not possible now? One sentence, and one thing that is out of scope.
2. **Users:** who uses it: administrators, shop managers, customers, visitors? This decides the capabilities.
3. **Brand:** Smart Nik, AzarPixel or a client (table below)?
4. **Languages:** one language, WPML or Polylang? Which texts does the owner type and need translated?
5. **WooCommerce:** not needed, optional or required? Does it touch orders, checkout, prices, payment, shipping or emails?
6. **Data:** what is stored, is it personal, how long is it kept?
7. **Delivery:** own updates (SmartWP), handed to a client, or WordPress.org? Free or paid?

Then write a short plan and wait for the go: screens, entry points (routes, AJAX actions, shortcodes, cron), stored data, capabilities, and what will be tested.

## Brand profiles

| | Smart Nik (default) | AzarPixel | Client |
| --- | --- | --- | --- |
| Author header | Maziyar Nikbakhsh | AzarPixel | ask |
| Slug, text domain | `smart-<name>` | `apx-<name>` | `<client>-<name>` |
| Prefix (options, hooks, tables) | `smart_<name>_` or a unique short one | `apx_<name>_` | `<client>_<name>_` |
| Namespace | `Smart<Name>\` | `AzarPixel\<Name>\` | `<Client>\<Name>\` |
| Admin design | Smart Nik UI kit (`ui-kit.md`) | neutral kit (`components.md`) | core screens, or the neutral kit |
| Updates | SmartWP | ask | ask |

An existing plugin keeps its own names, whatever this table says. Prefixes have at least four characters and never start with `wp_`, `wordpress_` or `woocommerce_`.

## Lowest versions

New plugin: PHP 8.1 and WordPress 6.5, tested up to the current release. An existing plugin keeps its declared minimum; raising it is the owner's decision. Do not use a function newer than the declared minimum without a fallback.
