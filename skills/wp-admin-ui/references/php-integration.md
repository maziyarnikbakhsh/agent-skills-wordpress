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

`array_merge( $current, … )` keeps keys that are not on this form (e.g. values managed elsewhere). It does **not** protect fields that are on the form but in a hidden tab — those are submitted anyway because all tabs are in one `<form>`.

## 4. Render the page

```php
function render_page() {
	if ( ! current_user_can( 'manage_options' ) ) {
		return;
	}
	$o = wp_parse_args( get_option( OPTION, array() ), defaults() );
	?>
	<div class="wrap"><div class="wpui">
		<header class="wpui-header"><h1><?php echo esc_html( get_admin_page_title() ); ?></h1></header>
		<?php render_notices(); ?>
		<form action="options.php" method="post">
			<?php settings_fields( 'smart_notify' ); // nonce + option_page + referer ?>

			<div class="wpui-tabs" data-wpui-tabs data-wpui-hash aria-label="<?php esc_attr_e( 'Settings sections', 'smart-notify' ); ?>">
				<button type="button" class="wpui-tab" id="tab-general" aria-controls="general"><?php esc_html_e( 'General', 'smart-notify' ); ?></button>
				<button type="button" class="wpui-tab" id="tab-channels" aria-controls="channels"><?php esc_html_e( 'Channels', 'smart-notify' ); ?></button>
			</div>

			<div class="wpui-tabpanel" id="general">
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
			</div>

			<div class="wpui-tabpanel" id="channels" hidden>…</div>

			<button type="submit" class="wpui-btn wpui-btn--primary"><?php esc_html_e( 'Save changes', 'smart-notify' ); ?></button>
		</form>
	</div></div>
	<?php
}
```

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

## 6. Notices in kit style

```php
function render_notices() {
	// options.php adds "settings_updated" itself when the save succeeds.
	foreach ( get_settings_errors() as $e ) {
		$type = 'updated' === $e['type'] || 'success' === $e['type'] ? 'success' : ( 'error' === $e['type'] ? 'error' : 'warning' );
		printf( '<div class="wpui-notice wpui-notice--%1$s" role="%2$s"><p>%3$s</p><button type="button" class="wpui-notice__close" aria-label="%4$s">×</button></div>',
			esc_attr( $type ),
			'error' === $type ? 'alert' : 'status',
			wp_kses_post( $e['message'] ),
			esc_attr__( 'Dismiss', 'smart-notify' )
		);
	}
}
```

Note: on a top-level `add_menu_page()` screen, WordPress does not print settings errors automatically (only on `options-general.php` children), so calling this is required. On submenus of Settings, do not call both this and `settings_errors()` or messages appear twice.

## 7. Text domain

Load translations early (`init`), ship `languages/smart-notify-fa_IR.po/.mo`. The Persian translation is what flips the UI — the kit itself contains no language-specific markup.
