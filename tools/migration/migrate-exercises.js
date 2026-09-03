#!/usr/bin/env node
/**
 * migrate-exercises.js
 *
 * One-off migration script for the 7 live files in `exercises/`.
 * Fills in envelope defaults (level/estimatedTime/category), derives an
 * `id` from the filename, and normalizes any legacy `short_answer` shape
 * (answer/hints -> correctAnswer/alternatives/hint) should one exist.
 *
 * Writes output to a staging directory `exercises-v2/` (mirrors the flat
 * structure of `exercises/`) WITHOUT touching the originals. Run the
 * "promote" step manually (or via the accompanying instructions) once the
 * validation report below looks correct.
 *
 * Usage: node tools/migration/migrate-exercises.js
 */

const fs = require("fs");
const path = require("path");
const { validateExerciseSet } = require("../../js/data-schema.js");

const SRC_DIR = path.join(__dirname, "..", "..", "exercises");
const OUT_DIR = path.join(__dirname, "..", "..", "exercises-v2");

const DEFAULTS = {
	level: "A2-B2",
	estimatedTime: "15-20 minutos",
	category: "mixed",
};

function deriveId(fileName) {
	return fileName.replace(/\.json$/i, "");
}

/**
 * Normalizes a single question object in place-ish (returns a new object).
 * Handles the legacy short_answer shape and missing-type multiple_choice
 * detection, recursing into nested reading_comprehension questions.
 */
function normalizeQuestion(q) {
	const question = { ...q };

	// Group C: no `type` but shaped like multiple_choice.
	if (!question.type && question.answerOptions) {
		question.type = "multiple_choice";
	}

	// Legacy true_false where `answer` is the string "true"/"false" instead of a
	// real boolean. The renderer already coerces via String(answer) so this is a
	// lossless normalization, but the schema validator requires a real boolean.
	if (question.type === "true_false" && typeof question.answer === "string") {
		const normalized = question.answer.trim().toLowerCase();
		if (normalized === "true" || normalized === "false") {
			question.answer = normalized === "true";
		}
	}

	// Mislabeled fill_in_the_blanks: some reading_comprehension nested questions
	// use the `correctAnswer`/`alternatives` shape (no `questionParts`) instead
	// of the real fill_in_the_blanks shape. The nested reading-comprehension
	// renderer (js/quiz-functions.js renderIndividualReadingQuestion) does not
	// even support fill_in_the_blanks as a nested type, so as written these
	// questions are silently skipped today. Since the data already matches the
	// short_answer shape exactly, retype them to short_answer, which IS
	// supported nested and renders correctly — a value-preserving type fix that
	// also happens to un-break previously dead content.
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
			question.hints = legacyHints; // preserve full array, not rendered today but not lost either
		}
	}

	// reading_comprehension: recurse into nested questions (they use questionText, not question).
	if (question.type === "reading_comprehension" && Array.isArray(question.questions)) {
		question.questions = question.questions.map(normalizeQuestion);
	}

	return question;
}

function normalizeExerciseSet(data, fileName) {
	const out = { ...data };
	out.id = deriveId(fileName);
	if (out.level === undefined) out.level = DEFAULTS.level;
	if (out.estimatedTime === undefined) out.estimatedTime = DEFAULTS.estimatedTime;
	if (out.category === undefined) out.category = DEFAULTS.category;
	out.questions = (data.questions || []).map(normalizeQuestion);
	return out;
}

function main() {
	if (!fs.existsSync(OUT_DIR)) {
		fs.mkdirSync(OUT_DIR, { recursive: true });
	}

	const files = fs
		.readdirSync(SRC_DIR)
		.filter((f) => f.toLowerCase().endsWith(".json") && f.toLowerCase() !== "index.json");

	let passCount = 0;
	let failCount = 0;

	console.log(`Migrating ${files.length} live exercise files from ${SRC_DIR} -> ${OUT_DIR}\n`);

	files.forEach((fileName) => {
		const srcPath = path.join(SRC_DIR, fileName);
		const raw = fs.readFileSync(srcPath, "utf8");
		let data;
		try {
			data = JSON.parse(raw);
		} catch (err) {
			console.error(`FAIL  ${fileName}: could not parse JSON (${err.message})`);
			failCount++;
			return;
		}

		const migrated = normalizeExerciseSet(data, fileName);
		const { valid, errors } = validateExerciseSet(migrated);

		if (valid) {
			fs.writeFileSync(path.join(OUT_DIR, fileName), JSON.stringify(migrated, null, "\t") + "\n", "utf8");
			console.log(`PASS  ${fileName}  (id=${migrated.id}, questions=${migrated.questions.length})`);
			passCount++;
		} else {
			console.error(`FAIL  ${fileName}`);
			errors.forEach((e) => console.error(`        - ${e}`));
			failCount++;
		}
	});

	console.log(`\nDone. ${passCount} passed, ${failCount} failed.`);
	if (failCount > 0) {
		process.exitCode = 1;
	}
}

main();
