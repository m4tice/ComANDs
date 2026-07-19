const SCENE = { width: 1200, height: 720, nodeWidth: 150, nodeHeight: 72 };
const ROUTE_STYLE_KEY = "comands-designer-route-style";
let workflow = WorkflowStore.getWorkflow();
let layout = WorkflowStore.getLayout();
let templates = WorkflowStore.getTemplates();
let selectedNodeId = null;
let toastTimer;
let routeStyle = localStorage.getItem(ROUTE_STYLE_KEY) === "orthogonal" ? "orthogonal" : "free";
const canvas = { scale: 1, x: 0, y: 0, panning: false, draggingNode: null, startX: 0, startY: 0, nodeX: 0, nodeY: 0 };

const elements = {
	layout: document.querySelector("#designer-layout"), palette: document.querySelector("#palette-list"), viewport: document.querySelector("#designer-canvas"), scene: document.querySelector("#designer-scene"), nodes: document.querySelector("#designer-nodes"), edges: document.querySelector("#edge-paths"), zoom: document.querySelector("#designer-zoom"), details: document.querySelector("#designer-details"), form: document.querySelector("#designer-node-form"), workflowName: document.querySelector("#workflow-name"), workflowVersion: document.querySelector("#workflow-version"), toast: document.querySelector("#toast"), status: document.querySelector("#designer-status"), settings: document.querySelector("#designer-settings"), settingsButton: document.querySelector("#designer-settings-button"), routeToggle: document.querySelector("#designer-route-toggle")
};

function escapeHtml(value) { return String(value).replace(/[&<>'"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character]); }
function list(value) { return String(value || "").split(",").map((item) => item.trim()).filter(Boolean); }
function showToast(message) { window.clearTimeout(toastTimer); elements.toast.textContent = message; elements.toast.classList.add("show"); toastTimer = window.setTimeout(() => elements.toast.classList.remove("show"), 2200); }

function ensureLayout() {
	workflow.nodes.forEach((node, index) => {
		if (!layout[node.id]) layout[node.id] = { x: 55 + (index % 6) * 185, y: 170 + Math.floor(index / 6) * 130 };
	});
	Object.keys(layout).forEach((id) => { if (!workflow.nodes.some((node) => node.id === id)) delete layout[id]; });
}

function relationships() { return WorkflowStore.deriveRelationships(workflow); }

function renderPalette() {
	elements.palette.innerHTML = templates.map((template) => `<button class="palette-item" type="button" draggable="true" data-template-id="${escapeHtml(template.id)}"><i class="bi ${template.type === "artifact" ? "bi-file-earmark-code" : "bi-gear-wide-connected"}"></i><span>${escapeHtml(template.name)}</span><small>${template.type}</small></button>`).join("") || '<div class="empty-state">Create templates on the Nodes page.</div>';
}

function roundedRoute(points, radius = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--designer-edge-corner-radius")) || 14) {
	if (points.length < 3) return points.length === 2 ? `M${points[0].x} ${points[0].y} L${points[1].x} ${points[1].y}` : "";
	let path = `M${points[0].x} ${points[0].y}`;
	for (let index = 1; index < points.length - 1; index += 1) {
		const previous = points[index - 1];
		const corner = points[index];
		const next = points[index + 1];
		const incoming = Math.hypot(corner.x - previous.x, corner.y - previous.y);
		const outgoing = Math.hypot(next.x - corner.x, next.y - corner.y);
		const cornerRadius = Math.min(radius, incoming / 2, outgoing / 2);
		const entry = { x: corner.x + (previous.x - corner.x) * cornerRadius / incoming, y: corner.y + (previous.y - corner.y) * cornerRadius / incoming };
		const exit = { x: corner.x + (next.x - corner.x) * cornerRadius / outgoing, y: corner.y + (next.y - corner.y) * cornerRadius / outgoing };
		path += ` L${entry.x} ${entry.y} Q${corner.x} ${corner.y} ${exit.x} ${exit.y}`;
	}
	const end = points[points.length - 1];
	return `${path} L${end.x} ${end.y}`;
}

function edgePath(edge) {
	const source = layout[edge.source];
	const target = layout[edge.target];
	if (!source || !target) return "";
	const from = { x: source.x + SCENE.nodeWidth, y: source.y + SCENE.nodeHeight / 2 };
	const to = { x: target.x, y: target.y + SCENE.nodeHeight / 2 };
	const corridorLeft = Math.min(from.x, to.x);
	const corridorRight = Math.max(from.x, to.x);
	const blockers = workflow.nodes.filter((node) => {
		if (node.id === edge.source || node.id === edge.target || !layout[node.id]) return false;
		const position = layout[node.id];
		const overlapsCorridor = position.x < corridorRight && position.x + SCENE.nodeWidth > corridorLeft;
		const overlapsLine = position.y < Math.max(from.y, to.y) + 8 && position.y + SCENE.nodeHeight > Math.min(from.y, to.y) - 8;
		return overlapsCorridor && overlapsLine;
	});
	if (routeStyle === "orthogonal" && !blockers.length) {
		if (Math.abs(to.y - from.y) < 1) return `M${from.x} ${from.y} H${to.x}`;
		const routeX = to.x >= from.x ? from.x + (to.x - from.x) / 2 : Math.max(from.x, to.x) + 44;
		return roundedRoute([from, { x: routeX, y: from.y }, { x: routeX, y: to.y }, to]);
	}
	if (blockers.length) {
		const upperLane = Math.min(source.y, target.y, ...blockers.map((node) => layout[node.id].y)) - 44;
		const routeY = upperLane >= 24
			? upperLane
			: Math.max(source.y, target.y, ...blockers.map((node) => layout[node.id].y)) + SCENE.nodeHeight + 44;
		const departureX = from.x + (to.x >= from.x ? 24 : -24);
		const arrivalX = to.x + (to.x >= from.x ? -24 : 24);
		const routePoints = [from, { x: departureX, y: from.y }, { x: departureX, y: routeY }, { x: arrivalX, y: routeY }, { x: arrivalX, y: to.y }, to];
		return routeStyle === "orthogonal" ? roundedRoute(routePoints) : `M${from.x} ${from.y} H${departureX} V${routeY} H${arrivalX} V${to.y} H${to.x}`;
	}
	if (Math.abs(to.x - from.x) < 90 && Math.abs(to.y - from.y) < 12) return `M${from.x} ${from.y} H${to.x}`;
	const bend = Math.max(45, Math.abs(to.x - from.x) * 0.45);
	return `M${from.x} ${from.y} C${from.x + bend} ${from.y} ${to.x - bend} ${to.y} ${to.x} ${to.y}`;
}

function renderEdges() {
	const edges = relationships();
	elements.edges.innerHTML = edges.map((edge) => `<path class="designer-edge" data-source="${escapeHtml(edge.source)}" data-target="${escapeHtml(edge.target)}" d="${edgePath(edge)}" marker-end="url(#designer-arrow)"><title>${escapeHtml(edge.label)}</title></path>`).join("");
	document.querySelector("#designer-edge-count").textContent = edges.length;
}

function renderGraph() {
	ensureLayout();
	elements.nodes.innerHTML = workflow.nodes.map((node) => `<button class="designer-node ${node.type} ${node.id === selectedNodeId ? "selected" : ""}" type="button" data-node-id="${escapeHtml(node.id)}" style="left:${layout[node.id].x}px;top:${layout[node.id].y}px" aria-label="Select ${escapeHtml(node.name)}"><span class="node-port input-port" aria-hidden="true"></span><i class="bi ${node.type === "artifact" ? "bi-file-earmark-code" : "bi-gear-wide-connected"}"></i><span><strong>${escapeHtml(node.name)}</strong><small>${node.type}</small></span><span class="node-port output-port" aria-hidden="true"></span></button>`).join("");
	renderEdges();
	document.querySelector("#designer-node-count").textContent = workflow.nodes.length;
	if (selectedNodeId) renderDetails();
}

function updateScene() { elements.scene.style.transform = `translate(${canvas.x}px, ${canvas.y}px) scale(${canvas.scale})`; elements.zoom.value = `${Math.round(canvas.scale * 100)}%`; elements.zoom.textContent = elements.zoom.value; }
function setZoom(next, focalX = elements.viewport.clientWidth / 2, focalY = elements.viewport.clientHeight / 2) { const previous = canvas.scale; canvas.scale = Math.min(1.5, Math.max(0.05, next)); canvas.x = focalX - (focalX - canvas.x) * canvas.scale / previous; canvas.y = focalY - (focalY - canvas.y) * canvas.scale / previous; updateScene(); }
function getContentBounds() {
	const positions = workflow.nodes.map((node) => layout[node.id]).filter(Boolean);
	if (!positions.length) return { left: 0, top: 0, right: SCENE.width, bottom: SCENE.height };
	return {
		left: Math.min(...positions.map((point) => point.x)),
		top: Math.min(...positions.map((point) => point.y)),
		right: Math.max(...positions.map((point) => point.x + SCENE.nodeWidth)),
		bottom: Math.max(...positions.map((point) => point.y + SCENE.nodeHeight))
	};
}
function fitCanvas() {
	const viewport = elements.viewport.getBoundingClientRect();
	const content = getContentBounds();
	const padding = 64;
	const contentWidth = Math.max(1, content.right - content.left);
	const contentHeight = Math.max(1, content.bottom - content.top);
	canvas.scale = Math.min((viewport.width - padding * 2) / contentWidth, (viewport.height - padding * 2) / contentHeight, 1);
	canvas.x = viewport.width / 2 - (content.left + contentWidth / 2) * canvas.scale;
	canvas.y = viewport.height / 2 - (content.top + contentHeight / 2) * canvas.scale;
	updateScene();
}

function toggleSettings(open = !elements.layout.classList.contains("settings-visible")) {
	elements.layout.classList.toggle("settings-visible", open);
	if (open) {
		selectedNodeId = null;
		elements.layout.classList.remove("details-visible");
		elements.details.setAttribute("aria-hidden", "true");
		elements.details.inert = true;
		document.querySelectorAll(".designer-node").forEach((node) => node.classList.remove("selected"));
	}
	elements.settings.setAttribute("aria-hidden", String(!open));
	elements.settings.inert = !open;
	elements.settingsButton.setAttribute("aria-expanded", String(open));
	elements.settingsButton.classList.toggle("active", open);
}

function setRouteStyle(style, persist = true) {
	routeStyle = style === "orthogonal" ? "orthogonal" : "free";
	const orthogonal = routeStyle === "orthogonal";
	elements.routeToggle.setAttribute("aria-checked", String(orthogonal));
	elements.routeToggle.title = orthogonal ? "Using rounded 90 degree routes" : "Using free curves";
	if (persist) localStorage.setItem(ROUTE_STYLE_KEY, routeStyle);
	renderEdges();
}

function addTemplate(templateId, point) {
	const template = templates.find((item) => item.id === templateId);
	if (!template) return;
	const node = WorkflowStore.semanticNode(template);
	workflow.nodes.push(node);
	const index = workflow.nodes.length - 1;
	layout[node.id] = point || { x: 55 + (index % 6) * 185, y: 170 + Math.floor(index / 6) * 130 };
	selectedNodeId = node.id;
	renderGraph();
	openDetails(node.id);
	elements.status.textContent = "Unsaved changes";
}

function renderDetails() {
	const node = workflow.nodes.find((item) => item.id === selectedNodeId);
	if (!node) return closeDetails();
	document.querySelector("#designer-node-id").value = node.id;
	document.querySelector("#designer-node-name").value = node.name;
	document.querySelector("#designer-node-type").value = node.type;
	document.querySelector("#designer-node-description").value = node.description || "";
	document.querySelector("#designer-node-file-types").value = (node.fileTypes || []).join(", ");
	document.querySelector("#designer-node-accepts").value = (node.accepts || []).join(", ");
	document.querySelector("#designer-node-produces").value = (node.produces || []).join(", ");
	document.querySelector("#designer-node-owner").value = node.metadata?.owner || "";
	const artifact = node.type === "artifact";
	document.querySelector("#designer-file-types-field").hidden = !artifact;
	document.querySelector("#designer-accepts-field").hidden = artifact;
	document.querySelector("#designer-produces-field").hidden = artifact;
	const connected = relationships().filter((edge) => edge.source === node.id || edge.target === node.id).map((edge) => workflow.nodes.find((item) => item.id === (edge.source === node.id ? edge.target : edge.source))?.name).filter(Boolean);
	document.querySelector("#relationship-summary").innerHTML = `<div><strong>${connected.length}</strong> automatic relationship${connected.length === 1 ? "" : "s"}</div>${connected.map((name) => `<div><i class="bi bi-arrow-right"></i> ${escapeHtml(name)}</div>`).join("")}`;
}

function openDetails(nodeId, rerender = true) {
	toggleSettings(false);
	selectedNodeId = nodeId;
	elements.layout.classList.add("details-visible");
	elements.details.setAttribute("aria-hidden", "false");
	elements.details.inert = false;
	if (rerender) renderGraph();
	else {
		document.querySelectorAll(".designer-node").forEach((node) => node.classList.toggle("selected", node.dataset.nodeId === nodeId));
		renderDetails();
	}
}
function closeDetails() { selectedNodeId = null; elements.layout.classList.remove("details-visible"); elements.details.setAttribute("aria-hidden", "true"); elements.details.inert = true; renderGraph(); }

function saveWorkflow() {
	workflow.workflowName = elements.workflowName.value.trim() || "Engineering Workflow";
	workflow.version = elements.workflowVersion.value.trim() || "1.0";
	WorkflowStore.saveWorkflow(workflow);
	WorkflowStore.saveLayout(layout);
	elements.status.textContent = "Saved locally";
	showToast("Workflow saved");
}

function loadWorkflow() {
	workflow = WorkflowStore.getWorkflow();
	layout = WorkflowStore.getLayout();
	selectedNodeId = null;
	elements.workflowName.value = workflow.workflowName;
	elements.workflowVersion.value = workflow.version;
	closeDetails();
	fitCanvas();
	elements.status.textContent = "Saved model loaded";
	showToast("Workflow loaded");
}

function exportWorkflow() {
	workflow.workflowName = elements.workflowName.value.trim() || workflow.workflowName;
	workflow.version = elements.workflowVersion.value.trim() || workflow.version;
	const semantic = WorkflowStore.sanitizeWorkflow(workflow);
	const blob = new Blob([JSON.stringify(semantic, null, 2)], { type: "application/json" });
	const link = document.createElement("a");
	link.href = URL.createObjectURL(blob);
	link.download = `${semantic.workflowName.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "workflow"}.json`;
	link.click();
	URL.revokeObjectURL(link.href);
	showToast("Semantic workflow JSON exported");
}

elements.palette.addEventListener("click", (event) => { const item = event.target.closest("[data-template-id]"); if (item) addTemplate(item.dataset.templateId); });
elements.palette.addEventListener("dragstart", (event) => { const item = event.target.closest("[data-template-id]"); if (item) event.dataTransfer.setData("text/template-id", item.dataset.templateId); });
elements.viewport.addEventListener("dragover", (event) => event.preventDefault());
elements.viewport.addEventListener("drop", (event) => { event.preventDefault(); const id = event.dataTransfer.getData("text/template-id"); if (!id) return; const bounds = elements.viewport.getBoundingClientRect(); addTemplate(id, { x: (event.clientX - bounds.left - canvas.x) / canvas.scale, y: (event.clientY - bounds.top - canvas.y) / canvas.scale }); });

elements.nodes.addEventListener("pointerdown", (event) => {
	const node = event.target.closest("[data-node-id]");
	if (!node) return;
	event.preventDefault();
	openDetails(node.dataset.nodeId, false);
	canvas.draggingNode = node.dataset.nodeId;
	canvas.startX = event.clientX;
	canvas.startY = event.clientY;
	canvas.nodeX = layout[canvas.draggingNode].x;
	canvas.nodeY = layout[canvas.draggingNode].y;
	try { node.setPointerCapture(event.pointerId); } catch {}
});

elements.nodes.addEventListener("pointermove", (event) => {
	if (!canvas.draggingNode) return;
	const point = layout[canvas.draggingNode];
	point.x = canvas.nodeX + (event.clientX - canvas.startX) / canvas.scale;
	point.y = canvas.nodeY + (event.clientY - canvas.startY) / canvas.scale;
	const node = elements.nodes.querySelector(`[data-node-id="${canvas.draggingNode}"]`);
	node.style.left = `${point.x}px`;
	node.style.top = `${point.y}px`;
	renderEdges();
	elements.status.textContent = "Unsaved changes";
});

elements.nodes.addEventListener("pointerup", () => { canvas.draggingNode = null; });
elements.nodes.addEventListener("pointercancel", () => { canvas.draggingNode = null; });
elements.viewport.addEventListener("pointerdown", (event) => { if (event.target.closest(".designer-node")) return; canvas.panning = true; canvas.startX = event.clientX - canvas.x; canvas.startY = event.clientY - canvas.y; elements.viewport.classList.add("dragging"); try { elements.viewport.setPointerCapture(event.pointerId); } catch {} });
elements.viewport.addEventListener("pointermove", (event) => { if (!canvas.panning) return; canvas.x = event.clientX - canvas.startX; canvas.y = event.clientY - canvas.startY; updateScene(); });
elements.viewport.addEventListener("pointerup", () => { canvas.panning = false; elements.viewport.classList.remove("dragging"); });
elements.viewport.addEventListener("wheel", (event) => { event.preventDefault(); const bounds = elements.viewport.getBoundingClientRect(); setZoom(canvas.scale * (event.deltaY < 0 ? 1.08 : 0.92), event.clientX - bounds.left, event.clientY - bounds.top); }, { passive: false });

elements.form.addEventListener("submit", (event) => {
	event.preventDefault();
	const node = workflow.nodes.find((item) => item.id === selectedNodeId);
	if (!node) return;
	node.name = document.querySelector("#designer-node-name").value.trim();
	node.description = document.querySelector("#designer-node-description").value.trim();
	node.metadata = { ...(node.metadata || {}), owner: document.querySelector("#designer-node-owner").value.trim() };
	if (node.type === "artifact") node.fileTypes = list(document.querySelector("#designer-node-file-types").value);
	else { node.accepts = list(document.querySelector("#designer-node-accepts").value); node.produces = list(document.querySelector("#designer-node-produces").value); }
	renderGraph();
	elements.status.textContent = "Unsaved changes";
	showToast("Node updated; relationships regenerated");
});

document.querySelector("#delete-designer-node").addEventListener("click", () => { const node = workflow.nodes.find((item) => item.id === selectedNodeId); if (!node || !window.confirm(`Remove ${node.name} from this workflow?`)) return; workflow.nodes = workflow.nodes.filter((item) => item.id !== node.id); delete layout[node.id]; closeDetails(); elements.status.textContent = "Unsaved changes"; showToast("Node removed"); });
document.querySelector("#close-designer-details").addEventListener("click", closeDetails);
document.querySelector("#save-workflow").addEventListener("click", saveWorkflow);
document.querySelector("#load-workflow").addEventListener("click", loadWorkflow);
document.querySelector("#export-workflow").addEventListener("click", exportWorkflow);
document.querySelector("#import-workflow").addEventListener("change", (event) => { const file = event.target.files[0]; if (!file) return; const reader = new FileReader(); reader.addEventListener("load", () => { try { workflow = WorkflowStore.sanitizeWorkflow(JSON.parse(reader.result)); layout = {}; elements.workflowName.value = workflow.workflowName; elements.workflowVersion.value = workflow.version; closeDetails(); fitCanvas(); elements.status.textContent = "Imported, not saved"; showToast("Workflow imported; relationships generated"); } catch (error) { showToast(error.message); } event.target.value = ""; }); reader.readAsText(file); });
document.querySelector("#designer-zoom-out").addEventListener("click", () => setZoom(canvas.scale - 0.1));
document.querySelector("#designer-zoom-in").addEventListener("click", () => setZoom(canvas.scale + 0.1));
document.querySelector("#designer-fit").addEventListener("click", fitCanvas);
elements.settingsButton.addEventListener("click", () => toggleSettings());
document.querySelector("#close-designer-settings").addEventListener("click", () => toggleSettings(false));
elements.routeToggle.addEventListener("click", () => { setRouteStyle(routeStyle === "free" ? "orthogonal" : "free"); showToast(routeStyle === "orthogonal" ? "90 degree connections enabled" : "Free curve connections enabled"); });
document.querySelectorAll("button.nav-button:not(#designer-settings-button)").forEach((button) => button.addEventListener("click", () => showToast(`${button.getAttribute("aria-label")} is reserved for a future module`)));
document.addEventListener("keydown", (event) => { if (event.key === "Escape") toggleSettings(false); });

elements.workflowName.value = workflow.workflowName;
elements.workflowVersion.value = workflow.version;
ensureLayout();
renderPalette();
renderGraph();
setRouteStyle(routeStyle, false);
window.addEventListener("resize", fitCanvas);
window.addEventListener("load", fitCanvas);
fitCanvas();