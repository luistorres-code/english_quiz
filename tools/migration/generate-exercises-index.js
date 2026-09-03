#!/usr/bin/env node
/**
 * generate-exercises-index.js
 *
 * Regenerates `exercises/index.json` by listing every `.json` file in
 * `exercises/` (excluding `index.json` itself and any `README.md`), in the
 * existing envelope shape:
 *   { "exercises": ["file1.json", ...], "lastUpdated": "YYYY-MM-DD", "version": "1.0" }
 *
 * Run this after promoting newly migrated files into `exercises/` so the
 * index picks up both the original 7 files and anything newly promoted
 * from `archived-exercises/`.
 *
 * Usage: node tools/migration/generate-exercises-index.js
 */

const fs = require("fs");
const path = require("path");

const EXERCISES_DIR = path.join(__dirname, "..", "..", "exercises");
const INDEX_PATH = path.join(EXERCISES_DIR, "index.json");

function todayIso() {
	const d = new Date();
	const yyyy = d.getFullYear();
	const mm = String(d.getMonth() + 1).padStart(2, "0");
	const dd = String(d.getDate()).padStart(2, "0");
	return `${yyyy}-${mm}-${dd}`;
}

function main() {
	const files = fs
		.readdirSync(EXERCISES_DIR)
		.filter((f) => {
			const lower = f.toLowerCase();
			if (lower === "index.json") return false;
			if (lower === "readme.md") return false;
			return lower.endsWith(".json");
		})
		.sort();

	const index = {
		exercises: files,
		lastUpdated: todayIso(),
		version: "1.0",
	};

	fs.writeFileSync(INDEX_PATH, JSON.stringify(index, null, "\t") + "\n", "utf8");
	console.log(`Wrote ${INDEX_PATH} with ${files.length} exercise files.`);
}

main();
