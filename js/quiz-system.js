// Global state
let exerciseData = null;
let currentQuestionIndex = 0;
let score = 0;
let selectedMatchingItems = [];
let matchedPairs = 0;
let totalPairs = 0;
let elements = {};

// System initialization

function initializeSystem() {
	// Inicializar referencias DOM cuando el sistema se inicializa
	elements = {
		container: document.getElementById("quiz"),
		nextButton: document.getElementById("next-button"),
		homeButton: document.getElementById("home-button"),
		scoreDisplay: document.getElementById("score-display"),
		progressContainer: document.getElementById("progress-container"),
		exerciseCardsContainer: document.getElementById("exercise-cards-container"),
		selectorDiv: document.querySelector(".quiz-selector"),
		feedbackContainer: document.getElementById("feedback-container"),
	};

	setupEventListeners();
	loadAvailableExercises();
	initializeFromURL();
}

// Auto-load available exercises
async function loadAvailableExercises() {
	try {
		// Cargar el índice de ejercicios disponibles
		let knownExercises = ["first_steps.json"]; // Fallback
		try {
			const indexData = await DataService.getExerciseIndex();
			knownExercises = indexData.exercises || knownExercises;
		} catch (error) {
			console.warn("Could not load exercises index, using fallback list");
		}

		const exerciseOptions = [];

		// Intentar cargar cada archivo para obtener su título
		for (const fileName of knownExercises) {
			try {
				const data = await DataService.getExerciseSet(fileName);
				const cleanName = fileToExerciseName(fileName);
				exerciseOptions.push({
					value: cleanName,
					title: data.title || formatFileName(cleanName),
					description: data.description || "",
				});
			} catch (error) {
				console.warn(`Could not load ${fileName}:`, error);
			}
		}

		// Ordenar alfabéticamente por título
		exerciseOptions.sort((a, b) => a.title.localeCompare(b.title));

		// Crear las tarjetas de ejercicios
		createExerciseCards(exerciseOptions);
	} catch (error) {
		console.error("Error loading available exercises:", error);
		// Fallback con opciones básicas
		createExerciseCards([{ value: "first_steps", title: "Primeros Pasos", description: "" }]);
	}
}

// Create interactive exercise cards
function createExerciseCards(exercises) {
	if (!elements.exerciseCardsContainer) return;

	// Limpiar contenedor usando la función auxiliar
	clearContainer(elements.exerciseCardsContainer);

	if (exercises.length === 0) {
		// Estado vacío usando createElement
		const emptyState = createElement("div", {
			className: "empty-exercises",
		});

		const emptyTitle = createElement("h3", {
			textContent: "No hay ejercicios disponibles",
		});

		const emptyMessage = createElement("p", {
			textContent: "Parece que no se pudieron cargar los ejercicios. Intenta recargar la página.",
		});

		emptyState.appendChild(emptyTitle);
		emptyState.appendChild(emptyMessage);
		elements.exerciseCardsContainer.appendChild(emptyState);
		return;
	}

	// Crear tarjeta para cada ejercicio
	exercises.forEach((exercise, index) => {
		const card = createExerciseCard(exercise, index);
		elements.exerciseCardsContainer.appendChild(card);
	});
}

// Emoji insignia por nivel, para el badge visual de cada tarjeta
const LEVEL_ICONS = {
	"level-a1": "🌱",
	"level-a2": "🌊",
	"level-b1": "🐬",
	"level-b2": "🦈",
	"level-mixed": "🪼",
};

// Create individual exercise card
function createExerciseCard(exercise, index = 0) {
	const card = createElement("div", {
		className: "exercise-card",
		attributes: {
			"data-exercise": exercise.value,
			role: "button",
			"aria-label": `Cargar ejercicio: ${exercise.title}`,
			tabindex: "0",
		},
		events: {
			click: () => selectExercise(exercise.value, card),
			keydown: (e) => {
				if (e.key === "Enter" || e.key === " ") {
					e.preventDefault();
					selectExercise(exercise.value, card);
				}
			},
		},
	});
	card.style.animationDelay = `${Math.min(index, 10) * 0.04}s`;

	// Determinar el nivel del ejercicio basado en el nombre del archivo
	const level = determineExerciseLevel(exercise.value);
	card.classList.add(level.className);

	const cardIcon = createElement("div", {
		className: `exercise-card-icon ${level.className}`,
		textContent: LEVEL_ICONS[level.className] || "🎯",
	});

	// Crear contenido de la tarjeta
	const cardContent = createElement("div", {
		className: "exercise-card-content",
	});

	const cardTitle = createElement("h3", {
		className: "exercise-card-title",
		textContent: exercise.title,
	});

	cardContent.appendChild(cardTitle);

	// Crear meta información de la tarjeta
	const cardMeta = createElement("div", {
		className: "exercise-card-meta",
	});

	const cardLevel = createElement("span", {
		className: `exercise-card-level ${level.className}`,
		textContent: level.label,
	});

	cardMeta.appendChild(cardLevel);

	// Ensamblar la tarjeta
	card.appendChild(cardIcon);
	card.appendChild(cardContent);
	card.appendChild(cardMeta);

	return card;
}

// Determine exercise level from filename/title
function determineExerciseLevel(exerciseValue) {
	const value = exerciseValue.toLowerCase();

	if (value.includes("a1") || value.includes("first_steps")) {
		return { label: "A1", className: "level-a1" };
	} else if (value.includes("a2")) {
		return { label: "A2", className: "level-a2" };
	} else if (value.includes("b1")) {
		return { label: "B1", className: "level-b1" };
	} else if (value.includes("b2")) {
		return { label: "B2", className: "level-b2" };
	} else {
		// Default para ejercicios sin nivel específico
		return { label: "Mixed", className: "level-mixed" };
	}
}

// Select and load exercise
function selectExercise(exerciseValue, cardElement) {
	// Remover selección previa
	const previouslySelected = elements.exerciseCardsContainer.querySelector(".exercise-card.selected");
	if (previouslySelected) {
		previouslySelected.classList.remove("selected");
	}

	// Marcar como seleccionado
	cardElement.classList.add("selected");

	// Cargar ejercicio inmediatamente
	updateURL(exerciseValue);
	const exerciseFileName = exerciseNameToFile(exerciseValue);
	loadExercise(exerciseFileName);
}

// Format filename for display (fallback)
function formatFileName(fileName) {
	return fileName
		.split("-")
		.map((word) => word.charAt(0).toUpperCase() + word.slice(1))
		.join(" ");
}

function setupEventListeners() {
	// Botón siguiente
	if (elements.nextButton) {
		elements.nextButton.addEventListener("click", () => {
			nextQuestion();
		});
	}

	// Botón home
	if (elements.homeButton) {
		elements.homeButton.addEventListener("click", () => {
			goHome();
		});
	}

	// Navegación del navegador
	window.addEventListener("popstate", () => {
		handleBrowserNavigation();
	});
}

// ---
// CARGA Y GESTIÓN DE EJERCICIOS
// ---

async function loadExercise(exerciseFile) {
	try {
		exerciseData = await DataService.getExerciseSet(exerciseFile);
		exerciseData.questions = shuffleArray(exerciseData.questions);

		// Calcular el total real de preguntas (incluyendo sub-preguntas)
		exerciseData.totalRealQuestions = calculateTotalQuestions(exerciseData.questions);

		resetExerciseState();
		showExerciseInterface();
		showQuestion(0);
	} catch (error) {
		console.error("Error loading exercise:", error);
		showError("Error al cargar el ejercicio. Por favor, intenta de nuevo.");
	}
}

function calculateTotalQuestions(questionsOrExerciseData) {
	const questions = Array.isArray(questionsOrExerciseData) ? questionsOrExerciseData : questionsOrExerciseData?.questions;
	if (!questions) return 0;

	let total = 0;
	questions.forEach((question) => {
		if (question.type === "reading_comprehension" && question.questions && Array.isArray(question.questions)) {
			// Comprensión lectora con múltiples sub-preguntas
			total += question.questions.length;
		} else {
			// Pregunta normal
			total += 1;
		}
	});
	return total;
}

function showQuestion(questionIndex) {
	if (!exerciseData?.questions) return;

	const questionData = exerciseData.questions[questionIndex];
	resetQuestionState();

	// Calcular progreso considerando sub-preguntas de comprensión lectora
	const totalQuestions = calculateTotalQuestions(exerciseData);
	const currentQuestionNumber = calculateCurrentQuestionNumber(exerciseData, questionIndex);

	// Actualizar progreso
	updateProgressBar(currentQuestionNumber, totalQuestions);

	// Renderizar según el tipo de ejercicio
	const exerciseType = questionData.type || "multiple_choice";

	// Determinar si el ejercicio requiere verificación manual
	const requiresManualCheck = ["fill_in_the_blanks", "multi_fill_in_the_blanks", "short_answer", "ordering"].includes(exerciseType);

	// Si requiere verificación manual, deshabilitar el botón siguiente
	if (requiresManualCheck) {
		disableNextButton();
	}

	// Renderizar usando el sistema unificado
	renderExerciseByType(exerciseType, questionData);
}
// Usar el sistema unificado de renderizado de ejercicios
function renderExerciseByType(exerciseType, questionData) {
	const context = {
		container: elements.container,
		feedbackContainer: elements.feedbackContainer,
		elements: elements,
		currentQuestionIndex: currentQuestionIndex,
		questionData: questionData,
		// Agregar función para actualizar score
		updateScore: (increment = 1) => {
			score += increment;
		},
	};

	renderUnifiedExercise(exerciseType, questionData, context, (result) => {
		// El manejo del puntaje ya se hace en renderUnifiedExercise
		// Solo necesitamos manejar lógica específica adicional si es necesario
		if (result.exerciseType === "reading_comprehension" && result.originalResult.isComplete) {
			// No ajustar currentQuestionIndex aquí, se manejará en nextQuestion()
		}
	});
}

// ---
// UTILIDADES DE EJERCICIOS
// ---

function showCorrectAnswer(input, correctAnswer) {
	const correctSpan = createElement("span", {
		className: "correct-answer",
		textContent: correctAnswer,
	});
	input.parentNode.insertBefore(correctSpan, input.nextSibling);
}

function createFillInFeedbackMessage(answers, questionData) {
	const incorrectAnswers = answers.filter(({ userAnswer, correctAnswer }) => userAnswer.toLowerCase() !== correctAnswer.toLowerCase());

	if (incorrectAnswers.length === 0) {
		return questionData.hint || "";
	}

	const correctAnswersList = incorrectAnswers.map(({ correctAnswer }) => `"${correctAnswer}"`).join(", ");

	let message = incorrectAnswers.length === 1 ? `La respuesta correcta es: ${correctAnswersList}` : `Las respuestas correctas son: ${correctAnswersList}`;

	if (questionData.hint) {
		message += `\nPista: ${questionData.hint}`;
	}

	return message;
}

function createMultiFillInFeedbackMessage(answers, correctCount, questionData) {
	const totalAnswers = answers.length;
	const incorrectAnswers = answers.filter(({ input }) => input.classList.contains("incorrect"));

	if (correctCount === totalAnswers) {
		// Todas las respuestas correctas
		const message = `¡Excelente! Has completado todas las respuestas correctamente (${correctCount}/${totalAnswers}).`;
		return questionData.explanation ? `${message}\n\n${questionData.explanation}` : message;
	} else if (correctCount > 0) {
		// Algunas respuestas correctas
		const incorrectList = incorrectAnswers.map(({ correctAnswer }, index) => `"${correctAnswer}"`).join(", ");

		let message = `Has acertado ${correctCount} de ${totalAnswers} respuestas. `;

		if (incorrectAnswers.length === 1) {
			message += `La respuesta correcta es: ${incorrectList}`;
		} else {
			message += `Las respuestas correctas son: ${incorrectList}`;
		}

		if (questionData.hint) {
			message += `\nPista: ${questionData.hint}`;
		}

		return message;
	} else {
		// Ninguna respuesta correcta
		const correctAnswersList = answers.map(({ correctAnswer }) => `"${correctAnswer}"`).join(", ");

		let message = `Ninguna respuesta es correcta. Las respuestas correctas son: ${correctAnswersList}`;

		if (questionData.hint) {
			message += `\nPista: ${questionData.hint}`;
		}

		return message;
	}
}

// ---
// UTILIDADES DE CONTEO
// ---

function updateReadingProgress(subQuestionIndex, totalSubQuestions, mainQuestionIndex) {
	const totalQuestions = calculateTotalQuestions(exerciseData);
	const questionsBeforeCurrent = calculateCurrentQuestionNumber(exerciseData, mainQuestionIndex) - 1;
	const currentQuestionNumber = questionsBeforeCurrent + subQuestionIndex + 1;

	updateProgressBar(currentQuestionNumber, totalQuestions);
}

function calculateCurrentQuestionNumber(exerciseData, currentIndex) {
	if (!exerciseData?.questions) return 0;

	let currentNumber = 0;

	// Contar preguntas hasta el índice actual
	for (let i = 0; i < currentIndex && i < exerciseData.questions.length; i++) {
		const question = exerciseData.questions[i];
		if (question.type === "reading_comprehension" && question.questions && Array.isArray(question.questions)) {
			currentNumber += question.questions.length;
		} else {
			currentNumber += 1;
		}
	}

	// Agregar 1 para la pregunta actual (siempre mostramos "pregunta X de Y")
	return currentNumber + 1;
}

// ---
// NAVEGACIÓN Y FLUJO
// ---

function nextQuestion() {
	currentQuestionIndex++;
	if (currentQuestionIndex < exerciseData.questions.length) {
		showQuestion(currentQuestionIndex);
	} else {
		showResults();
	}
}

function showResults() {
	// Usar el manager de elementos para mostrar la interfaz de resultados
	ExerciseElementsManager.showResultsInterface(elements);

	// Usar el total real de preguntas (incluyendo sub-preguntas)
	const totalQuestions = exerciseData.totalRealQuestions || exerciseData.questions.length;
	const percentage = Math.round((score / totalQuestions) * 100);

	// Determinar nivel de rendimiento
	const { performanceLevel, performanceMessage } = getPerformanceData(percentage);

	// Datos para el componente de resultados
	const resultsData = {
		score,
		totalQuestions,
		percentage,
		performanceLevel,
		performanceMessage,
		onRetry: () => retryExercise(),
		onHome: () => goHome(),
		onShare: () => shareResults(percentage, score, totalQuestions),
	};

	renderResults(elements.scoreDisplay, resultsData);
}

function getPerformanceData(percentage) {
	let performanceLevel, performanceMessage;

	if (percentage >= 90) {
		performanceLevel = "¡Excelente!";
		performanceMessage = "¡Increíble trabajo! Dominas muy bien este tema.";
	} else if (percentage >= 70) {
		performanceLevel = "¡Buen trabajo!";
		performanceMessage = "¡Muy bien! Tienes un buen conocimiento del tema.";
	} else if (percentage >= 50) {
		performanceLevel = "Puede mejorar";
		performanceMessage = "Sigue practicando. ¡Estás en el camino correcto!";
	} else {
		performanceLevel = "Necesita práctica";
		performanceMessage = "No te desanimes. Con más práctica mejorarás.";
	}

	return {
		performanceLevel,
		performanceMessage,
	};
}

function retryExercise() {
	currentQuestionIndex = 0;
	score = 0;
	resetQuestionState();

	// Mezclar preguntas de nuevo
	exerciseData.questions = shuffleArray(exerciseData.questions);

	// Ocultar resultados y mostrar primera pregunta usando funciones auxiliares
	hideContainer(elements.scoreDisplay);
	showContainer(elements.container);
	showQuestion(0);
}

function goHome() {
	resetSystem();
	showHomeInterface();
	updateURL(null);

	// Asegurar que la vista de gramática esté oculta
	const grammarStudy = document.getElementById("grammar-study");
	if (grammarStudy) {
		grammarStudy.hidden = true;
	}

	// Restaurar la vista de ejercicios por defecto
	if (window.grammarSystem) {
		window.grammarSystem.switchToExercises();
	}
}

function shareResults(percentage, score, total) {
	const shareText = `¡Acabo de completar el ejercicio "${exerciseData.title}" con un ${percentage}% de aciertos! (${score}/${total})`;

	if (navigator.share) {
		navigator
			.share({
				title: "Mi resultado en Ejercicios de Inglés",
				text: shareText,
				url: window.location.href,
			})
			.catch((err) => console.error("Error sharing:", err));
	} else if (navigator.clipboard) {
		navigator.clipboard
			.writeText(shareText + " - " + window.location.href)
			.then(() => {
				showTemporaryMessage("¡Resultado copiado al portapapeles!");
			})
			.catch((err) => console.error("Error copying to clipboard:", err));
	} else {
		alert(shareText + "\n\n" + window.location.href);
	}
}

// ---
// GESTIÓN DE ESTADO
// ---

function resetSystem() {
	exerciseData = null;
	currentQuestionIndex = 0;
	score = 0;
	resetQuestionState();
}

function resetQuestionState() {
	selectedMatchingItems = [];
	matchedPairs = 0;
	totalPairs = 0;
	// Ocultar el botón siguiente al cambiar de pregunta
	hideNextButton();

	// Limpiar el área de feedback al pasar a la siguiente pregunta
	if (typeof clearFeedbackArea === "function") {
		clearFeedbackArea();
	} else {
		// Fallback si la función no está disponible
		const feedbackArea = document.getElementById("feedback-area");
		if (feedbackArea) {
			feedbackArea.hidden = true;
			while (feedbackArea.firstChild) {
				feedbackArea.removeChild(feedbackArea.firstChild);
			}
		}
	}
}

function resetExerciseState() {
	ExerciseElementsManager.resetExerciseState(elements);
}

// ---
// INTERFAZ
// ---

function showExerciseInterface() {
	ExerciseElementsManager.showExerciseInterface(elements);
}

function showHomeInterface() {
	ExerciseElementsManager.showHomeInterface(elements);
}

// ---
// UTILIDADES DE UI - Refactorizadas
// ---

function showNextButton() {
	showButton(elements.nextButton);
	enableButton(elements.nextButton);
}

function hideNextButton() {
	hideButton(elements.nextButton);
}

function disableNextButton() {
	disableButton(elements.nextButton);
}

function hideCheckButton() {
	const checkButton = elements.container.querySelector(".check-button");
	hideButton(checkButton);
}

function showError(message) {
	clearContainer(elements.container);

	const errorElement = createElement("div", {
		className: "error-message",
		attributes: {
			role: "alert",
			"aria-live": "assertive",
		},
	});

	const errorText = createElement("p", {
		textContent: message,
	});

	errorElement.appendChild(errorText);
	elements.container.appendChild(errorElement);
	showContainer(elements.container);
}

function showTemporaryMessage(message) {
	// TODO: Implementar sistema de toast notifications
	// Por ahora, simplemente mostrar un alert temporal
}

// ---
// GESTIÓN DE URL
// ---

function initializeFromURL() {
	const exerciseFromURL = getExerciseFromURL();
	if (exerciseFromURL && elements.selector) {
		const exerciseFileName = exerciseNameToFile(exerciseFromURL);
		elements.selector.value = exerciseFileName;
		loadExercise(exerciseFileName);
	}
}

function handleBrowserNavigation() {
	const exerciseFromURL = getExerciseFromURL();

	if (exerciseFromURL && elements.selector) {
		const exerciseFileName = exerciseNameToFile(exerciseFromURL);
		elements.selector.value = exerciseFileName;
		loadExercise(exerciseFileName);
	} else {
		goHome();
	}
}

function getExerciseFromURL() {
	const urlParams = new URLSearchParams(window.location.search);
	return urlParams.get("exercise") || urlParams.get("quiz");
}

function exerciseNameToFile(exerciseName) {
	return exerciseName.includes(".json") ? exerciseName : `${exerciseName}.json`;
}

function fileToExerciseName(fileName) {
	return fileName.replace(".json", "");
}

function updateURL(exerciseFile) {
	const url = new URL(window.location);
	if (exerciseFile) {
		const cleanName = fileToExerciseName(exerciseFile);
		url.searchParams.set("exercise", cleanName);
	} else {
		url.searchParams.delete("exercise");
		url.searchParams.delete("quiz");
	}
	window.history.pushState({}, "", url);
}
