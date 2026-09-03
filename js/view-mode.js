/**
 * View Mode Manager - Alterna entre vista de tarjetas y vista de lista
 * para los materiales (ejercicios y temas de gramática), a elección
 * del usuario. Sigue el mismo patrón de persistencia que theme-manager.js.
 */

const VIEW_MODE_STORAGE_KEY = "englifish-view-mode";

function initializeViewMode() {
	const savedMode = localStorage.getItem(VIEW_MODE_STORAGE_KEY) || "grid";
	applyViewMode(savedMode);
	setupViewModeEventListeners();
}

function setupViewModeEventListeners() {
	document.querySelectorAll(".view-toggle-btn").forEach((button) => {
		button.addEventListener("click", () => {
			applyViewMode(button.getAttribute("data-view"));
			localStorage.setItem(VIEW_MODE_STORAGE_KEY, button.getAttribute("data-view"));
		});
	});
}

function applyViewMode(mode) {
	document.querySelectorAll(".view-toggle-btn").forEach((button) => {
		button.classList.toggle("active", button.getAttribute("data-view") === mode);
	});

	document.querySelectorAll(".exercise-cards-grid, .grammar-topics-grid").forEach((container) => {
		container.classList.toggle("view-list", mode === "list");
	});
}

document.addEventListener("DOMContentLoaded", () => {
	initializeViewMode();
});
