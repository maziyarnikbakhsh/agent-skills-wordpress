# Debugging

Reproduce first, change one thing at a time, and explain the cause before fixing it. On a live site: read logs, do not turn on `WP_DEBUG_DISPLAY`.

```php
define( 'WP_DEBUG', true );
define( 'WP_DEBUG_LOG', true );
define( 'WP_DEBUG_DISPLAY', false );
define( 'SCRIPT_DEBUG', true );
```

| Problem | Look at |
| --- | --- |
| Plugin does not load, white screen | PHP log; wrong main file or header; class file name with different upper and lower case on Linux; PHP version |
| Activation does nothing | hook registered inside another hook; the plugin was updated, not activated |
| Settings are not saved | option group differs between `register_setting()` and `settings_fields()`; capability (`option_page_capability_{group}`); sanitizer returns nothing |
| Settings of other tabs vanish | a form sends only its own keys: merge with the stored value for that section |
| AJAX returns `0` or `-1` | action name or missing `nopriv` hook; failed nonce |
| REST 401 or 403 | missing `X-WP-Nonce`, or `permission_callback`; security plugin |
| REST 404 | route registered outside `rest_api_init`; permalinks |
| Works logged in, fails for visitors | page cache, expired nonce, missing `nopriv` |
| "Headers already sent" | output or a BOM before `<?php` |
| "Translation loading … was triggered too early" | `__()` before `init` (`i18n.md`) |
| Cron does not run | no visitors, `DISABLE_WP_CRON`, hook not registered in cron requests |
| Order data missing | post functions with HPOS (`woocommerce.md`) |
| Works in the old checkout only | checkout block (`woocommerce.md`) |
| Wrong language in emails or links | `wpml-polylang.md` |
| Slow | Query Monitor, then the `wp-performance` skill |

After the fix, add a test that failed before it.
