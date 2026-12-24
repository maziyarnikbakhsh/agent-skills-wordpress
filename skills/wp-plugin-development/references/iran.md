# Iranian sites (optional)

Only for sites used in Iran. Each point is a separate, optional part of the plugin.

- **Currency.** WooCommerce has `IRR` (rial) and `IRT` (toman); Persian WooCommerce adds `IRHR` and `IRHT` (thousands). One toman is ten rials. Providers differ in which one they expect, so convert in one method, by `$order->get_currency()`, to an integer, and stop with an error for an unknown currency. A factor of ten is the most expensive mistake here: test every currency.
- **Payment.** Usual flow: request → token → bank page → callback → **verify**. The status in the callback address proves nothing; only the server-side verify call does. Compare the amount, handle "already verified" as success for the same transaction only, and save the reference number. The rest is in `woocommerce-gateways.md`. Read the provider's current documentation; do not write its API from memory.
- **Mobile numbers.** Convert Persian and Arabic digits, remove spaces and dashes, accept `0912…`, `912…`, `+98912…`, `0098912…`, save one form (`09xxxxxxxxx`), check with `/^09\d{9}$/`.
- **National code and card or IBAN numbers.** Check the length and the check digit. Treat them as sensitive data (`privacy.md`) and ask whether they are needed at all.
- **Dates.** Store Gregorian UTC. Convert to Jalali only for display. With the `intl` extension: `IntlDateFormatter` with the locale `fa_IR@calendar=persian`; have a fallback, because hosts may not have it. Do not convert again if a date plugin already filters `wp_date`. A date picker sends Gregorian to the server.
- **Digits.** Persian digits only on display. Values in forms, links, JSON and the database stay Latin.
- **SMS.** Send through the Smart Nik SMS plugin's public filters, not with an own panel integration:

```php
$sent = apply_filters( 'smartnik_sms_send', null, array(
	'app'     => 'smart-orders',
	'message' => 'reset',
	'phone'   => $phone,
	'code'    => $code,
) );
```

  `null` means that the plugin is not active: show it in the settings and do not pretend that the message was sent. Register the messages on `smartnik_sms_register`; read that plugin's README for the exact format.
- **Network.** Servers in Iran may not reach foreign services, and the other way round. Fonts, scripts and icons ship with the plugin, remote calls have short timeouts, and the main function works without them.
- **Text.** Real Persian with half-spaces and `ی`/`ک`, `dir="rtl"`, a font that ships with the plugin and is licensed for it.
