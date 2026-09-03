#!/usr/bin/env node
/**
 * Regenera el catálogo delgado grammar/index.json a partir de los campos
 * top-level de cada tema migrado en grammar-v2/*.json.
 *
 * Uso: node tools/migration/generate-grammar-index.js
 * (correr después de migrate-grammar.js, antes de promover grammar-v2/ -> grammar/)
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..", "..");
const SRC_DIR = path.join(ROOT, "grammar-v2");
const OUT_PATH = path.join(SRC_DIR, "index.json");

function main() {
	const files = fs
		.readdirSync(SRC_DIR)
		.filter((f) => f.endsWith(".json") && f !== "index.json")
		.sort();

	const grammarTopics = files.map((fileName) => {
		const data = JSON.parse(fs.readFileSync(path.join(SRC_DIR, fileName), "utf8"));
		return {
			id: data.id,
			title: data.title,
			subtitle: data.subtitle,
			description: data.description,
			level: data.level,
			icon: data.icon,
			color: data.color,
		};
	});

	fs.writeFileSync(OUT_PATH, JSON.stringify({ grammarTopics }, null, "\t") + "\n", "utf8");
	console.log(`Generado ${OUT_PATH} con ${grammarTopics.length} temas.`);
}

main();
