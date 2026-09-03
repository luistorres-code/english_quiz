/**
 * Validadores del esquema unificado de datos de EngliFish.
 * Sin dependencias — compatible con <script> plano en el navegador y con require() en Node (scripts de migración).
 */
(function (root) {
	const BLOCK_TYPES = ["note", "list", "table", "comparison", "subsection"];
	const QUESTION_TYPES = [
		"multiple_choice",
		"fill_in_the_blanks",
		"multi_fill_in_the_blanks",
		"true_false",
		"matching",
		"ordering",
		"short_answer",
		"reading_comprehension",
	];

	function isNonEmptyString(value) {
		return typeof value === "string" && value.trim().length > 0;
	}

	function validateBlock(block, path) {
		const errors = [];
		if (!block || typeof block !== "object") {
			return [`${path}: el bloque debe ser un objeto`];
		}
		if (!BLOCK_TYPES.includes(block.type)) {
			errors.push(`${path}: tipo de bloque inválido "${block.type}" (esperado uno de ${BLOCK_TYPES.join(", ")})`);
			return errors;
		}
		switch (block.type) {
			case "note":
				if (!isNonEmptyString(block.content) && !isNonEmptyString(block.title)) {
					errors.push(`${path}: un bloque "note" requiere "content" o "title"`);
				}
				break;
			case "list":
				if (!Array.isArray(block.items) || block.items.length === 0) {
					errors.push(`${path}: un bloque "list" requiere "items" (array no vacío)`);
				}
				break;
			case "table":
				if (!Array.isArray(block.columns) || block.columns.length === 0) {
					errors.push(`${path}: un bloque "table" requiere "columns" (array no vacío)`);
				}
				if (!Array.isArray(block.rows)) {
					errors.push(`${path}: un bloque "table" requiere "rows" (array)`);
				}
				break;
			case "comparison":
				if (!Array.isArray(block.items) || block.items.length === 0) {
					errors.push(`${path}: un bloque "comparison" requiere "items" (array no vacío)`);
				}
				break;
			case "subsection":
				if (!isNonEmptyString(block.title)) {
					errors.push(`${path}: un bloque "subsection" requiere "title"`);
				}
				if (!Array.isArray(block.blocks)) {
					errors.push(`${path}: un bloque "subsection" requiere "blocks" (array)`);
				} else {
					block.blocks.forEach((child, i) => {
						errors.push(...validateBlock(child, `${path}.blocks[${i}]`));
					});
				}
				break;
		}
		return errors;
	}

	function validateGrammarTopic(data) {
		const errors = [];
		if (!data || typeof data !== "object") {
			return { valid: false, errors: ["el tema de gramática debe ser un objeto"] };
		}
		["id", "title", "subtitle", "level"].forEach((field) => {
			if (!isNonEmptyString(data[field])) {
				errors.push(`falta el campo requerido "${field}"`);
			}
		});
		if (!Array.isArray(data.sections) || data.sections.length === 0) {
			errors.push('falta "sections" (array no vacío)');
		} else {
			data.sections.forEach((section, i) => {
				const path = `sections[${i}]`;
				if (!isNonEmptyString(section.title)) {
					errors.push(`${path}: falta "title"`);
				}
				if (section.blocks !== undefined) {
					if (!Array.isArray(section.blocks)) {
						errors.push(`${path}: "blocks" debe ser un array`);
					} else {
						section.blocks.forEach((block, j) => {
							errors.push(...validateBlock(block, `${path}.blocks[${j}]`));
						});
					}
				}
			});
		}
		return { valid: errors.length === 0, errors };
	}

	function validateQuestion(question, path) {
		const errors = [];
		if (!question || typeof question !== "object") {
			return [`${path}: la pregunta debe ser un objeto`];
		}
		if (!QUESTION_TYPES.includes(question.type)) {
			errors.push(`${path}: tipo de pregunta inválido "${question.type}"`);
			return errors;
		}
		const hasQuestionText = isNonEmptyString(question.question) || isNonEmptyString(question.questionText);
		if (!hasQuestionText) {
			errors.push(`${path}: falta "question"/"questionText"`);
		}
		switch (question.type) {
			case "multiple_choice":
				if (!Array.isArray(question.answerOptions) || question.answerOptions.length === 0) {
					errors.push(`${path}: "multiple_choice" requiere "answerOptions" no vacío`);
				} else if (!question.answerOptions.some((o) => o.isCorrect === true)) {
					errors.push(`${path}: "answerOptions" debe tener al menos una opción con isCorrect:true`);
				}
				break;
			case "fill_in_the_blanks":
			case "multi_fill_in_the_blanks":
				if (!Array.isArray(question.questionParts) || question.questionParts.length === 0) {
					errors.push(`${path}: requiere "questionParts" no vacío`);
				}
				break;
			case "true_false":
				if (typeof question.answer !== "boolean") {
					errors.push(`${path}: "true_false" requiere "answer" booleano`);
				}
				break;
			case "matching":
				if (!Array.isArray(question.pairs) || question.pairs.length === 0) {
					errors.push(`${path}: "matching" requiere "pairs" no vacío`);
				}
				break;
			case "ordering":
				if (!Array.isArray(question.items) || !Array.isArray(question.correctOrder)) {
					errors.push(`${path}: "ordering" requiere "items" y "correctOrder"`);
				}
				break;
			case "short_answer":
				if (!isNonEmptyString(question.correctAnswer)) {
					if (question.answer !== undefined) {
						errors.push(
							`${path}: forma legacy detectada — usa "answer" en vez de "correctAnswer". Migra con answer[0]→correctAnswer, resto→alternatives.`
						);
					} else {
						errors.push(`${path}: "short_answer" requiere "correctAnswer"`);
					}
				}
				break;
			case "reading_comprehension":
				if (!Array.isArray(question.readingText) && !isNonEmptyString(question.readingText)) {
					errors.push(`${path}: "reading_comprehension" requiere "readingText"`);
				}
				if (!Array.isArray(question.questions) || question.questions.length === 0) {
					errors.push(`${path}: "reading_comprehension" requiere "questions" no vacío`);
				} else {
					question.questions.forEach((nested, i) => {
						errors.push(...validateQuestion(nested, `${path}.questions[${i}]`));
					});
				}
				break;
		}
		return errors;
	}

	function validateExerciseSet(data) {
		const errors = [];
		if (!data || typeof data !== "object") {
			return { valid: false, errors: ["el set de ejercicios debe ser un objeto"] };
		}
		if (!isNonEmptyString(data.title)) {
			errors.push('falta el campo requerido "title"');
		}
		if (!Array.isArray(data.questions) || data.questions.length === 0) {
			errors.push('falta "questions" (array no vacío)');
		} else {
			data.questions.forEach((question, i) => {
				errors.push(...validateQuestion(question, `questions[${i}]`));
			});
		}
		return { valid: errors.length === 0, errors };
	}

	const api = { BLOCK_TYPES, QUESTION_TYPES, validateGrammarTopic, validateExerciseSet };

	if (typeof module !== "undefined" && module.exports) {
		module.exports = api;
	}
	if (root) {
		root.EngliFishSchema = api;
	}
})(typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : null);
