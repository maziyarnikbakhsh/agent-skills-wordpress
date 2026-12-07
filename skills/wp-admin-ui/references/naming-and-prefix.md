# Prefix, scoping and conflicts

Several plugins on one site may ship this kit. Two copies with the same class names and the same `window.WPUI` global would fight (different versions, double init). Before shipping:

1. **Rename the prefix** in both files, e.g. `wpui` → `smnt`:

   ```bash
   sed -i 's/wpui/smnt/g; s/WPUI/SMNT/g' assets/admin/wpui.css assets/admin/wpui.js
   mv assets/admin/wpui.css assets/admin/smnt-ui.css
   mv assets/admin/wpui.js  assets/admin/smnt-ui.js
   ```

   This renames classes (`.smnt-btn`), data attributes (`data-smnt-table`), the JS global (`SMNT`), the l10n global (`smntL10n`) and custom events (`smnt:tab`). Update your PHP markup and `wp_add_inline_script()` accordingly.

2. **Keep the root wrapper.** All rules are scoped under `.wpui` (renamed). This raises specificity above core `wp-admin/css/forms.css` (`input[type="text"]` etc.) and keeps the kit from touching other screens or notices injected by other plugins.

3. **Enqueue only on your screens** (`load-{$hook}`), with your own handle and the plugin version as `ver`.

4. **Don't rely on core admin classes inside the kit** (`.button`, `.widefat`, `.form-table`). They're fine elsewhere on the page, but mixing them into kit components produces two competing styles.

5. **Version marker:** add your plugin version to the file header comment so support can tell which copy is loaded.

## Compatibility notes

- Browser support: evergreen browsers (CSS logical properties, `<dialog>`, `color-mix()`, `Intl`). `color-mix()` is only used for `--wpui-primary-soft`; set it to a fixed color if you need older Safari (< 16.2).
- No jQuery, no React, no build step. ~20 KB CSS + ~20 KB JS unminified; minify for release if desired.
- Works next to `@wordpress/components` screens; the two do not share classes.
