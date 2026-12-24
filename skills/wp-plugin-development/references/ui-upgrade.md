# Moving an old plugin's admin UI to the kit

For a plugin that already works and only needs the Smart Nik look. The design changes; what the plugin saves, its addresses and its hooks do not. Kit files, components and rules: `ui-kit.md`.

## Must stay the same

- Page slugs and capabilities in `add_menu_page()` / `add_submenu_page()` (bookmarks, links from other plugins and emails).
- Every `name="…"`, hidden field, form `action` and `method`, including the submit button's name when the handler reads it.
- Nonces, option groups, `admin_post_*`, `wp_ajax_*`, REST routes, option names and hooks.
- IDs, classes and `data-*` attributes that the plugin's JavaScript uses.

A form handler usually treats a missing checkbox as "off", so a field that disappears in the redesign silently changes a setting.

## Steps

### 1. Record the current state

Work on a new branch (for a plugin outside git, make a copy first). Then:

```bash
node skills/wp-plugin-development/scripts/admin_ui_inventory.mjs <plugin> --out <outside the plugin>/before.json
```

Take a screenshot of each screen. Search the plugin's JS for the selectors it uses (`getElementById`, `querySelector`, `$( '…' )`) and list them.

Agree with the user on the order of the screens and on the menu: which pages, which groups, what is at the end (normally Settings).

### 2. Install the kit

```bash
node skills/wp-plugin-development/scripts/install_ui_kit.mjs <plugin>/assets/admin <prefix> --frame <plugin>/includes --domain <text-domain>
```

`--frame` adds `class-<prefix>-frame.php` (menu, top bar, title for server-rendered pages) and `<prefix>-legacy.css` (core markup in the new look). Use a prefix the plugin does not have yet, such as `ssui`, so old and new CSS cannot collide. If the plugin autoloads by namespace, add the namespace and rename the file to suit its autoloader.

### 3. Put the frame around every screen

This alone gives most of the new look, without touching the forms.

```php
// Labels are translated, so not before init.
add_action( 'admin_menu', function () {
	Ssui_Frame::setup( array(
		'name'    => 'Smart Speed',
		'version' => SMART_SPEED_VERSION,
		'by'      => array( __( 'Maziar Nikbakhsh', 'smart-speed' ), 'https://nik.marketing' ),
		'assets'  => plugins_url( 'assets/admin/', SMART_SPEED_FILE ),
		'nav'     => array(
			'smart-speed'          => array( 'label' => __( 'Overview', 'smart-speed' ), 'url' => admin_url( 'admin.php?page=smart-speed' ), 'icon' => '<path d="M4 4h7v9H4z"/>' ),
			'smart-speed-settings' => array( 'label' => __( 'Settings', 'smart-speed' ), 'url' => admin_url( 'admin.php?page=smart-speed-settings' ), 'icon' => '<path d="M4 7h8M4 17h2"/>', 'end' => true ),
		),
	) );
} );

// Same screen check the plugin already uses, and after its old stylesheet.
add_action( 'admin_enqueue_scripts', function ( $hook ) {
	if ( false !== strpos( $hook, 'smart-speed' ) ) {
		Ssui_Frame::enqueue();
	}
}, 20 );
```

In each page callback, after the capability check:

```php
Ssui_Frame::open( 'smart-speed-settings', __( 'Settings', 'smart-speed' ) );
// the old output, without its own .wrap, <h1>, plugin header and wp-header-end
Ssui_Frame::close();
```

- Replace the outer `<div class="wrap old-class">` with `<div class="old-class">`: the old class still carries old CSS and JS selectors.
- Remove the old header and the old menu made of tabs; the frame shows both. Keep early `return`s balanced: each path that calls `open()` must call `close()`.
- **Main tabs** (`?tab=…`) become menu items: give each tab an entry with its existing URL and pass the current tab as the first argument. **Tabs inside one page** stay as `nav-tab-wrapper` or become `<a class="ssui-tab" aria-current="page">`.
- The WordPress submenu keeps its entries, so old links work.
- Notices printed as `.notice` move above the frame by themselves. On a top-level page `settings_errors()` must still be called.
- Screens drawn by WordPress (post lists, post editor, taxonomies) cannot be framed. Leave them as they are and link to them from the menu.
- Strings of the kit's own JS: see "JS strings" in `php-integration.md`; the object is `window.<prefix>L10n`, printed before the `<prefix>-ui` script.

### 4. Convert the content, screen by screen

| Old | New |
| --- | --- |
| `table.form-table` row | `.wpui-card` with `.wpui-field.wpui-field--row` per row |
| Checkbox that turns something on | `input.wpui-switch[role=switch]`, same `name` and `value` |
| 2 to 4 radios | `.wpui-segmented`, or `.wpui-choices` for providers |
| `<select multiple>` | add class `wpui-multiselect` |
| `submit_button()` at the end of a long form | `data-wpui-dirty` on the form + `.wpui-savebar` |
| `.button`, `.button-primary` | `.wpui-btn`, `.wpui-btn--primary` |
| `table.widefat` written by hand | `.wpui-table-wrap > table.wpui-table`, with `--stack` and `data-label` |
| `WP_List_Table` | keep the class; `legacy.css` styles it. Rewriting it risks sorting, bulk actions and paging |
| Saved message after a redirect | `<div data-wpui-toast="success" hidden>` |
| Start page with loose numbers | dashboard from `demo.html`, only with numbers the plugin really has |
| Inline `style`, `<style>`, `<script>` | the plugin's own CSS and JS files |

Do not redesign and refactor saving in the same step. If you find a missing nonce, capability check or escaping, report it and fix it as a separate change.

### 5. Clean up

- Delete old CSS rules once no markup uses them. While old rules with fixed colours remain, keep `'dark' => false` (the default); white boxes with light text cannot be read. Set it to `true` after the last one is gone and check each screen in dark.
- When no core markup is left, set `'legacy' => false` and delete the legacy file.
- Old rules such as `max-width` on the page wrapper make the content narrow inside the frame; remove them first.
- Translate the frame's strings. Persian: Developer: = توسعه‌دهنده: · Close menu = بستن منو · Open menu = باز کردن منو · Search sections = جستجوی بخش‌ها · Plugin sections = بخش‌های افزونه · No section has this name. = بخشی با این نام نیست. · Dark mode = حالت تاریک
- Raise the version, so browsers load the new files, and update the changelog.

### 6. Prove nothing broke

```bash
node skills/wp-plugin-development/scripts/admin_ui_inventory.mjs <plugin> --compare before.json
```

It lists what is missing or appears fewer times. Restore each one or say why it may go (a header link, for example). The script reads the source as text: fields printed by helper functions are not seen, so also do this on a local site:

1. On each form: note the values, save without changing anything, and check that the stored option is identical.
2. Change one value of each kind (text, switch on and off, select, empty multi-select), save, reload.
3. Run each button, bulk action, filter, search, export and AJAX action once.
4. Open each screen as a user with the lowest allowed role: the menu must hide what they may not open.
5. The visual list at the end of `ui-kit.md`.

Report to the user which screens are converted, which only have the frame, and anything not tested.
