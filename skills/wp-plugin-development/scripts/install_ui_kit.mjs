#!/usr/bin/env node
/**
 * Copies the Smart Nik UI kit into a plugin and renames the "wpui" prefix.
 *
 * Usage: node install_ui_kit.mjs <target-dir> <prefix> [--frame <php-dir> --domain <text-domain>] [--force]
 *   e.g. node install_ui_kit.mjs my-plugin/assets/admin smnt --frame my-plugin/includes --domain my-plugin
 *   Writes smnt-ui.css, smnt-ui.js, smnt-brand.css, smnt-rail.css, smnt-rail.js.
 *   --frame also writes class-smnt-frame.php (class Smnt_Frame, for server-rendered pages) and smnt-legacy.css.
 *   Existing files are kept unless --force is given.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const take = (flag) => {
	const i = args.indexOf(flag);
	return i < 0 ? null : args.splice(i, 2)[1] ?? "";
};
const frame = take("--frame");
const domain = take("--domain");
const force = args.includes("--force");
const [dest, prefix] = args.filter((a) => a !== "--force");
const badFrame = (frame !== null || domain !== null) && !(frame && /^[a-z0-9][a-z0-9_-]*$/.test(domain || ""));
if (!dest || !/^[a-z][a-z0-9]{2,}$/.test(prefix || "") || prefix === "wpui" || badFrame) {
	process.stderr.write("Usage: node install_ui_kit.mjs <target-dir> <prefix> [--frame <php-dir> --domain <text-domain>] [--force]\nThe prefix is 3+ lowercase letters/digits, starts with a letter, and is not \"wpui\". --frame and --domain go together.\n");
	process.exit(2);
}

const kit = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "assets", "ui-kit");
const files = ["wpui.css", "wpui.js", "wpui-brand.css", "wpui-rail.css", "wpui-rail.js", ...(frame ? ["wpui-legacy.css"] : [])]
	.map((f) => [f, path.join(dest, f.replace(/^wpui(?=\.)/, `${prefix}-ui`).replace(/^wpui/, prefix))]);
if (frame) files.push(["Frame.php", path.join(frame, `class-${prefix}-frame.php`)]);

const taken = files.filter(([, to]) => fs.existsSync(to));
if (taken.length && !force) {
	process.stderr.write(`Already there (use --force to replace):\n${taken.map(([, to]) => `  ${to}`).join("\n")}\n`);
	process.exit(1);
}
for (const [from, to] of files) {
	const text = fs.readFileSync(path.join(kit, from), "utf8")
		.replaceAll("wpui-domain", () => domain)
		.replaceAll("wpui", prefix)
		.replaceAll("WPUI", prefix.toUpperCase())
		.replaceAll("Wpui", prefix[0].toUpperCase() + prefix.slice(1));
	fs.mkdirSync(path.dirname(to), { recursive: true });
	fs.writeFileSync(to, text);
	process.stdout.write(`${to}\n`);
}
