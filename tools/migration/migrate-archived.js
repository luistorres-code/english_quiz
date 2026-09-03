#!/usr/bin/env node
/**
 * migrate-archived.js
 *
 * One-off migration script for the legacy content under `archived-exercises/`
 * (38 files spread across dated subfolders `ago_2025/`, `sept_2025/`,
 * `exercises_oct_2025/`, plus loose files at the archived root).
 *
 * The dated subfolders are DATE buckets, not format boundaries, so files are
 * classified by inspecting their actual fields, not by which folder they
 * live in:
 *
 *   Group A — every question already has a `type`, and any `short_answer`
 *             question already uses `correctAnswer` (or there is none).
 *             Light-touch normalize: fill envelope defaults + id.
 *   Group B — has `type` everywhere, but at least one `short_answer`
 *             question uses the legacy `answer`/`hints` shape instead of
 *             `correctAnswer`/`alternatives`/`hint`. Needs the short_answer
 *             remap.
 *   Group C — some/all questions are missing `type` entirely but are
 *             shaped like multiple_choice (`answerOptions` present).
 *             Inject `"type": "multiple_choice"`.
 *   Group D — `reading_comprehension` questions. Verified against the
 *             canonical nested shape (`questionText` on nested items) and
 *             normalized like any other question type otherwise.
 *
 * Output goes to a FLAT staging directory `archived-exercises-v2/` (no
 * date-subfolder nesting — these are being promoted into the flat
 * `exercises/` tree). Filename collisions across subfolders are resolved
 * with a `_2`, `_3`, ... suffix, and reported.
 *
 * `README.md` and any `index.json` (per-folder legacy catalog) are skipped
 * entirely — once content is promoted those catalogs are discarded, not
 * migrated as schema.
 *
 * Usage: node tools/migration/migrate-archived.js
 */

const fs = require("fs");
const path = require("path");
const { validateExerciseSet } = require("../../js/data-schema.js");

const SRC_DIR = path.join(__dirname, "..", "..", "archived-exercises");
const OUT_DIR = path.join(__dirname, "..", "..", "archived-exercises-v2");

const DEFAULTS = {
	level: "A2-B2",
	estimatedTime: "15-20 minutos",
	category: "mixed",
};

function deriveId(fileName) {
	return fileName.replace(/\.json$/i, "");
}

function walk(dir) {
	const results = [];
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const full = path.join(dir, entry.name);
		if (entry.isDirectory()) {
			results.push(...walk(full));
		} else if (entry.isFile()) {
			const lower = entry.name.toLowerCase();
			if (lower === "readme.md" || lower === "index.json") continue;
			if (!lower.endsWith(".json")) continue;
			results.push(full);
		}
	}
	return results;
}

/**
 * Classifies a question and reports which group-level transform it needed.
 * Returns { question, needsTypeInjection, needsShortAnswerRemap }.
 */
function normalizeQuestion(q) {
	const question = { ...q };
	let needsTypeInjection = false;
	let needsShortAnswerRemap = false;
	let needsBooleanCoercion = false;

	// Group C: no `type` but shaped like multiple_choice.
	if (!question.type && question.answerOptions) {
		question.type = "multiple_choice";
		needsTypeInjection = true;
	}

	// Widespread in the dated archive folders: true_false `answer` stored as the
	// string "true"/"false" instead of a real boolean. The live renderer already
	// coerces via String(answer) so this is lossless, but the schema validator
	// requires an actual boolean.
	if (question.type === "true_false" && typeof question.answer === "string") {
		const normalized = question.answer.trim().toLowerCase();
		if (normalized === "true" || normalized === "false") {
			question.answer = normalized === "true";
			needsBooleanCoercion = true;
		}
	}

	// Safety net (not observed in archived data as of this migration, but kept
	// symmetric with migrate-exercises.js): a fill_in_the_blanks/multi_fill_in_the_blanks
	// question using the correctAnswer/alternatives shape instead of questionParts
	// is really a short_answer question mislabeled.
	if ((question.type === "fill_in_the_blanks" || question.type === "multi_fill_in_the_blanks") && !question.questionParts && question.correctAnswer !== undefined) {
		question.type = "short_answer";
	}

	// Group B: legacy short_answer using `answer` (string|array) + `hints` (array).
	if (question.type === "short_answer" && question.correctAnswer === undefined && question.answer !== undefined) {
		const legacyAnswer = question.answer;
		const legacyHints = question.hints;

		if (Array.isArray(legacyAnswer)) {
			question.correctAnswer = legacyAnswer[0];
			if (legacyAnswer.length > 1) {
				question.alternatives = legacyAnswer.slice(1);
			}
		} else {
			question.correctAnswer = legacyAnswer;
		}
		delete question.answer;

		if (Array.isArray(legacyHints) && legacyHints.length > 0) {
			question.hint = legacyHints[0];
			question.hints = legacyHints; // preserve full array
		}
		needsShortAnswerRemap = true;
	}

	// Group D: reading_comprehension - recurse into nested questions.
	if (question.type === "reading_comprehension" && Array.isArray(question.questions)) {
		const nestedResults = question.questions.map(normalizeQuestion);
		question.questions = nestedResults.map((r) => r.question);
		needsTypeInjection = needsTypeInjection || nestedResults.some((r) => r.needsTypeInjection);
		needsShortAnswerRemap = needsShortAnswerRemap || nestedResults.some((r) => r.needsShortAnswerRemap);
		needsBooleanCoercion = needsBooleanCoercion || nestedResults.some((r) => r.needsBooleanCoercion);
	}

	return { question, needsTypeInjection, needsShortAnswerRemap, needsBooleanCoercion };
}

function classifyAndNormalize(data) {
	let needsTypeInjection = false;
	let needsShortAnswerRemap = false;
	let needsBooleanCoercion = false;
	let hasReadingComprehension = false;

	const questions = (data.questions || []).map((q) => {
		if (q.type === "reading_comprehension") hasReadingComprehension = true;
		const result = normalizeQuestion(q);
		needsTypeInjection = needsTypeInjection || result.needsTypeInjection;
		needsShortAnswerRemap = needsShortAnswerRemap || result.needsShortAnswerRemap;
		needsBooleanCoercion = needsBooleanCoercion || result.needsBooleanCoercion;
		return result.question;
	});

	let group;
	if (needsTypeInjection) {
		group = "C";
	} else if (hasReadingComprehension) {
		group = "D";
	} else if (needsShortAnswerRemap) {
		group = "B";
	} else {
		group = "A";
	}

	return { questions, group, needsTypeInjection, needsShortAnswerRemap, needsBooleanCoercion };
}

function normalizeExerciseSet(data, fileName) {
	const { questions, group, needsBooleanCoercion } = classifyAndNormalize(data);
	const out = { ...data };
	out.id = deriveId(fileName);
	if (out.level === undefined) out.level = DEFAULTS.level;
	if (out.estimatedTime === undefined) out.estimatedTime = DEFAULTS.estimatedTime;
	if (out.category === undefined) out.category = DEFAULTS.category;
	out.questions = questions;
	return { out, group, needsBooleanCoercion };
}

function main() {
	if (!fs.existsSync(OUT_DIR)) {
		fs.mkdirSync(OUT_DIR, { recursive: true });
	}

	const files = walk(SRC_DIR).sort();
	console.log(`Found ${files.length} candidate files under ${SRC_DIR}\n`);

	const usedNames = new Map(); // baseName -> count
	let passCount = 0;
	let failCount = 0;
	const groupLog = [];
	const skipped = [];

	files.forEach((srcPath) => {
		const relPath = path.relative(SRC_DIR, srcPath);
		const fileName = path.basename(srcPath);

		const raw = fs.readFileSync(srcPath, "utf8");
		let data;
		try {
			data = JSON.parse(raw);
		} catch (err) {
			console.error(`FAIL  ${relPath}: could not parse JSON (${err.message})`);
			failCount++;
			skipped.push({ relPath, reason: `invalid JSON: ${err.message}` });
			return;
		}

		if (!Array.isArray(data.questions) || data.questions.length === 0) {
			console.error(`SKIP  ${relPath}: no "questions" array — not an exercise set, skipping`);
			skipped.push({ relPath, reason: 'no "questions" array' });
			return;
		}

		// Resolve output filename, handling cross-folder collisions.
		let outName = fileName;
		if (usedNames.has(fileName)) {
			const n = usedNames.get(fileName) + 1;
			usedNames.set(fileName, n);
			const ext = path.extname(fileName);
			const base = fileName.slice(0, -ext.length);
			outName = `${base}_${n}${ext}`;
			console.warn(`COLLISION  ${relPath} -> renamed to ${outName} (another source file already used "${fileName}")`);
		} else {
			usedNames.set(fileName, 1);
		}

		const { out: migrated, group, needsBooleanCoercion } = normalizeExerciseSet(data, outName);
		const { valid, errors } = validateExerciseSet(migrated);

		groupLog.push({ relPath, outName, group, valid, needsBooleanCoercion });

		if (valid) {
			fs.writeFileSync(path.join(OUT_DIR, outName), JSON.stringify(migrated, null, "\t") + "\n", "utf8");
			const coercionNote = needsBooleanCoercion ? " (+ true_false string->boolean coercion)" : "";
			console.log(`PASS  [${group}]  ${relPath}  ->  ${outName}  (questions=${migrated.questions.length})${coercionNote}`);
			passCount++;
		} else {
			console.error(`FAIL  [${group}]  ${relPath}`);
			errors.forEach((e) => console.error(`        - ${e}`));
			failCount++;
			skipped.push({ relPath, reason: errors.join("; ") });
		}
	});

	console.log(`\n=== Group summary ===`);
	["A", "B", "C", "D"].forEach((g) => {
		const inGroup = groupLog.filter((r) => r.group === g);
		console.log(`Group ${g}: ${inGroup.length} file(s)`);
	});

	console.log(`\nDone. ${passCount} passed, ${failCount} failed/skipped.`);
	if (skipped.length > 0) {
		console.log(`\nFiles NOT promoted:`);
		skipped.forEach((s) => console.log(`  - ${s.relPath}: ${s.reason}`));
	}
	if (failCount > 0) {
		process.exitCode = 1;
	}
}

main();
