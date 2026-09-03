#!/usr/bin/env node
/**
 * Migración one-off: convierte grammar/*.json (esquema ad-hoc por tema) al esquema
 * unificado de bloques (`blocks[]`) descrito en el plan de rediseño.
 *
 * - Lee cada grammar/<topic>.json (excepto index.json).
 * - Trae id/icon/color/description desde grammar/index.json (los topic files no
 *   tienen hoy un campo top-level "description", solo el índice lo tiene).
 * - Convierte cada campo ad-hoc de sección (y los dos ad-hoc top-level:
 *   "comparison" y "pronounChanges") a bloques tipados dentro de `blocks[]`.
 * - Escribe el resultado a grammar-v2/<topic>.json (staging, NO sobrescribe los originales).
 * - Valida cada archivo de salida con js/data-schema.js y imprime un reporte.
 * - Imprime un chequeo de tamaño (ad-hoc viejo vs contenido nuevo capturado en blocks)
 *   por archivo, para detectar truncamientos.
 *
 * Uso: node tools/migration/migrate-grammar.js
 */
const fs = require("fs");
const path = require("path");
const { validateGrammarTopic } = require("../../js/data-schema.js");

const ROOT = path.join(__dirname, "..", "..");
const GRAMMAR_DIR = path.join(ROOT, "grammar");
const OUT_DIR = path.join(ROOT, "grammar-v2");

// ---------------------------------------------------------------------------
// Helpers de bajo nivel
// ---------------------------------------------------------------------------

function isPlainObject(v) {
	return v !== null && typeof v === "object" && !Array.isArray(v);
}

function jsonSize(v) {
	if (v === undefined) return 0;
	try {
		return JSON.stringify(v).length;
	} catch (e) {
		return 0;
	}
}

// Columnas = unión ordenada de claves vistas en los objetos del array (en orden
// de primera aparición), para no perder ninguna clave presente en cualquier item.
function orderedColumns(arr) {
	const cols = [];
	arr.forEach((item) => {
		if (!isPlainObject(item)) return;
		Object.keys(item).forEach((k) => {
			if (!cols.includes(k)) cols.push(k);
		});
	});
	return cols;
}

function toTableFromObjects(arr, title) {
	const columns = orderedColumns(arr);
	const rows = arr.map((item) => columns.map((c) => (isPlainObject(item) && item[c] !== undefined ? item[c] : "")));
	const block = { type: "table", columns, rows };
	if (title) block.title = title;
	return block;
}

// Preserva los items originales tal cual (strings u objetos) — minimiza riesgo
// de pérdida de contenido al no re-mapear claves.
function toListPreserve(arr, title) {
	const block = { type: "list", items: arr };
	if (title) block.title = title;
	return block;
}

function toComparisonPreserve(arr, title) {
	const block = { type: "comparison", items: arr };
	if (title) block.title = title;
	return block;
}

function toNote(content, title) {
	const block = { type: "note", content };
	if (title) block.title = title;
	return block;
}

// ---------------------------------------------------------------------------
// Conversión de "sections" anidadas (negative_questions, tag_questions) a subsection
// ---------------------------------------------------------------------------

function nestedToSubsection(nested) {
	const title = nested.tense || nested.title || nested.type || "Detalle";
	const blocks = [];
	if (typeof nested.structure === "string") blocks.push(toNote(nested.structure, "Estructura"));
	if (typeof nested.affirmative === "string") blocks.push(toNote(nested.affirmative, "Afirmativo"));
	if (typeof nested.negative === "string") blocks.push(toNote(nested.negative, "Negativo"));
	if (Array.isArray(nested.examples)) blocks.push(toListPreserve(nested.examples, "Ejemplos"));
	if (Array.isArray(nested.rules)) blocks.push(toListPreserve(nested.rules, "Reglas"));
	return { type: "subsection", title, blocks };
}

// ---------------------------------------------------------------------------
// Tabla de lookup: fieldName -> (value, sectionTitle) => block[]
// ---------------------------------------------------------------------------

const SECTION_FIELD_MAP = {
	purpose: (v) => [toNote(v, "Propósito")],
	basicRule: (v) => [toNote(v, "Regla básica")],
	formation: (v) => [toNote(v, "Formación")],
	note: (v) => [toNote(v)],

	mainStructures: (v) => [toListPreserve(v, "Estructuras principales")],
	timeExpressions: (v) => [toListPreserve(v, "Expresiones de tiempo")],
	structures: (v) => [toListPreserve(v, "Estructuras")],
	otherStructures: (v) => [toListPreserve(v, "Otras estructuras")],
	otherForms: (v) => [toListPreserve(v, "Otras formas")],
	pronouns: (v) => [toListPreserve(v, "Pronombres")],
	verbs: (v) => [toListPreserve(v, "Verbos")],
	expressions: (v) => [toListPreserve(v, "Expresiones")],
	commonMistakes: (v) => [toListPreserve(v, "Errores comunes")],
	specialCases: (v) => [toListPreserve(v, "Casos especiales")],
	intonationTypes: (v) => [toListPreserve(v, "Tipos de entonación")],

	irregularVerbs: (v) => [toTableFromObjects(v, "Verbos irregulares")],

	practiceComparison: (v) => [toComparisonPreserve(v, "Comparación práctica")],
	practiceExamples: (v) => [toComparisonPreserve(v, "Ejemplos comparativos")],
	transformations: (v) => [toComparisonPreserve(v, "Transformaciones")],
	comparisons: (v) => [toComparisonPreserve(v, "Comparaciones")],

	// "comparison" a nivel de sección puede ser array (clauses_of_result,
	// exclamatory_sentences); la forma objeto {title, examples} solo aparece a
	// nivel top-level y se maneja aparte en migrateTopic().
	comparison: (v) => (Array.isArray(v) ? [toComparisonPreserve(v, "Comparación")] : []),

	// "examples" ad-hoc a nivel de sección (distinto de uses[].example). La forma
	// varía por archivo: pares con_that/without_that son comparativos; el resto
	// son filas planas -> table.
	examples: (v) => {
		if (!Array.isArray(v) || v.length === 0) return [];
		const first = v[0];
		if (isPlainObject(first) && ("with_that" in first || "with_so" in first)) {
			return [toComparisonPreserve(v, "Ejemplos comparativos")];
		}
		return [toTableFromObjects(v, "Ejemplos")];
	},

	verbChanges: (v) => {
		if (!v || !Array.isArray(v.changes)) return [];
		return [toTableFromObjects(v.changes, v.title || "Cambios de verbos")];
	},
	timeChanges: (v) => {
		if (!v || !Array.isArray(v.changes)) return [];
		return [toTableFromObjects(v.changes, v.title || "Cambios de tiempo")];
	},

	// "sections" anidadas dentro de una sección -> cada una se vuelve un bloque subsection.
	sections: (v) => {
		if (!Array.isArray(v)) return [];
		return v.map(nestedToSubsection);
	},
};

const STAYS_AS_IS_SECTION_FIELDS = new Set(["title", "description", "structure", "uses", "forms", "blocks"]);

function migrateSection(section, sizeAcc) {
	const newSection = {};
	["title", "description", "structure", "uses", "forms"].forEach((f) => {
		if (section[f] !== undefined) newSection[f] = section[f];
	});

	const blocks = [];
	Object.keys(section).forEach((key) => {
		if (STAYS_AS_IS_SECTION_FIELDS.has(key)) return;
		const value = section[key];
		sizeAcc.oldSize += jsonSize(value);
		const converter = SECTION_FIELD_MAP[key];
		let newBlocks;
		if (converter) {
			newBlocks = converter(value, section.title) || [];
		} else {
			console.warn(`    ! campo ad-hoc sin mapeo conocido: "${key}" en sección "${section.title}" -> preservado como note`);
			newBlocks = [toNote(typeof value === "string" ? value : JSON.stringify(value), key)];
		}
		blocks.push(...newBlocks);
	});

	blocks.forEach((b) => (sizeAcc.newSize += jsonSize(b)));

	if (blocks.length > 0) newSection.blocks = blocks;
	return newSection;
}

// ---------------------------------------------------------------------------
// Migración a nivel de tema (topic)
// ---------------------------------------------------------------------------

const KNOWN_TOP_LEVEL_FIELDS = new Set([
	"id",
	"title",
	"subtitle",
	"level",
	"estimatedTime",
	"description",
	"sections",
	"tips",
	"comparison",
	"pronounChanges",
]);

function migrateTopic(fileName, topicData, indexEntry) {
	const sizeAcc = { oldSize: 0, newSize: 0 };
	const out = {};

	out.id = indexEntry ? indexEntry.id : path.basename(fileName, ".json");
	out.title = topicData.title;
	out.subtitle = topicData.subtitle;
	out.level = topicData.level;
	out.icon = indexEntry ? indexEntry.icon : undefined;
	out.color = indexEntry ? indexEntry.color : undefined;
	if (topicData.estimatedTime) out.estimatedTime = topicData.estimatedTime;
	// Los topic files no tienen hoy top-level "description" — solo vive en index.json.
	out.description = indexEntry ? indexEntry.description : topicData.description;

	const sections = (topicData.sections || []).map((s) => migrateSection(s, sizeAcc));

	const extraSections = [];

	if (topicData.pronounChanges) {
		const pc = topicData.pronounChanges;
		sizeAcc.oldSize += jsonSize(pc);
		const blocks = [];
		if (typeof pc.description === "string") blocks.push(toNote(pc.description));
		if (Array.isArray(pc.changes)) blocks.push(toTableFromObjects(pc.changes));
		blocks.forEach((b) => (sizeAcc.newSize += jsonSize(b)));
		extraSections.push({ title: pc.title || "Cambios de Pronombres", blocks });
	}

	if (topicData.comparison && !Array.isArray(topicData.comparison)) {
		const cmp = topicData.comparison;
		sizeAcc.oldSize += jsonSize(cmp);
		const blocks = [];
		if (Array.isArray(cmp.examples)) blocks.push(toComparisonPreserve(cmp.examples));
		blocks.forEach((b) => (sizeAcc.newSize += jsonSize(b)));
		extraSections.push({ title: cmp.title || "Comparación", blocks });
	}

	out.sections = sections.concat(extraSections);
	if (topicData.tips) out.tips = topicData.tips;

	Object.keys(topicData).forEach((k) => {
		if (!KNOWN_TOP_LEVEL_FIELDS.has(k)) {
			console.warn(`  ! campo ad-hoc top-level sin mapeo: "${k}" en ${fileName}`);
		}
	});

	return { out, sizeAcc };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

function main() {
	if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });

	const indexPath = path.join(GRAMMAR_DIR, "index.json");
	const indexData = JSON.parse(fs.readFileSync(indexPath, "utf8"));
	const indexById = {};
	(indexData.grammarTopics || []).forEach((t) => {
		indexById[t.id] = t;
	});

	const files = fs
		.readdirSync(GRAMMAR_DIR)
		.filter((f) => f.endsWith(".json") && f !== "index.json")
		.sort();

	console.log(`Migrando ${files.length} archivos de gramática...\n`);

	const results = [];

	files.forEach((fileName) => {
		const topicId = path.basename(fileName, ".json");
		const filePath = path.join(GRAMMAR_DIR, fileName);
		const topicData = JSON.parse(fs.readFileSync(filePath, "utf8"));
		const indexEntry = indexById[topicId];
		if (!indexEntry) {
			console.warn(`! No se encontró entrada en index.json para "${topicId}" — id/icon/color/description quedarán incompletos.`);
		}

		console.log(`- ${fileName}`);
		const { out, sizeAcc } = migrateTopic(fileName, topicData, indexEntry);

		const outPath = path.join(OUT_DIR, fileName);
		fs.writeFileSync(outPath, JSON.stringify(out, null, "\t") + "\n", "utf8");

		const { valid, errors } = validateGrammarTopic(out);

		results.push({ fileName, valid, errors, sizeAcc });
	});

	console.log("\n=== Reporte de validación ===");
	let allValid = true;
	results.forEach(({ fileName, valid, errors }) => {
		if (valid) {
			console.log(`PASS  ${fileName}`);
		} else {
			allValid = false;
			console.log(`FAIL  ${fileName}`);
			errors.forEach((e) => console.log(`      - ${e}`));
		}
	});

	console.log("\n=== Chequeo de tamaño (ad-hoc viejo vs blocks nuevo) ===");
	results.forEach(({ fileName, sizeAcc }) => {
		const { oldSize, newSize } = sizeAcc;
		if (oldSize === 0) {
			console.log(`${fileName}: sin campos ad-hoc (nada que migrar a blocks)`);
			return;
		}
		const ratio = ((newSize / oldSize) * 100).toFixed(1);
		const flag = newSize < oldSize * 0.8 ? "  <-- REVISAR (caída > 20%)" : "";
		console.log(`${fileName}: ad-hoc=${oldSize}c  blocks=${newSize}c  (${ratio}%)${flag}`);
	});

	console.log("");
	if (allValid) {
		console.log(`Todos los ${results.length} archivos migrados validan correctamente.`);
	} else {
		console.log(`ATENCIÓN: hay archivos con errores de validación — revisar antes de promover.`);
		process.exitCode = 1;
	}
}

main();
