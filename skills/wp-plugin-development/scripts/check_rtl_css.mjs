#!/usr/bin/env node
/**
 * Flags physical (direction-dependent) CSS that breaks RTL admin screens and
 * suggests the logical-property replacement.
 *
 * Usage: node skills/wp-plugin-development/scripts/check_rtl_css.mjs <file-or-dir> [...]
 *   Scans .css / .scss files (directories recursively, skipping node_modules,
 *   vendor and *-rtl.css). Add the comment "rtl-ok" on a line to allow it.
 * Exit code: 0 = clean, 1 = findings, 2 = usage error.
 */
import fs from "node:fs";
import path from "node:path";

const RULES = [
	[/(?<![\w-])margin-(left|right)\s*:/, (m) => `margin-inline-${m[1] === "left" ? "start" : "end"}`],
	[/(?<![\w-])padding-(left|right)\s*:/, (m) => `padding-inline-${m[1] === "left" ? "start" : "end"}`],
	[/(?<![\w-])border-(left|right)(-width|-color|-style)?\s*:/, (m) => `border-inline-${m[1] === "left" ? "start" : "end"}${m[2] || ""}`],
	[/(?<![\w-])border-(top|bottom)-(left|right)-radius\s*:/, (m) => `border-${m[1] === "top" ? "start" : "end"}-${m[2] === "left" ? "start" : "end"}-radius`],
	[/(?:^|[;{\s])(left|right)\s*:/, (m) => `inset-inline-${m[1] === "left" ? "start" : "end"}`],
	[/(?<![\w-])text-align\s*:\s*(left|right)\b/, (m) => `text-align: ${m[1] === "left" ? "start" : "end"}`],
	[/(?<![\w-])float\s*:\s*(left|right)\b/, (m) => `float: inline-${m[1] === "left" ? "start" : "end"} (or flex/grid)`],
	[/(?<![\w-])clear\s*:\s*(left|right)\b/, (m) => `clear: inline-${m[1] === "left" ? "start" : "end"}`],
	[/translateX\(\s*-?\d/, () => "inset-inline-* or a [dir=rtl] override (translateX does not mirror)"],
	[/background-position(-x)?\s*:[^;]*\b(left|right)\b/, () => "add a [dir=\"rtl\"] override and mark both lines rtl-ok"],
];

function walk(p, out) {
	const st = fs.statSync(p);
	if (st.isDirectory()) {
		for (const name of fs.readdirSync(p)) {
			if (name === "node_modules" || name === "vendor" || name.startsWith(".")) continue;
			walk(path.join(p, name), out);
		}
	} else if (/\.s?css$/.test(p) && !/-rtl(\.min)?\.css$/.test(p)) {
		out.push(p);
	}
	return out;
}

const args = process.argv.slice(2);
if (!args.length) {
	process.stderr.write("Usage: node check_rtl_css.mjs <file-or-dir> [...]\n");
	process.exit(2);
}

const files = args.flatMap((a) => (fs.existsSync(a) ? walk(a, []) : (process.stderr.write(`Not found: ${a}\n`), [])));
let findings = 0;
for (const file of files) {
	const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
	let inComment = false;
	lines.forEach((raw, i) => {
		let line = raw;
		// Strip block comments (single- and multi-line) before matching.
		if (inComment) {
			const end = line.indexOf("*/");
			if (end === -1) return;
			line = line.slice(end + 2);
			inComment = false;
		}
		const allowed = /rtl-ok/.test(raw);
		line = line.replace(/\/\*.*?\*\//g, "");
		const start = line.indexOf("/*");
		if (start > -1) { line = line.slice(0, start); inComment = true; }
		if (allowed) return;
		for (const [re, fix] of RULES) {
			const m = line.match(re);
			if (m) {
				findings++;
				process.stdout.write(`${file}:${i + 1}: ${m[0].trim()}  →  ${fix(m)}\n`);
			}
		}
	});
}

if (findings) {
	process.stdout.write(`\n${findings} RTL issue(s) in ${files.length} file(s).\n`);
	process.exit(1);
}
process.stdout.write(`OK: no physical-direction CSS in ${files.length} file(s).\n`);
