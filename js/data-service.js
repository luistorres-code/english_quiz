/**
 * Acceso centralizado a los datos de EngliFish (gramática y ejercicios).
 * Reemplaza los fetch() crudos dispersos en quiz-system.js / grammar-system.js
 * con un único punto que cachea y valida contra js/data-schema.js.
 */
const DataService = (function () {
	const isDebug = typeof location !== "undefined" && (location.hostname === "localhost" || location.hostname === "127.0.0.1" || /[?&]debug=1/.test(location.search));

	const cache = {
		grammarIndex: null,
		grammarTopics: new Map(),
		exerciseIndex: null,
		exerciseSets: new Map(),
	};

	async function _fetchJson(url) {
		let response;
		try {
			response = await fetch(url);
		} catch (error) {
			throw new Error(`No se pudo obtener "${url}": ${error.message}`);
		}
		if (!response.ok) {
			throw new Error(`HTTP ${response.status} al obtener "${url}"`);
		}
		return response.json();
	}

	function _reportValidationErrors(url, errors) {
		console.error(`[DataService] "${url}" no cumple el esquema esperado:`, errors);
		if (isDebug) {
			console.warn(`[DataService] Modo debug: revisa la consola para el detalle de "${url}".`);
		}
	}

	async function getGrammarIndex() {
		if (cache.grammarIndex) return cache.grammarIndex;
		const data = await _fetchJson("grammar/index.json");
		cache.grammarIndex = data;
		return data;
	}

	async function getGrammarTopic(id) {
		if (cache.grammarTopics.has(id)) return cache.grammarTopics.get(id);
		const data = await _fetchJson(`grammar/${id}.json`);
		if (window.EngliFishSchema) {
			const { valid, errors } = window.EngliFishSchema.validateGrammarTopic(data);
			if (!valid) _reportValidationErrors(`grammar/${id}.json`, errors);
		}
		cache.grammarTopics.set(id, data);
		return data;
	}

	async function getExerciseIndex() {
		if (cache.exerciseIndex) return cache.exerciseIndex;
		const data = await _fetchJson("./exercises/index.json");
		cache.exerciseIndex = data;
		return data;
	}

	async function getExerciseSet(fileName) {
		if (cache.exerciseSets.has(fileName)) return cache.exerciseSets.get(fileName);
		const data = await _fetchJson(`./exercises/${fileName}`);
		if (window.EngliFishSchema) {
			const { valid, errors } = window.EngliFishSchema.validateExerciseSet(data);
			if (!valid) _reportValidationErrors(`exercises/${fileName}`, errors);
		}
		cache.exerciseSets.set(fileName, data);
		return data;
	}

	return { getGrammarIndex, getGrammarTopic, getExerciseIndex, getExerciseSet };
})();
