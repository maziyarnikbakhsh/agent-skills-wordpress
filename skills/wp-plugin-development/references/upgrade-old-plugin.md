# Improving an existing plugin

Report first, then change in small steps. No full rewrite unless the user asks for it after seeing the report. Only the admin design: `ui-upgrade.md`.

## 1. Inventory

Write down what other code and the site's data rely on:

- slug, main file, text domain, minimum versions
- options, meta keys, tables, transients, uploaded files
- shortcodes, blocks, widgets, template overrides, CSS classes used by the theme
- public hooks, functions, REST routes, AJAX actions
- cron events, capabilities, roles
- admin page slugs and field names

These names stay. Changing one needs a migration, or an alias that keeps the old name working.

## 2. Report

Findings in this order, each with file, line, effect and size of the fix:

1. Security with a real path to harm
2. Data loss, wrong amounts, fatal errors
3. Compatibility: PHP and WordPress versions, HPOS, block checkout
4. Languages: hard-coded texts, WPML, right-to-left
5. Privacy, uninstall
6. Speed
7. Structure and style

Say what was not checked. Then let the user choose what to do.

## 3. Change

- Copy or branch first; never work on a live site.
- Save how it behaves now (settings, one example of each kind of data, main screens) to compare later.
- One subject per commit. Fixes do not come mixed with reformatting.
- Security first, then a release, then the rest.
- New code follows `structure.md`; old code moves only when it is changed anyway.
- An update from the installed version with real old data is a required test.

## HPOS in an old plugin

1. Find order access with the search in `woocommerce.md`.
2. Replace post functions with order methods. Keep the same meta keys: WooCommerce moves the values itself.
3. Do screens, list columns and bulk actions for both storages.
4. Replace SQL on orders with `wc_get_orders()`.
5. Test with both storages, including orders made before the change.
6. Only then declare compatibility.
