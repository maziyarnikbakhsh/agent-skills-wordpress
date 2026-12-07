# RTL + LTR rules for admin screens

WordPress sets `<html dir="rtl" lang="fa-IR">` and adds `body.rtl` when the user's admin language is RTL. `is_rtl()` returns the same in PHP. The kit relies on this — it never needs its own direction switch.

## 1. Use logical CSS only

| Physical (breaks RTL) | Logical (works both ways) |
|---|---|
| `margin-left` / `margin-right` | `margin-inline-start` / `margin-inline-end` |
| `padding-left` / `padding-right` | `padding-inline-start` / `padding-inline-end` |
| `border-left` | `border-inline-start` |
| `left: 0` / `right: 0` | `inset-inline-start: 0` / `inset-inline-end: 0` |
| `text-align: left` | `text-align: start` |
| `float: left` | flex/grid, or `float: inline-start` |
| `border-top-left-radius` | `border-start-start-radius` |
| `margin-top` / `margin-bottom` | `margin-block-start` / `margin-block-end` (optional, direction-neutral) |

With logical properties you need **no** `-rtl.css` file and no `wp_style_add_data( $handle, 'rtl', 'replace' )`. If you inherit legacy physical CSS, either convert it or generate an RTL twin with `rtlcss` and register it via `wp_style_add_data( $handle, 'rtl', 'replace' )`.

Things logical properties cannot express — add a `[dir="rtl"]` override and mark both lines `/* rtl-ok */`:

- `background-position: right 10px center` (select chevrons, input icons)
- `transform: translateX(...)`, keyframe animations that slide horizontally
- box-shadow / gradient offsets that imply a side

Run the checker: `node skills/wp-plugin-development/scripts/check_rtl_css.mjs path/to/css`.

## 2. Icons

- Directional icons (chevrons, arrows, "next", "back", "reply", progress) get `class="wpui-flip"` → mirrored in RTL.
- Non-directional icons (search, check, close, gear, clock, media play) are **not** mirrored.
- Pagination: "previous" points to the inline-start side, "next" to the inline-end side. With `paginate_links()`, pick the glyph with `is_rtl()` (see tables reference).

## 3. Content that must stay LTR inside an RTL page

URLs, emails, API keys, file paths, code, phone numbers in international format, version numbers:

```html
<input class="wpui-input wpui-ltr" dir="ltr" type="url" …>
<span class="wpui-ltr" dir="ltr"><?php echo esc_html( $email ); ?></span>
```

For short LTR runs inside a Persian sentence (product SKU, order number, brand names), wrap with `<bdi>` so punctuation does not jump:

```php
printf(
	/* translators: %s: order number */
	esc_html__( 'Order %s was saved.', 'my-plugin' ),
	'<bdi>' . esc_html( $order_number ) . '</bdi>' // only after escaping the inner value
);
```

(When mixing HTML into a translated string, escape the string with `esc_html__()` first and pass already-escaped HTML as the argument, or use `wp_kses()` on the result.)

## 4. Numbers, digits and dates

- **Sorting/filtering must use raw values.** Put the machine value in `data-value` (`1234.5`, `2026-03-01T00:00:00Z`) and render the localized string as text. The kit sorts by `data-value` when present.
- **Digits in JS:** `WPUI.formatNumber(n)` uses `Intl.NumberFormat(document.documentElement.lang)` → `fa-IR` gives Persian digits (۱۲۳). Disable with `WPUI.config = { localizeDigits: false }` before the script.
- **Digits in PHP:** `number_format_i18n()` localizes separators but not digits. If the product requires Persian digits server-side, convert at output time only (`strtr( $s, array( '0' => '۰', … ) )`), never in stored data or in `value=""` attributes that are posted back.
- **Dates:** core `wp_date()` prints Gregorian dates (with Persian month names in fa_IR). Jalali dates need a calendar plugin or `Intl.DateTimeFormat( 'fa-IR-u-ca-persian' )` in JS. Always store/compare dates as UTC timestamps or ISO strings.
- **Search normalization:** Persian users may type Arabic `ي`/`ك` or Persian/Arabic digits. `WPUI.normalize()` maps ي→ی, ك→ک, ۰-۹/٠-٩→0-9 and ZWNJ→space; do the same server-side for SQL search if needed.

## 5. Fonts

- Admin core falls back to Tahoma for fa_IR. For a nicer UI, bundle **Vazirmatn** (OFL) as `woff2` in the plugin and register it only when `is_rtl()` (or locale starts with `fa`). Do not hot-link Google Fonts/CDNs in wp-admin (privacy, plugin directory guidelines).
- The kit switches font + line-height via `.wpui:lang(fa)`.

## 6. Layout checks

- Flex/grid follow direction automatically; avoid `flex-direction: row-reverse` to "fake" RTL.
- `justify-content: flex-end` already means "end" in both directions.
- Keyboard: ←/→ in tabs, sliders and carousels must be mirrored in RTL (the kit's tabs do this via computed `direction`).
- Test with real Persian strings — they are usually shorter in letters but wider in glyphs; labels in `.wpui-field--row` wrap instead of truncating.
