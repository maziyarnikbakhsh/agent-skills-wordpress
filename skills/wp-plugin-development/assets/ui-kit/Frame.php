<?php
/**
 * Admin page frame of the Smart Nik UI kit: menu, top bar and page title around a server-rendered screen.
 *
 * Setup, once, on "init" or later (labels are translated):
 *   Wpui_Frame::setup( array(
 *       'name'    => 'Smart Plugin',
 *       'version' => SMART_PLUGIN_VERSION,
 *       'by'      => array( __( 'Developer name', 'wpui-domain' ), 'https://example.com' ),
 *       'assets'  => plugins_url( 'assets/admin/', SMART_PLUGIN_FILE ),
 *       'nav'     => array(
 *           // id, usually the page slug => label, url; optional: icon (inner SVG), hint, group, cap, words, end
 *           'smart-plugin' => array( 'label' => …, 'url' => admin_url( 'admin.php?page=smart-plugin' ), 'icon' => '<path d="…"/>' ),
 *       ),
 *   ) );
 *
 * On the plugin's own screens only: Wpui_Frame::enqueue() from "admin_enqueue_scripts".
 * Page callback, after its capability check:
 *   Wpui_Frame::open( 'smart-plugin', __( 'Overview', 'wpui-domain' ) );
 *   …page content…
 *   Wpui_Frame::close();
 */

defined( 'ABSPATH' ) || exit;

final class Wpui_Frame {

	private static $config = array();

	public static function setup( array $config ) {
		self::$config = $config + array(
			'name'    => '',
			'version' => '',
			'by'      => array(),
			'logo'    => '<path d="M4 5h16v11H11l-4 4v-4H4z"/>',
			'assets'  => '',
			'nav'     => array(),
			'legacy'  => true,  // Load wpui-legacy.css, which restyles core markup.
			'dark'    => false, // Show the dark mode button. Only once no old stylesheet with fixed colours is left.
		);
	}

	public static function enqueue() {
		$url = self::$config['assets'];
		$ver = self::$config['version'];
		wp_enqueue_style( 'wpui-ui', $url . 'wpui-ui.css', array( 'forms', 'list-tables' ), $ver );
		wp_enqueue_style( 'wpui-brand', $url . 'wpui-brand.css', array( 'wpui-ui' ), $ver );
		wp_enqueue_style( 'wpui-rail', $url . 'wpui-rail.css', array( 'wpui-brand' ), $ver );
		if ( self::$config['legacy'] ) {
			wp_enqueue_style( 'wpui-legacy', $url . 'wpui-legacy.css', array( 'wpui-rail' ), $ver );
		}
		wp_enqueue_script( 'wpui-ui', $url . 'wpui-ui.js', array(), $ver, true );
		wp_enqueue_script( 'wpui-rail', $url . 'wpui-rail.js', array( 'wpui-ui' ), $ver, true );
	}

	/** An icon from inner SVG markup. Pass fixed markup only, never user input. */
	public static function icon( $paths ) {
		return '<svg class="wpui-icon" viewBox="0 0 24 24" aria-hidden="true">' . $paths . '</svg>';
	}

	/**
	 * @param string        $current  Menu id of this page.
	 * @param string        $title    Page title.
	 * @param string        $subtitle One line under the title.
	 * @param callable|null $actions  Prints the page's buttons next to the title.
	 */
	public static function open( $current, $title, $subtitle = '', $actions = null ) {
		$c = self::$config;
		// phpcs:disable WordPress.Security.EscapeOutput.OutputNotEscaped -- icon() returns fixed markup.
		?>
<div class="wrap wpui-wrap">
<hr class="wp-header-end">
<div class="wpui" data-scheme="light" data-layout="rail">
	<div class="wpui-app">
		<aside class="wpui-sidebar" id="wpui-rail">
			<div class="wpui-brand">
				<span class="wpui-brand__logo" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><?php echo $c['logo']; ?></svg></span>
				<div class="wpui-brand__text">
					<h1 class="wpui-brand__name"><bdi><?php echo esc_html( $c['name'] ); ?></bdi> <span class="wpui-badge wpui-badge--primary wpui-badge--plain wpui-version">v<?php echo esc_html( $c['version'] ); ?></span></h1>
					<?php if ( $c['by'] ) : ?>
						<p class="wpui-brand__by"><?php esc_html_e( 'Developer:', 'wpui-domain' ); ?> <a href="<?php echo esc_url( $c['by'][1] ); ?>" target="_blank" rel="noopener"><?php echo esc_html( $c['by'][0] ); ?></a></p>
					<?php endif; ?>
				</div>
			</div>
			<button type="button" class="wpui-drawer__close" data-wpui-nav-close aria-label="<?php esc_attr_e( 'Close menu', 'wpui-domain' ); ?>"><?php echo self::icon( '<path d="m6 6 12 12M18 6 6 18"/>' ); ?></button>
			<div class="wpui-rail__search"><?php echo self::icon( '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>' ); ?><input type="search" data-wpui-nav-search aria-label="<?php esc_attr_e( 'Search sections', 'wpui-domain' ); ?>" placeholder="<?php esc_attr_e( 'Search sections', 'wpui-domain' ); ?>"></div>
			<nav class="wpui-sidenav" aria-label="<?php esc_attr_e( 'Plugin sections', 'wpui-domain' ); ?>"><?php self::nav( $current ); ?></nav>
			<p class="wpui-rail__none" data-wpui-nav-none role="status" hidden><?php esc_html_e( 'No section has this name.', 'wpui-domain' ); ?></p>
		</aside>
		<div class="wpui-scrim"></div>
		<div class="wpui-app__content">
			<header class="wpui-appbar">
				<button type="button" class="wpui-menubtn" data-wpui-nav-open aria-controls="wpui-rail" aria-expanded="false" aria-label="<?php esc_attr_e( 'Open menu', 'wpui-domain' ); ?>"><?php echo self::icon( '<path d="M4 6h16M4 12h16M4 18h16"/>' ); ?></button>
				<div class="wpui-crumbs"><span><bdi><?php echo esc_html( $c['name'] ); ?></bdi></span><?php echo self::icon( '<path d="m15 6-6 6 6 6"/>' ); ?><strong data-wpui-crumb><?php echo esc_html( $title ); ?></strong></div>
				<div class="wpui-appbar__actions">
					<?php if ( $c['dark'] ) : ?>
						<button type="button" class="wpui-btn wpui-btn--icon" data-wpui-scheme-toggle aria-pressed="false" aria-label="<?php esc_attr_e( 'Dark mode', 'wpui-domain' ); ?>"><?php echo self::icon( '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>' ); ?></button>
					<?php endif; ?>
				</div>
			</header>
			<div class="wpui-page-head">
				<div class="wpui-page-head__text"><h2><?php echo esc_html( $title ); ?></h2><?php echo '' !== $subtitle ? '<p>' . esc_html( $subtitle ) . '</p>' : ''; ?></div>
				<?php if ( $actions ) : ?>
					<div class="wpui-page-head__actions"><?php call_user_func( $actions ); ?></div>
				<?php endif; ?>
			</div>
			<div class="wpui-legacy">
		<?php
		// phpcs:enable
	}

	public static function close() {
		echo '</div></div></div></div></div>';
	}

	private static function nav( $current ) {
		$group = '';
		foreach ( self::$config['nav'] as $id => $item ) {
			$item += array( 'label' => '', 'url' => '', 'icon' => '<path d="M5 5h14v14H5z"/>', 'hint' => '', 'group' => '', 'cap' => 'manage_options', 'words' => '', 'end' => false );
			if ( ! current_user_can( $item['cap'] ) ) {
				continue;
			}
			if ( '' !== $item['group'] && $item['group'] !== $group ) {
				echo '<div class="wpui-sidenav__group">' . esc_html( $item['group'] ) . '</div>';
			}
			$group = $item['group'];
			$link  = sprintf(
				'<a class="wpui-sidenav__item" href="%1$s"%2$s%3$s>%4$s<span class="wpui-sidenav__text"><span>%5$s</span>%6$s</span></a>',
				esc_url( $item['url'] ),
				(string) $id === (string) $current ? ' aria-current="page"' : '',
				$item['end'] ? '' : ' data-words="' . esc_attr( $item['words'] ) . '"',
				self::icon( $item['icon'] ),
				esc_html( $item['label'] ),
				'' !== $item['hint'] ? '<small>' . esc_html( $item['hint'] ) . '</small>' : ''
			);
			// phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- escaped above.
			echo $item['end'] ? '<div class="wpui-sidenav__end" data-words="' . esc_attr( $item['words'] ) . '">' . $link . '</div>' : $link;
		}
	}
}
