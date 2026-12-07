/* Demo-only: EN/FA language toggle for the static examples. Not part of the kit.
 * Markup convention: English text lives in the HTML; Persian goes in data-fa
 * (text) or data-fa-<attribute> (placeholder, aria-label, data-placeholder, …).
 * In a real plugin, both languages come from __() / esc_html__() on the server
 * and WordPress sets <html dir="rtl" lang="fa-IR"> for you. */
(function () {
	'use strict';

	// Persian strings for the kit's own JS UI (in WordPress: pass these through
	// wp_add_inline_script() built from __() calls — see references/php-integration.md).
	var FA_L10N = {
		search: 'جستجو…',
		noResults: 'موردی یافت نشد.',
		noOptions: 'گزینه‌ای یافت نشد.',
		remove: 'حذف %s',
		selectAll: 'انتخاب همه',
		clear: 'پاک کردن',
		placeholder: 'انتخاب کنید…',
		perPage: 'در هر صفحه',
		showing: 'نمایش %1$s تا %2$s از %3$s',
		showingNone: 'موردی وجود ندارد',
		previous: 'صفحه قبل',
		next: 'صفحه بعد',
		page: 'صفحه %s',
		pagination: 'صفحه‌بندی',
		selected: '%s مورد انتخاب شده',
		maxReached: 'حداکثر %s مورد قابل انتخاب است.'
	};
	var ATTRS = ['placeholder', 'aria-label', 'title', 'data-placeholder', 'data-empty'];

	function swapText(fa) {
		document.querySelectorAll('[data-fa]').forEach(function (el) {
			if (!el.hasAttribute('data-en')) el.setAttribute('data-en', el.textContent);
			el.textContent = fa ? el.getAttribute('data-fa') : el.getAttribute('data-en');
		});
		ATTRS.forEach(function (attr) {
			document.querySelectorAll('[data-fa-' + attr + ']').forEach(function (el) {
				var store = 'data-en-' + attr;
				if (!el.hasAttribute(store)) el.setAttribute(store, el.getAttribute(attr) || '');
				el.setAttribute(attr, fa ? el.getAttribute('data-fa-' + attr) : el.getAttribute(store));
			});
		});
	}

	function setLang(code) {
		var fa = code === 'fa', html = document.documentElement;
		html.lang = fa ? 'fa-IR' : 'en-US';
		html.dir = fa ? 'rtl' : 'ltr';
		swapText(fa);
		window.wpuiL10n = fa ? FA_L10N : {};
		document.querySelectorAll('[data-demo-lang]').forEach(function (b) {
			b.setAttribute('aria-pressed', b.getAttribute('data-demo-lang') === code ? 'true' : 'false');
		});
		try { localStorage.setItem('wpui-demo-lang', code); } catch (e) { /* private mode */ }
		// Let pages re-render language-dependent content (e.g. table rows) before WPUI refreshes.
		document.dispatchEvent(new CustomEvent('demo:lang', { detail: { lang: code } }));
		if (window.WPUI && document.readyState !== 'loading') window.WPUI.init();
	}

	document.addEventListener('click', function (e) {
		var b = e.target.closest('[data-demo-lang]');
		if (b) setLang(b.getAttribute('data-demo-lang'));
	});

	var initial = new URLSearchParams(location.search).get('lang');
	if (!initial) { try { initial = localStorage.getItem('wpui-demo-lang'); } catch (e) { initial = null; } }
	window.demoLang = function () { return document.documentElement.lang.indexOf('fa') === 0 ? 'fa' : 'en'; };
	window.demoSetLang = setLang;
	// Deferred so page scripts can register their demo:lang listeners first.
	document.addEventListener('DOMContentLoaded', function () { setLang(initial === 'fa' ? 'fa' : 'en'); });
})();
