# PHP integration (menu page, enqueue, l10n, Settings API)

Example plugin: text domain `smart-notify`, option `smart_notify`, kit copied to `assets/admin/` and prefix left as `wpui` for readability (rename it — see `naming-and-prefix.md`).

## 1. Register the page and enqueue only on it

```php
<?php
namespace SmartNotify\Admin;

defined( 'ABSPATH' ) || exit;

const SLUG   = 'smart-notify';
const OPTION = 'smart_notify';

add_action( 'admin_menu', __NAMESPACE__ . '\\register_page' );
add_action( 'admin_init', __NAMESPACE__ . '\\register_settings' );

function register_page() {
	$hook = add_menu_page(
		__( 'Smart Notify', 'smart-notify' ),
		__( 'Smart Notify', 'smart-notify' ),
		'manage_options',
		SLUG,
		__NAMESPACE__ . '\\render_page',
		'dashicons-bell'
	);
	// Runs only when this screen loads → assets never leak onto other admin pages.
	add_action( "load-{$hook}", function () {
		add_action( 'admin_enqueue_scripts', __NAMESPACE__ . '\\enqueue' );
	} );
}

function enqueue() {
	$url = plugin_dir_url( SMART_NOTIFY_FILE ) . 'assets/admin/';
	$ver = SMART_NOTIFY_VERSION;

	if ( is_rtl() ) {
		// Bundled font (assets/admin/fonts/vazirmatn.css with @font-face → local woff2).
		wp_enqueue_style( 'smart-notify-font', $url . 'fonts/vazirmatn.css', array(), $ver );
	}
	wp_enqueue_style( 'smart-notify-ui', $url . 'wpui.css', array(), $ver );
	wp_enqueue_script( 'smart-notify-ui', $url . 'wpui.js', array(), $ver, array( 'in_footer' => true ) );
	wp_add_inline_script(
		'smart-notify-ui',
		'window.wpuiL10n = ' . wp_json_encode( l10n() ) . ';',
		'before'
	);
}
```

No RTL stylesheet is registered: the kit uses logical properties. If you add legacy CSS, see `rtl-ltr.md`.

## 2. JS strings from `__()`

```php
function l10n() {
	return array(
		'search'      => __( 'Search…', 'smart-notify' ),
		'noResults'   => __( 'No matching items.', 'smart-notify' ),
		'noOptions'   => __( 'No options found.', 'smart-notify' ),
		/* translators: %s: option label */
		'remove'      => __( 'Remove %s', 'smart-notify' ),
		'selectAll'   => __( 'Select all', 'smart-notify' ),
		'clear'       => __( 'Clear', 'smart-notify' ),
		'placeholder' => __( 'Select…', 'smart-notify' ),
		'perPage'     => __( 'Per page', 'smart-notify' ),
		/* translators: 1: first item number, 2: last item number, 3: total number of items */
		'showing'     => __( 'Showing %1$s–%2$s of %3$s', 'smart-notify' ),
		'showingNone' => __( 'No items', 'smart-notify' ),
		'previous'    => __( 'Previous page', 'smart-notify' ),
		'next'        => __( 'Next page', 'smart-notify' ),
		/* translators: %s: page number */
		'page'        => __( 'Page %s', 'smart-notify' ),
		'pagination'  => __( 'Pagination', 'smart-notify' ),
		/* translators: %s: number of selected items */
		'selected'    => __( '%s selected', 'smart-notify' ),
		/* translators: %s: maximum number of items */
		'maxReached'  => __( 'You can select up to %s items.', 'smart-notify' ),
	);
}
```

Alternative: if your own JS uses `wp.i18n`, add `wp-i18n` as a dependency and call `wp_set_script_translations( 'smart-notify-ui', 'smart-notify', plugin_dir_path( SMART_NOTIFY_FILE ) . 'languages' )`. The inline-object approach above is simpler for the kit and needs no JSON translation files.

## 3. Settings registration + sanitize

```php
function defaults() {
	return array(
		'enabled'  => true,
		'sender'   => '',
		'roles'    => array( 'administrator' ),
		'freq'     => 'weekly',
		'channels' => array( 'email' ),
		'retries'  => 3,
	);
}

function register_settings() {
	register_setting( 'smart_notify', OPTION, array(
		'type'              => 'array',
		'sanitize_callback' => __NAMESPACE__ . '\\sanitize',
		'default'           => defaults(),
	) );
}

function sanitize( $input ) {
	$input   = is_array( $input ) ? $input : array();
	$roles   = array_keys( wp_roles()->get_names() );
	$freqs   = array( 'daily', 'weekly', 'monthly' );
	$chans   = array( 'email', 'sms', 'telegram' );
	$current = wp_parse_args( get_option( OPTION, array() ), defaults() );

	return array_merge( $current, array(
		// Switch: hidden "0" field + checkbox "1"; a missing key also means off.
		'enabled'  => ! empty( $input['enabled'] ),
		'sender'   => sanitize_text_field( $input['sender'] ?? '' ),
		// Multi-select: nothing selected → key is absent → empty array, never "keep old value".
		'roles'    => array_values( array_intersect( array_map( 'sanitize_key', (array) ( $input['roles'] ?? array() ) ), $roles ) ),
		'freq'     => in_array( $input['freq'] ?? '', $freqs, true ) ? $input['freq'] : 'weekly',
		'channels' => array_values( array_intersect( (array) ( $input['channels'] ?? array() ), $chans ) ),
		'retries'  => min( 10, absint( $input['retries'] ?? 3 ) ),
	) );
}
```

`array_merge( $current, … )` keeps keys that are not on this form (e.g. values managed elsewhere). It does **not** protect fields that are on the form but in a hidden section — those are submitted anyway because all sections are in one `<form>`.

## 4. Render the page (notices → header → sidebar + content)

Requires `SMART_NOTIFY_VERSION` (from the plugin header) and a developer name/URL.

```php
function sections() {
	return array(
		// id => array( label, group, svg path(s) for the icon )
		'dashboard' => array( __( 'Dashboard', 'smart-notify' ), __( 'Overview', 'smart-notify' ), '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>' ),
		'general'   => array( __( 'General', 'smart-notify' ), __( 'Settings', 'smart-notify' ), '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>' ),
		'channels'  => array( __( 'Channels', 'smart-notify' ), __( 'Settings', 'smart-notify' ), '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>' ),
	);
}

function render_page() {
	if ( ! current_user_can( 'manage_options' ) ) {
		return;
	}
	$o = wp_parse_args( get_option( OPTION, array() ), defaults() );
	?>
	<div class="wrap wpui-wrap">
		<hr class="wp-header-end"><?php // core + other plugins' notices are moved here, above our header ?>
		<div class="wpui" data-scheme="light">

			<div class="wpui-notices"><?php render_notices(); ?></div>

			<header class="wpui-appbar">
				<div class="wpui-brand">
					<span class="wpui-brand__logo" aria-hidden="true">SN</span>
					<div class="wpui-brand__text">
						<h1 class="wpui-brand__name">
							<?php esc_html_e( 'Smart Notify', 'smart-notify' ); ?>
							<span class="wpui-badge wpui-badge--primary wpui-badge--plain wpui-version"><?php echo esc_html( 'v' . SMART_NOTIFY_VERSION ); ?></span>
						</h1>
						<p class="wpui-brand__by">
							<?php
							printf(
								/* translators: %s: developer name (linked) */
								esc_html__( 'by %s', 'smart-notify' ),
								'<a href="' . esc_url( 'https://example.com' ) . '" target="_blank" rel="noopener">' . esc_html__( 'Example Studio', 'smart-notify' ) . '</a>'
							);
							?>
						</p>
					</div>
				</div>
				<div class="wpui-appbar__actions">
					<a class="wpui-btn wpui-btn--ghost" href="<?php echo esc_url( 'https://example.com/docs' ); ?>" target="_blank" rel="noopener"><?php esc_html_e( 'Docs', 'smart-notify' ); ?></a>
					<button type="button" class="wpui-btn wpui-btn--icon" data-wpui-scheme-toggle aria-pressed="false" aria-label="<?php esc_attr_e( 'Dark mode', 'smart-notify' ); ?>">
						<svg class="wpui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>
					</button>
				</div>
			</header>

			<div class="wpui-app">
				<aside class="wpui-sidebar">
					<nav class="wpui-sidenav" data-wpui-tabs data-wpui-hash aria-label="<?php esc_attr_e( 'Plugin sections', 'smart-notify' ); ?>">
						<?php
						$group = null;
						foreach ( sections() as $id => $s ) {
							if ( $s[1] !== $group ) {
								$group = $s[1];
								printf( '<div class="wpui-sidenav__group">%s</div>', esc_html( $group ) );
							}
							printf(
								'<button type="button" class="wpui-sidenav__item" aria-controls="%1$s"><svg class="wpui-icon" viewBox="0 0 24 24" aria-hidden="true">%2$s</svg><span>%3$s</span></button>',
								esc_attr( $id ),
								$s[2], // static SVG markup defined above, not user input
								esc_html( $s[0] )
							);
						}
						?>
					</nav>
				</aside>

				<div class="wpui-app__content">
					<section class="wpui-tabpanel" id="dashboard">…stats / recent items…</section>

					<form action="options.php" method="post" data-wpui-dirty>
						<?php settings_fields( 'smart_notify' ); // nonce + option_page + referer ?>

						<section class="wpui-tabpanel" id="general" hidden>
							<div class="wpui-page-head"><div class="wpui-page-head__text">
								<h2><?php esc_html_e( 'General settings', 'smart-notify' ); ?></h2>
							</div></div>
							<section class="wpui-card"><div class="wpui-card__body">
								<?php
								field_row( 'enabled', __( 'Enable plugin', 'smart-notify' ), function () use ( $o ) {
									switch_input( 'enabled', OPTION . '[enabled]', $o['enabled'], __( 'Notifications are sent', 'smart-notify' ) );
								} );
								field_row( 'sender', __( 'Sender name', 'smart-notify' ), function () use ( $o ) {
									printf( '<input class="wpui-input wpui-input--md" id="sender" name="%s" value="%s">',
										esc_attr( OPTION . '[sender]' ), esc_attr( $o['sender'] ) );
								} );
								field_row( 'roles', __( 'Recipients', 'smart-notify' ), function () use ( $o ) {
									// Role names are stored untranslated; translate_user_role() localizes them.
									$roles = array_map( 'translate_user_role', wp_roles()->get_names() );
									multiselect( 'roles', OPTION . '[roles]', $roles, $o['roles'], __( 'Choose roles…', 'smart-notify' ) );
								} );
								field_row( 'freq', __( 'Report frequency', 'smart-notify' ), function () use ( $o ) {
									segmented( 'freq', OPTION . '[freq]', array(
										'daily'   => __( 'Daily', 'smart-notify' ),
										'weekly'  => __( 'Weekly', 'smart-notify' ),
										'monthly' => __( 'Monthly', 'smart-notify' ),
									), $o['freq'] );
								}, true );
								?>
							</div></section>
						</section>

						<section class="wpui-tabpanel" id="channels" hidden>…</section>

						<div class="wpui-savebar" hidden>
							<span class="wpui-savebar__text"><?php esc_html_e( 'Unsaved changes', 'smart-notify' ); ?></span>
							<button type="reset" class="wpui-btn wpui-btn--ghost"><?php esc_html_e( 'Discard', 'smart-notify' ); ?></button>
							<button type="submit" class="wpui-btn wpui-btn--primary"><?php esc_html_e( 'Save changes', 'smart-notify' ); ?></button>
						</div>
					</form>
				</div>
			</div>
		</div>
	</div>
	<?php
}
```

- All settings sections live in **one** form, so saving from "Channels" also re-posts "General" (no wiped values).
- Returning to the saved section: options.php redirects to `_wp_http_referer` (printed by `settings_fields()`). With `data-wpui-hash`, the kit appends the active section (`#channels`) to that field, so after saving the user lands back on the same section, with the "Settings saved" toast. No PHP needed.
- Server-mode sidebar (one section per request): replace the buttons with `<a class="wpui-sidenav__item" href="<?php echo esc_url( add_query_arg( 'section', $id ) ); ?>" aria-current="page">` on the current one, read the section with `sanitize_key( $_GET['section'] ?? 'dashboard' )` against `array_keys( sections() )`, and render only that panel.

## 5. Field helpers (escape everything)

```php
/** @param bool $group True when the control is a group (radios) → label becomes a <span> with an id. */
function field_row( $id, $label, callable $control, $group = false ) {
	echo '<div class="wpui-field wpui-field--row">';
	if ( $group ) {
		printf( '<span class="wpui-label" id="%s-l">%s</span>', esc_attr( $id ), esc_html( $label ) );
	} else {
		printf( '<label class="wpui-label" for="%s">%s</label>', esc_attr( $id ), esc_html( $label ) );
	}
	echo '<div class="wpui-control">';
	$control();
	echo '</div></div>';
}

function switch_input( $id, $name, $checked, $label ) {
	printf(
		'<input type="hidden" name="%2$s" value="0"><label class="wpui-switch-label"><input type="checkbox" role="switch" class="wpui-switch" id="%1$s" name="%2$s" value="1"%3$s><span>%4$s</span></label>',
		esc_attr( $id ),
		esc_attr( $name ),
		checked( (bool) $checked, true, false ),
		esc_html( $label )
	);
}

function multiselect( $id, $name, array $choices, array $selected, $placeholder = '' ) {
	printf( '<select class="wpui-multiselect" id="%s" name="%s[]" multiple data-actions data-placeholder="%s">',
		esc_attr( $id ), esc_attr( $name ), esc_attr( $placeholder ) );
	foreach ( $choices as $value => $label ) {
		printf( '<option value="%s"%s>%s</option>',
			esc_attr( $value ),
			selected( in_array( (string) $value, array_map( 'strval', $selected ), true ), true, false ),
			esc_html( $label ) // pass already-translated labels
		);
	}
	echo '</select>';
}

function segmented( $id, $name, array $choices, $current ) {
	printf( '<div class="wpui-segmented" role="radiogroup" aria-labelledby="%s-l">', esc_attr( $id ) );
	foreach ( $choices as $value => $label ) {
		$input_id = $id . '-' . $value;
		printf( '<input type="radio" id="%1$s" name="%2$s" value="%3$s"%4$s><label for="%1$s">%5$s</label>',
			esc_attr( $input_id ), esc_attr( $name ), esc_attr( $value ), checked( $current, $value, false ), esc_html( $label ) );
	}
	echo '</div>';
}
```

## 6. Notices and the "saved" toast

```php
function render_notices() {
	foreach ( get_settings_errors() as $e ) {
		// options.php adds "settings_updated" itself after a successful save: show it as a toast.
		if ( 'settings_updated' === $e['code'] ) {
			printf( '<div data-wpui-toast="success" hidden>%s</div>', esc_html__( 'Settings saved.', 'smart-notify' ) );
			continue;
		}
		$type = 'error' === $e['type'] ? 'error' : ( in_array( $e['type'], array( 'updated', 'success' ), true ) ? 'success' : 'warning' );
		printf( '<div class="wpui-notice wpui-notice--%1$s" role="%2$s"><p>%3$s</p><button type="button" class="wpui-notice__close" aria-label="%4$s">×</button></div>',
			esc_attr( $type ),
			'error' === $type ? 'alert' : 'status',
			wp_kses_post( $e['message'] ),
			esc_attr__( 'Dismiss', 'smart-notify' )
		);
	}
}
```

- On a top-level `add_menu_page()` screen WordPress does not print settings errors itself (only under Settings), so this call is required. Under Settings → submenu, don't also call `settings_errors()` or messages appear twice.
- Validation errors from `add_settings_error()` inside `sanitize()` stay as notices (they need attention); only the success message becomes a toast.
- Core and third-party notices (`admin_notices` hook) are placed by WordPress after `<hr class="wp-header-end">`, i.e. above the plugin header. Don't print your own notices on `admin_notices` for this screen — print them in `.wpui-notices` so they get the kit style.

## 7. Text domain

Load translations early (`init`), ship `languages/smart-notify-fa_IR.po/.mo`. The Persian translation is what flips the UI — the kit itself contains no language-specific markup.
