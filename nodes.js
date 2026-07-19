let templates = WorkflowStore.getTemplates();
let activeFilter = "all";
let toastTimer;

const elements = {
	grid: document.querySelector("#template-grid"),
	form: document.querySelector("#template-form"),
	editorTitle: document.querySelector("#editor-title"),
	id: document.querySelector("#template-id"),
	type: document.querySelector("#template-type"),
	name: document.querySelector("#template-name"),
	description: document.querySelector("#template-description"),
	fileTypes: document.querySelector("#template-file-types"),
	accepts: document.querySelector("#template-accepts"),
	produces: document.querySelector("#template-produces"),
	owner: document.querySelector("#template-owner"),
	fileTypesField: document.querySelector("#file-types-field"),
	acceptsField: document.querySelector("#accepts-field"),
	producesField: document.querySelector("#produces-field"),
	toast: document.querySelector("#toast")
};

function escapeHtml(value) {
	return String(value).replace(/[&<>'"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character]);
}

function list(value) { return String(value || "").split(",").map((item) => item.trim()).filter(Boolean); }

function showToast(message) {
	window.clearTimeout(toastTimer);
	elements.toast.textContent = message;
	elements.toast.classList.add("show");
	toastTimer = window.setTimeout(() => elements.toast.classList.remove("show"), 2200);
}

function renderTemplates() {
	const visible = templates.filter((template) => activeFilter === "all" || template.type === activeFilter);
	elements.grid.innerHTML = visible.length ? visible.map((template) => {
		const values = template.type === "artifact" ? template.fileTypes : [...(template.accepts || []), ...(template.produces || [])];
		return `<article class="template-card" data-template-id="${escapeHtml(template.id)}">
			<div class="template-card-header"><div class="template-icon"><i class="bi ${template.type === "artifact" ? "bi-file-earmark-code" : "bi-gear-wide-connected"}"></i></div><div class="card-actions"><button type="button" data-action="edit" aria-label="Edit ${escapeHtml(template.name)}"><i class="bi bi-pencil"></i></button><button type="button" data-action="delete" aria-label="Delete ${escapeHtml(template.name)}"><i class="bi bi-trash3"></i></button></div></div>
			<h2>${escapeHtml(template.name)}</h2><div class="node-kind">${template.type}</div><p>${escapeHtml(template.description || "No description")}</p>
			<div class="template-tags">${values.slice(0, 4).map((item) => `<span>${escapeHtml(item)}</span>`).join("") || "<span>No semantic fields</span>"}</div>
		</article>`;
	}).join("") : '<div class="empty-state">No templates match this filter.</div>';
	document.querySelector("#template-total").textContent = templates.length;
	document.querySelector("#artifact-total").textContent = templates.filter((template) => template.type === "artifact").length;
	document.querySelector("#tool-total").textContent = templates.filter((template) => template.type === "tool").length;
}

function updateTypeFields() {
	const tool = elements.type.value === "tool";
	elements.fileTypesField.hidden = tool;
	elements.acceptsField.hidden = !tool;
	elements.producesField.hidden = !tool;
}

function clearForm(type = "artifact") {
	elements.form.reset();
	elements.id.value = "";
	elements.type.value = type;
	elements.editorTitle.textContent = "Create node template";
	updateTypeFields();
}

function editTemplate(template) {
	elements.id.value = template.id;
	elements.type.value = template.type;
	elements.name.value = template.name;
	elements.description.value = template.description || "";
	elements.fileTypes.value = (template.fileTypes || []).join(", ");
	elements.accepts.value = (template.accepts || []).join(", ");
	elements.produces.value = (template.produces || []).join(", ");
	elements.owner.value = template.metadata?.owner || "";
	elements.editorTitle.textContent = `Edit ${template.name}`;
	updateTypeFields();
	elements.name.focus();
}

elements.form.addEventListener("submit", (event) => {
	event.preventDefault();
	const existing = templates.find((template) => template.id === elements.id.value);
	const template = {
		id: existing?.id || WorkflowStore.createId("template"),
		type: elements.type.value,
		name: elements.name.value.trim(),
		description: elements.description.value.trim(),
		metadata: { owner: elements.owner.value.trim() }
	};
	if (template.type === "artifact") template.fileTypes = list(elements.fileTypes.value);
	else { template.accepts = list(elements.accepts.value); template.produces = list(elements.produces.value); }
	if (existing) templates = templates.map((item) => item.id === template.id ? template : item);
	else templates.push(template);
	WorkflowStore.saveTemplates(templates);
	renderTemplates();
	clearForm(template.type);
	showToast(existing ? "Template updated" : "Template created");
});

elements.grid.addEventListener("click", (event) => {
	const card = event.target.closest("[data-template-id]");
	const action = event.target.closest("[data-action]")?.dataset.action;
	if (!card || !action) return;
	const template = templates.find((item) => item.id === card.dataset.templateId);
	if (action === "edit") editTemplate(template);
	if (action === "delete" && window.confirm(`Delete ${template.name}? Existing workflow nodes are preserved.`)) {
		templates = templates.filter((item) => item.id !== template.id);
		WorkflowStore.saveTemplates(templates);
		renderTemplates();
		if (elements.id.value === template.id) clearForm();
		showToast("Template deleted");
	}
});

document.querySelectorAll("[data-filter]").forEach((button) => button.addEventListener("click", () => {
	activeFilter = button.dataset.filter;
	document.querySelectorAll("[data-filter]").forEach((item) => item.classList.toggle("active", item === button));
	renderTemplates();
}));

elements.type.addEventListener("change", updateTypeFields);
document.querySelector("#new-template").addEventListener("click", () => { clearForm(); elements.name.focus(); });
document.querySelector("#clear-form").addEventListener("click", () => clearForm());
document.querySelectorAll("button.nav-button").forEach((button) => button.addEventListener("click", () => showToast(`${button.getAttribute("aria-label")} is reserved for a future module`)));

updateTypeFields();
renderTemplates();