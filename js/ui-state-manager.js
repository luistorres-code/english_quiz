/**
 * UI State Manager - Manejo unificado del estado de la interfaz
 * Refactorización para centralizar operaciones repetitivas de UI
 */

/**
 * Configuraciones para diferentes estados de elementos UI
 */
const UI_STATE_CONFIG = {
	button: {
		show: { hidden: false },
		hide: { hidden: true },
		enable: { disabled: false, className: { remove: "disabled" } },
		disable: { disabled: true, className: { add: "disabled" } },
	},
	container: {
		show: { hidden: false },
		hide: { hidden: true },
	},
	progressBar: {
		show: { hidden: false },
		hide: { hidden: true },
	},
};

/**
 * Gestiona el estado de elementos UI de forma unificada
 * @param {HTMLElement|NodeList|Array} elements - Elemento(s) a modificar
 * @param {string} elementType - Tipo de elemento ('button', 'container', 'progressBar')
 * @param {string} action - Acción a realizar ('show', 'hide', 'enable', 'disable')
 * @param {Object} customOptions - Opciones personalizadas adicionales
 */
function manageUIState(elements, elementType, action, customOptions = {}) {
	// Normalizar elements a array
	const elementArray = Array.isArray(elements) ? elements : elements instanceof NodeList ? Array.from(elements) : [elements].filter(Boolean);

	if (elementArray.length === 0) return;

	const config = UI_STATE_CONFIG[elementType];
	if (!config || !config[action]) {
		console.warn(`Configuración no encontrada para ${elementType}.${action}`);
		return;
	}

	const stateConfig = { ...config[action], ...customOptions };

	elementArray.forEach((element) => {
		applyStateToElement(element, stateConfig);
	});
}

/**
 * Aplica configuración de estado a un elemento individual
 * @param {HTMLElement} element - Elemento a modificar
 * @param {Object} stateConfig - Configuración de estado a aplicar
 */
function applyStateToElement(element, stateConfig) {
	if (!element) return;

	// Aplicar propiedades de estilo
	Object.entries(stateConfig).forEach(([key, value]) => {
		if (key === "className") {
			handleClassNameChanges(element, value);
		} else if (key === "disabled") {
			element.disabled = value;
		} else if (key === "hidden") {
			element.hidden = value;
		} else if (key === "aria-hidden") {
			element.setAttribute("aria-hidden", value);
		} else {
			// Propiedades de estilo
			element.style[key] = value;
		}
	});
}

/**
 * Maneja cambios de clases CSS
 * @param {HTMLElement} element - Elemento a modificar
 * @param {Object|string} classConfig - Configuración de clases
 */
function handleClassNameChanges(element, classConfig) {
	if (typeof classConfig === "string") {
		element.className = classConfig;
	} else if (typeof classConfig === "object") {
		if (classConfig.add) {
			const classes = Array.isArray(classConfig.add) ? classConfig.add : [classConfig.add];
			element.classList.add(...classes);
		}
		if (classConfig.remove) {
			const classes = Array.isArray(classConfig.remove) ? classConfig.remove : [classConfig.remove];
			element.classList.remove(...classes);
		}
		if (classConfig.toggle) {
			const classes = Array.isArray(classConfig.toggle) ? classConfig.toggle : [classConfig.toggle];
			classes.forEach((cls) => element.classList.toggle(cls));
		}
	}
}

/**
 * Funciones de conveniencia específicas para elementos comunes
 */

// Manejo de botones
function showButton(buttons) {
	manageUIState(buttons, "button", "show");
}

function hideButton(buttons) {
	manageUIState(buttons, "button", "hide");
}

function enableButton(buttons) {
	manageUIState(buttons, "button", "enable");
}

function disableButton(buttons) {
	manageUIState(buttons, "button", "disable");
}

// Manejo de contenedores
function showContainer(containers) {
	manageUIState(containers, "container", "show");
}

function hideContainer(containers) {
	manageUIState(containers, "container", "hide");
}

// Manejo de barras de progreso
function showProgressBar(progressBars) {
	manageUIState(progressBars, "progressBar", "show");
}

function hideProgressBar(progressBars) {
	manageUIState(progressBars, "progressBar", "hide");
}

/**
 * Funciones específicas para mantener compatibilidad con el código existente
 */
function showNextButton(nextButton) {
	if (nextButton) {
		showButton(nextButton);
		enableButton(nextButton);
	}
}

function hideNextButton(nextButton) {
	hideButton(nextButton);
}

function disableNextButton(nextButton) {
	disableButton(nextButton);
}

function hideCheckButton(container) {
	if (container) {
		const checkButton = container.querySelector(".check-button");
		hideButton(checkButton);
	}
}

/**
 * Gestor de estados de elementos de ejercicio
 */
const ExerciseElementsManager = {
	/**
	 * Configura interfaz para mostrar ejercicio
	 */
	showExerciseInterface(elements) {
		showContainer(elements.container);
		hideContainer(elements.selectorDiv);

		// Mostrar el panel que envuelve toda la vista de quiz
		const quizPanel = document.getElementById("quiz-panel");
		if (quizPanel) {
			quizPanel.hidden = false;
		}

		// Mostrar header del quiz (el display flex lo aporta layout.css vía :not([hidden]))
		const quizHeader = document.querySelector(".quiz-header");
		if (quizHeader) {
			quizHeader.hidden = false;
		}

		// Mostrar botón home (layout.css aporta el display flex)
		if (elements.homeButton) {
			elements.homeButton.hidden = false;
		}

		// Preparar área de feedback para el quiz (inicialmente oculta)
		const feedbackArea = document.getElementById("feedback-area");
		if (feedbackArea) {
			feedbackArea.hidden = true;
		}
	},

	/**
	 * Configura interfaz para mostrar el home
	 */
	showHomeInterface(elements) {
		hideButton(elements.homeButton);
		showContainer(elements.selectorDiv);
		hideContainer([elements.container, elements.scoreDisplay]);
		hideProgressBar(elements.progressContainer);

		// Ocultar el panel que envuelve toda la vista de quiz
		const quizPanel = document.getElementById("quiz-panel");
		if (quizPanel) {
			quizPanel.hidden = true;
		}

		// Ocultar header del quiz
		const quizHeader = document.querySelector(".quiz-header");
		if (quizHeader) {
			quizHeader.hidden = true;
		}

		// Ocultar área de feedback
		const feedbackArea = document.getElementById("feedback-area");
		if (feedbackArea) {
			feedbackArea.hidden = true;
		}

		// Restaurar estado inicial completo
		this.restoreInitialState(elements);
	},

	/**
	 * Configura interfaz para mostrar resultados
	 */
	showResultsInterface(elements) {
		hideContainer(elements.container);
		hideButton(elements.nextButton);
		hideProgressBar(elements.progressContainer);
		showContainer(elements.scoreDisplay);

		// Ocultar área de feedback en resultados
		const feedbackArea = document.getElementById("feedback-area");
		if (feedbackArea) {
			feedbackArea.hidden = true;
		}
	},

	/**
	 * Resetea estado de ejercicio
	 */
	resetExerciseState(elements) {
		clearContainer(elements.container);
		hideButton(elements.nextButton);
		hideContainer(elements.scoreDisplay);
		clearContainer(elements.scoreDisplay);

		// Limpiar área de feedback al resetear ejercicio
		if (typeof clearFeedbackArea === "function") {
			clearFeedbackArea();
		} else {
			const feedbackArea = document.getElementById("feedback-area");
			if (feedbackArea) {
				feedbackArea.hidden = true;
				while (feedbackArea.firstChild) {
					feedbackArea.removeChild(feedbackArea.firstChild);
				}
			}
		}

		// Restaurar estado inicial completo
		this.restoreInitialState(elements);
	},

	/**
	 * Restaura el estado inicial completo de la interfaz
	 */
	restoreInitialState(elements) {
		// Restaurar quiz-selector al estado inicial
		if (elements.selectorDiv) {
			// Eliminar cualquier estilo inline que pueda haber sido agregado
			elements.selectorDiv.removeAttribute("style");

			// Asegurar que tenga sus clases CSS correctas
			if (!elements.selectorDiv.classList.contains("quiz-selector")) {
				elements.selectorDiv.classList.add("quiz-selector");
			}
		}

		// Limpiar selección de tarjetas de ejercicios
		if (elements.exerciseCardsContainer) {
			const selectedCards = elements.exerciseCardsContainer.querySelectorAll(".exercise-card.selected");
			selectedCards.forEach((card) => card.classList.remove("selected"));
		}

		// Restaurar contenedor principal
		const quizContainer = document.querySelector(".quiz-container");
		if (quizContainer) {
			quizContainer.removeAttribute("style");
		}

		// Limpiar cualquier mensaje de error
		if (elements.container) {
			const errorMessages = elements.container.querySelectorAll(".error-message");
			errorMessages.forEach((error) => error.remove());
		}
	},
};

/**
 * Gestor de estados visuales para elementos de respuesta
 */
const AnswerStateManager = {
	/**
	 * Marca elemento como correcto
	 */
	markAsCorrect(element) {
		if (element) {
			element.classList.add("correct");
			element.classList.remove("incorrect", "warning");
		}
	},

	/**
	 * Marca elemento como incorrecto
	 */
	markAsIncorrect(element) {
		if (element) {
			element.classList.add("incorrect");
			element.classList.remove("correct", "warning");
		}
	},

	/**
	 * Marca elemento con advertencia (para reintentos)
	 */
	markAsWarning(element) {
		if (element) {
			element.classList.add("warning");
			element.classList.remove("correct", "incorrect");
		}
	},

	/**
	 * Limpia estado visual del elemento
	 */
	clearState(element) {
		if (element) {
			element.classList.remove("correct", "incorrect", "warning", "selected");
			element.setAttribute("aria-selected", "false");
		}
	},

	/**
	 * Deshabilita elemento
	 */
	disable(element) {
		if (element) {
			element.disabled = true;
			element.classList.add("disabled");
		}
	},

	/**
	 * Habilita elemento
	 */
	enable(element) {
		if (element) {
			element.disabled = false;
			element.classList.remove("disabled");
		}
	},
};

/**
 * Funciones de conveniencia para mantener compatibilidad
 */

function showError(message, container) {
	if (!container) return;

	// Limpiar contenido existente usando función auxiliar
	clearContainer(container);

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
	container.appendChild(errorElement);
	showContainer(container);
}

function showTemporaryMessage(message, duration = 3000) {
	// TODO: Implementar sistema de toast unificado
	// const toast = createToast(message, duration);
	// document.body.appendChild(toast);
}

// Hacer funciones y objetos disponibles globalmente
window.manageUIState = manageUIState;
window.ExerciseElementsManager = ExerciseElementsManager;
window.AnswerStateManager = AnswerStateManager;
window.showButton = showButton;
window.hideButton = hideButton;
window.enableButton = enableButton;
window.disableButton = disableButton;
window.showContainer = showContainer;
window.hideContainer = hideContainer;
window.showProgressBar = showProgressBar;
window.hideProgressBar = hideProgressBar;
window.showNextButton = showNextButton;
window.hideNextButton = hideNextButton;
window.disableNextButton = disableNextButton;
window.hideCheckButton = hideCheckButton;
window.clearContainer = clearContainer;
window.showError = showError;
window.showTemporaryMessage = showTemporaryMessage;
