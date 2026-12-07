# Tables and pagination

## Pick a mode

| | Client-side (`data-wpui-table`) | Server-side (PHP renders one page) |
|---|---|---|
| Rows | ≲ 300 rows in the DOM | any size |
| Search / filter / sort | instant, in the browser | query args → SQL (`LIMIT`/`OFFSET`, `ORDER BY` whitelist) |
| URL shareable state | no | yes (`?s=&status=&orderby=&paged=`) |
| Example | `examples/app.html#customers` | below |

`WP_List_Table` is still fine for core-looking screens, but it is marked private API and its markup does not use these classes. A custom table with the kit gives you full control of RTL and design.

## Client-side mode

```html
<div data-wpui-table data-page-size="10" data-page-sizes="10,25,50" data-empty="No items found.">
  <div class="wpui-toolbar">
    <div class="wpui-search">…<input class="wpui-input" type="search" data-wpui-search></div>
    <select class="wpui-select" data-wpui-filter="status"><option value="">All</option>…</select>
    <select class="wpui-multiselect" multiple data-wpui-filter="role">…</select>
  </div>
  <div class="wpui-bulkbar" data-wpui-bulkbar hidden><strong data-wpui-selected-count></strong> …buttons…</div>
  <div class="wpui-table-wrap">
    <table class="wpui-table wpui-table--stack">
      <thead><tr>
        <th class="wpui-col-check"><input type="checkbox" data-wpui-check-all aria-label="Select all"></th>
        <th scope="col" data-sort="text">Name</th>
        <th scope="col" class="wpui-num" data-sort="number">Total</th>
      </tr></thead>
      <tbody>
        <tr data-status="active" data-role="customer vip">
          <td class="wpui-col-check"><input type="checkbox" data-wpui-check value="12" aria-label="Select Sara"></td>
          <td data-label="Name">Sara</td>
          <td data-label="Total" class="wpui-num" data-value="1250.5">۱٬۲۵۰٫۵</td>
        </tr>
      </tbody>
    </table>
  </div>
  <div data-wpui-pagination></div>
</div>
```

- Filters match `data-wpui-filter="key"` against `data-key` on the `<tr>`; space-separate multiple values (`data-role="customer vip"`). Empty filter = no filtering. Multi-select filters match any selected value.
- `data-sort="text"` uses `Intl.Collator(<html lang>)` (correct Persian ordering); `data-sort="number"` parses numbers. Both prefer `data-value`.
- `data-label` on each `<td>` feeds the stacked mobile layout (`.wpui-table--stack`).
- JS API: `root._wpui.selectedRows()`, `root._wpui.refresh()` after replacing rows; event `wpui:selection` on the root.
- Bulk actions still need a server request: post the selected IDs with a nonce (form or REST), check capability, then reload.

## Server-side mode

```php
function render_customers_page() {
	if ( ! current_user_can( 'manage_options' ) ) {
		return;
	}
	global $wpdb;
	$table    = $wpdb->prefix . 'sn_customers';
	$per_page = 20;
	$paged    = max( 1, absint( $_GET['paged'] ?? 1 ) );
	$search   = sanitize_text_field( wp_unslash( $_GET['s'] ?? '' ) );
	$status   = sanitize_key( $_GET['status'] ?? '' );
	$orderby  = in_array( $_GET['orderby'] ?? '', array( 'name', 'total', 'created_at' ), true ) ? $_GET['orderby'] : 'created_at';
	$order    = 'asc' === strtolower( $_GET['order'] ?? '' ) ? 'ASC' : 'DESC';

	$where = array( '1=1' );
	$args  = array();
	if ( '' !== $search ) {
		$where[] = '(name LIKE %s OR email LIKE %s)';
		$like    = '%' . $wpdb->esc_like( $search ) . '%';
		array_push( $args, $like, $like );
	}
	if ( '' !== $status ) {
		$where[] = 'status = %s';
		$args[]  = $status;
	}
	$where_sql = implode( ' AND ', $where );

	// $orderby / $order are whitelisted above, so they can be interpolated.
	$total = (int) $wpdb->get_var( $args
		? $wpdb->prepare( "SELECT COUNT(*) FROM {$table} WHERE {$where_sql}", $args )
		: "SELECT COUNT(*) FROM {$table} WHERE {$where_sql}" );
	$rows  = $wpdb->get_results( $wpdb->prepare(
		"SELECT * FROM {$table} WHERE {$where_sql} ORDER BY {$orderby} {$order} LIMIT %d OFFSET %d",
		array_merge( $args, array( $per_page, ( $paged - 1 ) * $per_page ) )
	) );
	$pages = max( 1, (int) ceil( $total / $per_page ) );

	$links = paginate_links( array(
		'base'      => add_query_arg( 'paged', '%#%' ),
		'format'    => '',
		'current'   => $paged,
		'total'     => $pages,
		'type'      => 'array',
		// Pick glyphs by direction: "previous" points to the inline-start side.
		'prev_text' => '<span aria-hidden="true">' . ( is_rtl() ? '&rsaquo;' : '&lsaquo;' ) . '</span><span class="wpui-sr-only">' . esc_html__( 'Previous page', 'smart-notify' ) . '</span>',
		'next_text' => '<span aria-hidden="true">' . ( is_rtl() ? '&lsaquo;' : '&rsaquo;' ) . '</span><span class="wpui-sr-only">' . esc_html__( 'Next page', 'smart-notify' ) . '</span>',
	) );
	?>
	<div class="wrap"><div class="wpui">
		<form method="get" class="wpui-toolbar">
			<input type="hidden" name="page" value="<?php echo esc_attr( sanitize_key( $_GET['page'] ?? '' ) ); ?>">
			<input class="wpui-input" type="search" name="s" value="<?php echo esc_attr( $search ); ?>">
			<button class="wpui-btn"><?php esc_html_e( 'Filter', 'smart-notify' ); ?></button>
		</form>
		<div class="wpui-table-wrap"><table class="wpui-table wpui-table--stack">…<?php /* escape every cell: esc_html(), esc_url(), number_format_i18n() */ ?></table></div>
		<div class="wpui-pagination">
			<span class="wpui-pagination__info"><?php
				printf(
					/* translators: 1: first item number, 2: last item number, 3: total number of items */
					esc_html__( 'Showing %1$s–%2$s of %3$s', 'smart-notify' ),
					esc_html( number_format_i18n( $total ? ( $paged - 1 ) * $per_page + 1 : 0 ) ),
					esc_html( number_format_i18n( min( $paged * $per_page, $total ) ) ),
					esc_html( number_format_i18n( $total ) )
				);
			?></span>
			<?php if ( $links ) : ?>
				<nav aria-label="<?php esc_attr_e( 'Pagination', 'smart-notify' ); ?>"><ul class="wpui-pages">
					<?php foreach ( $links as $link ) : ?>
						<li><?php echo wp_kses_post( $link ); ?></li>
					<?php endforeach; ?>
				</ul></nav>
			<?php endif; ?>
		</div>
	</div></div>
	<?php
}
```

- The kit styles `paginate_links()` output (`.page-numbers`, `.current`, `.dots`) inside `.wpui-pages`.
- Sortable headers: render `<th aria-sort="ascending|descending|none"><a class="wpui-sort" href="<?php echo esc_url( add_query_arg( array( 'orderby' => 'name', 'order' => … ) ) ); ?>">`.
- Never interpolate `orderby`/`order` without a whitelist; `$wpdb->prepare()` cannot bind identifiers.
- REST/AJAX variant: return `{ items, total, pages }` and the `X-WP-Total` / `X-WP-TotalPages` headers, then rebuild `<tbody>` and the pager in JS with the same classes.
