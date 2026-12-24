#!/usr/bin/env node
/**
 * Lists what an admin UI is wired to, so a redesign does not break it.
 *
 * Usage:
 *   node admin_ui_inventory.mjs <plugin-dir> [--out before.json]     list and optionally save
 *   node admin_ui_inventory.mjs <plugin-dir> --compare before.json   what is missing or new since then
 *
 * Reads the PHP and JS source as text: names built at run time appear as written in the code
 * (e.g. smart[rules][{…}][on]), and names passed through helper functions are not found.
 * Exit code: 0 = fine, 1 = something from the saved list is missing, 2 = usage error.
 */
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const take = (flag) => {
	const i = args.indexOf(flag);
	return i < 0 ? null : args.splice(i, 2)[1] ?? "";
};
const out = take("--out");
const compare = take("--compare");
const dir = args[0];
if (!dir || !fs.existsSync(dir) || out === "" || compare === "" || (compare && !fs.existsSync(compare))) {
	process.stderr.write("Usage: node admin_ui_inventory.mjs <plugin-dir> [--out before.json | --compare before.json]\n");
	process.exit(2);
}

const SKIP = new Set(["node_modules", "vendor", "dist", "build", "release", "languages", "tests", "local-wp"]);
const files = [];
(function walk(d) {
	for (const e of fs.readdirSync(d, { withFileTypes: true })) {
		if (e.name.startsWith(".") || SKIP.has(e.name)) continue;
		const p = path.join(d, e.name);
		if (e.isDirectory()) walk(p);
		else if (/\.(php|js)$/.test(e.name) && !/\.min\.js$/.test(e.name)) files.push(p);
	}
})(dir);

// Things that must survive the redesign: [group, pattern, file type].
const KEEP = [
	["menu pages", /\badd_(?:menu|submenu|options|management|theme|users|dashboard)_page\s*\(([\s\S]{0,600}?)\)\s*;/g, "php"],
	["form actions", /<form\b[^>]*?\baction=(["'])(.*?)\1/g, "php"],
	["field names", /<(?:input|select|textarea|button)\b(?:[^>]|(?<=\?)>)*?\sname=(["'])(.*?)\1/g, "php"],
	["nonces and option groups", /\b(?:wp_nonce_field|settings_fields|wp_nonce_url|wp_create_nonce|check_admin_referer|check_ajax_referer|wp_verify_nonce)\s*\(([^;]{0,200}?)\)\s*[;)]/g, "php"],
	["form and AJAX handlers", /["'](?:admin_post_|wp_ajax_)(?:nopriv_)?[\w-]*["'](?:\s*\.\s*[\w:$]+)?/g, "php"],
	["AJAX calls and REST paths", /\baction\s*[:=]\s*["']([\w-]+)["']|\bpath\s*:\s*["']([^"']+)["']/g, "js"],
	["settings", /\bregister_setting\s*\(([^,]+,[^,)]+)/g, "php"],
	["hooks offered", /\b(?:do_action|apply_filters)\s*\(\s*(["'][^"']+["'])/g, "php"],
];
// Old markup still to be replaced: only counted.
const OLD = { "form-table": /form-table/g, "nav-tab": /nav-tab-wrapper/g, "widefat table": /\bwidefat\b/g, WP_List_Table: /extends\s+\\?WP_List_Table/g, "core buttons": /button-(?:primary|secondary)|submit_button\s*\(/g, "inline <style>": /<style\b/g, "inline <script>": /<script\b/g, "style attributes": /\sstyle=["']/g };

const tidy = (s) => s.replace(/<\?(?:php|=)?\s*(?:echo\s+)?([\s\S]*?);?\s*\?>/g, (_, c) => `{${c.replace(/\s+/g, " ").replace(/^esc_\w+\(\s*(.*?)\s*\)$/, "$1").trim()}}`).replace(/\s+/g, " ").trim();
const found = Object.fromEntries(KEEP.map(([g]) => [g, {}]));
const old = Object.fromEntries(Object.keys(OLD).map((k) => [k, 0]));
for (const file of files) {
	const text = fs.readFileSync(file, "utf8"), type = path.extname(file).slice(1), rel = path.relative(dir, file).replaceAll("\\", "/");
	for (const [group, re, only] of KEEP) {
		if (only !== type) continue;
		for (const m of text.matchAll(re)) {
			let v = tidy(m.slice(1).filter((x) => x && x !== '"' && x !== "'").pop() ?? m[0]);
			// A menu entry is its slug and capability; labels and callbacks may change.
			if (group === "menu pages") v = splitArgs(v).filter((_, i, a) => (/submenu/.test(m[0]) ? [0, 3, 4] : [2, 3]).includes(i) && i < a.length).join(", ");
			(found[group][v] ??= []).push(`${rel}:${text.slice(0, m.index).split("\n").length}`);
		}
	}
	if (type === "php") for (const [k, re] of Object.entries(OLD)) old[k] += (text.match(re) || []).length;
}
function splitArgs(s) {
	const parts = [""];
	let depth = 0, quote = "";
	for (const c of s) {
		if (quote) { if (c === quote) quote = ""; } else if (c === "'" || c === '"') quote = c;
		else if ("([".includes(c)) depth++;
		else if (")]".includes(c)) depth--;
		if (c === "," && !depth && !quote) parts.push(""); else parts[parts.length - 1] += c;
	}
	return parts.map((p) => p.trim());
}

const say = (s) => process.stdout.write(`${s}\n`);
if (compare) {
	const before = JSON.parse(fs.readFileSync(compare, "utf8"));
	let missing = 0;
	for (const [group, was] of Object.entries(before.keep)) {
		const now = found[group] ?? {};
		const gone = Object.keys(was).filter((k) => !(k in now)), added = Object.keys(now).filter((k) => !(k in was));
		// The same name in several forms or pages: losing one of them shows only in the count.
		const fewer = Object.keys(was).filter((k) => k in now && now[k].length < was[k].length);
		if (!gone.length && !added.length && !fewer.length) continue;
		say(`\n${group}`);
		gone.forEach((k) => say(`  MISSING  ${k}   (was ${was[k].join(", ")})`));
		fewer.forEach((k) => say(`  FEWER    ${k}   ${was[k].length} → ${now[k].length}   (was ${was[k].join(", ")})`));
		added.forEach((k) => say(`  new      ${k}   (${now[k].join(", ")})`));
		missing += gone.length + fewer.length;
	}
	say("\nOld markup, before → now");
	for (const k of Object.keys(OLD)) if (before.old[k] || old[k]) say(`  ${k}: ${before.old[k] ?? 0} → ${old[k]}`);
	say(missing ? `\n${missing} item(s) missing or fewer. Restore each one or explain why it may go.` : "\nNothing is missing.");
	process.exit(missing ? 1 : 0);
}
for (const [group, items] of Object.entries(found)) {
	const keys = Object.keys(items);
	say(`\n${group} (${keys.length})`);
	keys.forEach((k) => say(`  ${k}   ${items[k].join(", ")}`));
}
say("\nOld markup");
for (const [k, c] of Object.entries(old)) if (c) say(`  ${k}: ${c}`);
if (out) { fs.writeFileSync(out, JSON.stringify({ keep: found, old }, null, 1)); say(`\nSaved to ${out}`); }
