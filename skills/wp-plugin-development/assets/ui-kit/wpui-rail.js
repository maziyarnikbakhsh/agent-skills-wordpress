/*!
 * Smart Nik UI — rail navigation and bar chart. Vanilla JS; loads after wpui.js.
 *
 * Rail (starts by itself on .wpui[data-layout="rail"]):
 *   [data-wpui-nav-search]   filters the menu; data-words="…" on an item adds hidden search words
 *   [data-wpui-nav-none]     shown when nothing matches
 *   [data-wpui-nav-open], [data-wpui-nav-close], .wpui-scrim   drawer on screens up to 960px
 *   [data-wpui-crumb]        gets the name of the current section
 *   [data-wpui-goto="section"] or "section:tab"   opens a section, and a tab inside it
 *   Event "wpui:section" on the root, detail.id: a section was opened (also once on load)
 *
 * WPUI.railRefresh(root)     call after adding, removing or renaming menu items
 * WPUI.barChart(box, opts)   stacked good/bad columns; opts:
 *   { rows: [{ label, short?, ok, bad }], name, okLabel, badLabel, tableLabel, headLabel }
 *   Oldest row first. Calling it again on the same box redraws it.
 */
(function (window, document) {
	'use strict';
	var WPUI = window.WPUI = window.WPUI || {};
	var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
	/* Ignores spaces, half-spaces and Arabic forms of ye and kaf. */
	var norm = function (s) { return s.replace(/[\u200c\s]/g, '').replace(/\u064a/g, '\u06cc').replace(/\u0643/g, '\u06a9').toLowerCase(); };

	function rail(root) {
		if (root._wpuiRail) return;
		var q = function (s) { return root.querySelector(s); };
		var nav = q('.wpui-sidenav'), content = q('.wpui-app__content'), side = q('.wpui-sidebar');
		if (!nav || !content || !side) return;
		var input = q('[data-wpui-nav-search]'), none = q('[data-wpui-nav-none]'), crumb = q('[data-wpui-crumb]');
		var openBtn = q('[data-wpui-nav-open]'), closeBtn = q('[data-wpui-nav-close]'), scrim = q('.wpui-scrim');
		var last = null;

		var item = function () { return nav.querySelector('[aria-selected="true"], [aria-current="page"]'); };
		function sync() {
			var it = item(); if (!it) return;
			var id = it.getAttribute('aria-controls') || it.id, name = it.querySelector('.wpui-sidenav__text > span') || it;
			if (crumb) crumb.textContent = name.textContent;
			if (id === last) return;
			last = id;
			root.dispatchEvent(new CustomEvent('wpui:section', { detail: { id: id } }));
		}
		function filter() {
			var text = norm(input ? input.value : ''), any = false, group = null, shown = false;
			var close = function () { if (group) group.hidden = !shown; };
			Array.prototype.forEach.call(nav.children, function (c) {
				if (c.classList.contains('wpui-sidenav__group')) { close(); group = c; shown = false; return; }
				var hit = norm(c.textContent + ' ' + (c.dataset.words || '')).indexOf(text) > -1;
				c.hidden = !hit;
				if (hit) { any = true; if (!c.classList.contains('wpui-sidenav__end')) shown = true; }
			});
			close();
			if (none) none.hidden = any;
		}
		function drawer(open, focus) {
			if (!openBtn || open === root.classList.contains('is-nav-open')) return;
			root.classList.toggle('is-nav-open', open);
			openBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
			content.inert = open;
			document.documentElement.style.overflow = open ? 'hidden' : '';
			var to = open ? closeBtn : focus || openBtn;
			if (to) to.focus({ preventScroll: true });
		}

		if (input) input.addEventListener('input', filter);
		if (openBtn) openBtn.addEventListener('click', function () { drawer(true); });
		if (closeBtn) closeBtn.addEventListener('click', function () { drawer(false); });
		if (scrim) scrim.addEventListener('click', function () { drawer(false); });
		document.addEventListener('keydown', function (e) { if (e.key === 'Escape') drawer(false); });
		var small = window.matchMedia('(max-width: 960px)');
		small.addEventListener('change', function () { if (!small.matches) drawer(false); });
		/* Choosing a section closes the drawer; arrow keys only move, so they keep it open. */
		nav.addEventListener('click', function (e) {
			if (!root.classList.contains('is-nav-open') || !e.target.closest('button')) return;
			setTimeout(function () { var it = item(); drawer(false, it && document.getElementById(it.getAttribute('aria-controls'))); window.scrollTo(0, 0); });
		});
		root.addEventListener('click', function (e) {
			var g = e.target.closest('[data-wpui-goto]'); if (!g) return;
			var to = g.getAttribute('data-wpui-goto').split(':');
			var tab = nav.querySelector('[aria-controls="' + to[0] + '"]'), inner = to[1] && root.querySelector('[aria-controls="' + to[1] + '"]');
			if (tab) tab.click();
			if (inner) inner.click();
			window.scrollTo(0, 0);
		});
		nav.addEventListener('wpui:tab', sync);
		/* wpui.js opens the section of the address hash without an event, after this file has run. */
		window.addEventListener('hashchange', function () { setTimeout(sync); });
		root._wpuiRail = { refresh: function () { filter(); sync(); } };
		filter();
		setTimeout(sync);
	}
	WPUI.railRefresh = function (root) { rail(root); if (root._wpuiRail) root._wpuiRail.refresh(); };

	/* Time follows the reading direction: right to left in Persian, left to right in English. */
	WPUI.barChart = function (box, o) {
		var D = o.rows, RTL = getComputedStyle(box).direction === 'rtl', fmt = new Intl.NumberFormat(document.documentElement.lang || 'en', { maximumFractionDigits: 0 }), n = function (x) { return fmt.format(x); };
		var W = Math.max(300, box.clientWidth || 640), H = 220, L = 6, R = 40, T = 10, B = 26;
		var top = Math.max.apply(null, [3].concat(D.map(function (d) { return d.ok + (d.bad || 0); }))), step = Math.pow(10, Math.floor(Math.log10(top / 3)));
		step = [1, 2, 5, 10].map(function (k) { return k * step; }).filter(function (s) { return s * 3 >= top; })[0];
		var max = step * 3, y = function (v) { return T + (H - T - B) * (1 - v / max); }, band = (W - L - R) / Math.max(D.length, 1), bw = Math.min(22, band * .6), out = '', mx = function (x) { return RTL ? x : W - x; };
		[0, 1, 2, 3].forEach(function (k) { var v = k * step; out += '<line class="grid" x1="' + mx(L) + '" x2="' + mx(W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text x="' + mx(W - R + 8) + '" y="' + (y(v) + 4) + '" direction="ltr" text-anchor="' + (RTL ? 'start' : 'end') + '">' + n(v) + '</text>'; });
		var bar = function (x, y0, y1, c) { var r = Math.min(4, y1 - y0); return y1 - y0 < .5 ? '' : '<path class="' + c + '" d="M' + x + ' ' + y1 + 'V' + (y0 + r) + 'q0 ' + -r + ' ' + r + ' ' + -r + 'h' + (bw - 2 * r) + 'q' + r + ' 0 ' + r + ' ' + r + 'V' + y1 + 'z"/>'; };
		var lines = function (d) { return [o.okLabel + ': ' + n(d.ok)].concat(o.badLabel ? [o.badLabel + ': ' + n(d.bad || 0)] : []); };
		D.forEach(function (d, i) {
			/* Newest row sits at the reading end. */
			var k = D.length - 1 - i, c = mx(L + band * (k + .5)), x = c - bw / 2, bad = d.bad || 0;
			if (bad) out += (d.ok ? '<rect class="ok" x="' + x + '" width="' + bw + '" y="' + y(d.ok) + '" height="' + (y(0) - y(d.ok)) + '"/>' : '') + bar(x, y(d.ok + bad) - (d.ok ? 2 : 0), y(d.ok) - (d.ok ? 2 : 0), 'bad');
			else out += bar(x, y(d.ok), y(0), 'ok');
			if (band > 34 || k % 2 === 0) out += '<text x="' + c + '" y="' + (H - 6) + '" text-anchor="middle">' + esc(d.short || d.label) + '</text>';
			out += '<rect class="hit" tabindex="0" role="img" aria-label="' + esc([d.label].concat(lines(d)).join(', ')) + '" data-k="' + i + '" data-x="' + c + '" x="' + (c - band / 2) + '" y="0" width="' + band + '" height="' + (H - B) + '"/>';
		});
		var was = box.querySelector('details'), cells = function (tag, a) { return '<tr>' + a.map(function (v) { return '<' + tag + '>' + esc(v) + '</' + tag + '>'; }).join('') + '</tr>'; };
		box.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="group" aria-label="' + esc(o.name) + '">' + out + '</svg><div class="wpui-tip" hidden></div><details' + (was && was.open ? ' open' : '') + '><summary>' + esc(o.tableLabel) + '</summary><table class="wpui-table"><thead>' + cells('th', [o.headLabel, o.okLabel].concat(o.badLabel ? [o.badLabel] : [])) + '</thead><tbody>' +
			D.map(function (d) { return cells('td', [d.label, n(d.ok)].concat(o.badLabel ? [n(d.bad || 0)] : [])); }).reverse().join('') + '</tbody></table></details>';
		var tip = box.querySelector('.wpui-tip');
		box.querySelectorAll('.hit').forEach(function (hit) {
			var show = function () {
				var d = D[hit.dataset.k], x = +hit.dataset.x;
				tip.innerHTML = '<b>' + esc(d.label) + '</b>' + lines(d).map(esc).join('<br>'); tip.hidden = false;
				var at = x > W / 2 ? x - band / 2 - 8 - tip.offsetWidth : x + band / 2 + 8;
				tip.style.insetInlineStart = (RTL ? W - at - tip.offsetWidth : at) + 'px';
			}, hide = function () { tip.hidden = true; };
			hit.addEventListener('mouseenter', show); hit.addEventListener('focus', show); hit.addEventListener('mouseleave', hide); hit.addEventListener('blur', hide);
		});
		box._wpuiChart = o;
		if (!box.classList.contains('wpui-chart')) box.classList.add('wpui-chart');
	};
	var sizing;
	window.addEventListener('resize', function () {
		clearTimeout(sizing);
		sizing = setTimeout(function () { document.querySelectorAll('.wpui-chart').forEach(function (b) { if (b._wpuiChart && b.clientWidth) WPUI.barChart(b, b._wpuiChart); }); }, 150);
	});

	function start() { document.querySelectorAll('.wpui[data-layout="rail"]').forEach(rail); }
	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})(window, document);
