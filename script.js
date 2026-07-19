const nodes = [
	{ id: "dbc", title: "DBC", type: "Input", icon: "filetype-txt", x: 35, y: 140, description: "CAN database definition used as the starting point for the vehicle network workflow.", inputs: ["DBC file (.dbc)"], outputs: ["CAN network model"], connected: ["Generic Importer", "rba_Nds Importer"], owner: "ComStack" },
	{ id: "generic-importer", title: "Generic Importer", type: "Process", icon: "gear-wide-connected", x: 230, y: 140, description: "Imports and validates the DBC network definition for downstream ComStack configuration.", inputs: ["CAN network model"], outputs: ["ComStack EcuC"], connected: ["DBC", "ComStack EcuC"], owner: "ComStack" },
	{ id: "comstack-ecuc", title: "ComStack EcuC", type: "Model", icon: "file-earmark-code", x: 420, y: 140, description: "Generated ECU configuration containing the normalized communication stack model.", inputs: ["Imported network model"], outputs: ["ECUC configuration"], connected: ["Generic Importer", "ABACUS"], owner: "ComStack" },
	{ id: "comstack-dev", title: "ComStack EcuC Dev", type: "Development", icon: "file-earmark-code", x: 610, y: 75, description: "Development configuration merged into the generated communication stack model.", inputs: ["Developer overrides"], outputs: ["Merged ECUC model"], connected: ["ComStack EcuC", "ABACUS"], owner: "ComStack" },
	{ id: "nds-importer", title: "rba_Nds Importer", type: "Process", icon: "gear-wide-connected", x: 505, y: 300, description: "Imports network description system data into the ComANDs configuration pipeline.", inputs: ["DBC network data"], outputs: ["NDS network model"], connected: ["DBC", "rba_Nds Net EcuC"], owner: "Network Design" },
	{ id: "nds-net", title: "rba_Nds Net EcuC", type: "Model", icon: "file-earmark-code", x: 705, y: 300, description: "Network ECUC model generated from imported NDS data.", inputs: ["NDS network model"], outputs: ["Network ECUC"], connected: ["rba_Nds Importer", "ABACUS"], owner: "Network Design" },
	{ id: "variables", title: "Variables PaVaSt", type: "Input", icon: "file-earmark-code", x: 35, y: 435, description: "Project variables used to parameterize model updates and generated configuration.", inputs: ["PaVaSt variables"], outputs: ["Variable set"], connected: ["Update Model"], owner: "Project Architecture" },
	{ id: "update-model", title: "Update Model", type: "Process", icon: "gear-wide-connected", x: 505, y: 435, description: "Applies project variables to the current communication model before generation.", inputs: ["Variable set", "Existing model"], outputs: ["Updated model"], connected: ["Variables PaVaSt", "rba_Nds Map EcuC"], owner: "Project Architecture" },
	{ id: "nds-map", title: "rba_Nds Map EcuC", type: "Model", icon: "file-earmark-code", x: 705, y: 435, description: "Mapping configuration derived from project variables and the updated NDS model.", inputs: ["Updated model"], outputs: ["Mapped ECUC"], connected: ["Update Model", "ABACUS"], owner: "Network Design" },
	{ id: "oem-excel", title: "OEM Excel", type: "Input", icon: "filetype-xls", x: 35, y: 535, description: "Original equipment manufacturer spreadsheet containing source mapping data.", inputs: ["OEM spreadsheet"], outputs: ["OEM mapping rows"], connected: ["BYD XLS2EcuC"], owner: "BYD" },
	{ id: "sysd-excel", title: "SYSD Excel", type: "Input", icon: "filetype-xls", x: 35, y: 650, description: "System design spreadsheet used alongside OEM data during conversion.", inputs: ["SYSD spreadsheet"], outputs: ["System mapping rows"], connected: ["BYD XLS2EcuC"], owner: "BYD" },
	{ id: "xls-ecuc", title: "BYD XLS2EcuC", type: "Process", icon: "gear-wide-connected", x: 230, y: 590, description: "Converts BYD spreadsheet inputs into a structured ECUC representation.", inputs: ["OEM mapping rows", "System mapping rows"], outputs: ["BYD ECUC source"], connected: ["OEM Excel", "SYSD Excel", "BYD Map EcuC"], owner: "BYD" },
	{ id: "byd-map", title: "BYD Map EcuC", type: "Model", icon: "file-earmark-code", x: 420, y: 590, description: "BYD-specific mapping model supplied to the final configuration generator.", inputs: ["BYD ECUC source"], outputs: ["Mapped BYD model"], connected: ["BYD XLS2EcuC", "ABACUS"], owner: "BYD" },
	{ id: "abacus", title: "ABACUS", type: "Process", icon: "gear-wide-connected", x: 930, y: 140, description: "Combines validated models and development configuration into generated software artifacts.", inputs: ["ComStack ECUC", "NDS models", "BYD mapping"], outputs: ["Code and WCDs", "Documentation"], connected: ["ComStack EcuC", "Code/S WCDs", "Documentation"], owner: "Generation" },
	{ id: "code-wcd", title: "Code/S WCDs", type: "Generated", icon: "file-earmark-code", x: 1090, y: 140, description: "Generated source code and workflow configuration descriptions produced by ABACUS.", inputs: ["Validated aggregate model"], outputs: ["Source code", "WCD files"], connected: ["ABACUS", "Build"], owner: "Generation" },
	{ id: "documentation", title: "Documentation", type: "Generated", icon: "file-earmark-text", x: 1270, y: 40, description: "Generated technical documentation describing the final communication configuration.", inputs: ["Validated aggregate model"], outputs: ["Technical documentation"], connected: ["ABACUS"], owner: "Generation" },
	{ id: "ecu-extract", title: "ECU Extract", type: "Generated", icon: "filetype-xml", x: 1080, y: 350, description: "XML extract containing the ECU configuration required by the build stage.", inputs: ["Generated configuration"], outputs: ["ECU extract XML"], connected: ["Build"], owner: "Build System" },
	{ id: "build", title: "Build", type: "Process", icon: "gear-wide-connected", x: 1240, y: 350, description: "Builds the generated configuration and produces calibration-ready artifacts.", inputs: ["ECU extract", "Code and WCDs"], outputs: ["HEX", "A2L"], connected: ["ECU Extract", "Code/S WCDs", "HEX/A2L"], owner: "Build System" },
	{ id: "hex-a2l", title: "HEX/A2L", type: "Generated", icon: "files", x: 1380, y: 350, description: "Final binary and calibration description artifacts from the ComANDs build.", inputs: ["Built configuration"], outputs: ["HEX binary", "A2L calibration file"], connected: ["Build", "PVER variables"], owner: "Build System" }
];

const accentRgb = {
	"#f59e0b": "245, 158, 11",
	"#27c499": "39, 196, 153",
	"#ef6a72": "239, 106, 114",
	"#70a7ff": "112, 167, 255"
};

const sceneSize = { width: 1500, height: 760 };
const canvas = { scale: 1, x: 0, y: 0, dragging: false, startX: 0, startY: 0 };
const elements = {
	workspace: document.querySelector("#workspace"),
	nodeContainer: document.querySelector("#workflow-nodes"),
	viewport: document.querySelector("#workflow-viewport"),
	scene: document.querySelector("#workflow-scene"),
	detailsPanel: document.querySelector("#details-panel"),
	detailsContent: document.querySelector("#details-content"),
	search: document.querySelector("#workflow-search"),
	zoomValue: document.querySelector("#zoom-value"),
	appearance: document.querySelector("#appearance-popover"),
	appearanceButton: document.querySelector("#appearance-button"),
	toast: document.querySelector("#toast"),
	runButton: document.querySelector("#run-workflow"),
	footerStatus: document.querySelector("#footer-status-text")
};

let selectedNodeId = null;
let toastTimer;

function renderNodes() {
	elements.nodeContainer.innerHTML = nodes.map((node) => {
		const category = node.type === "Process" ? "process" : "file";
		return `<button class="workflow-node ${category}" type="button" data-node-id="${node.id}" style="left:${node.x}px;top:${node.y}px" aria-label="Open details for ${node.title}">
			<span class="node-port in"></span><span class="node-icon"><i class="bi bi-${node.icon}"></i></span><span class="node-title">${node.title}</span><span class="node-port out"></span>
		</button>`;
	}).join("");
}

function renderDetails(node) {
	elements.detailsContent.innerHTML = `
		<div class="detail-identity">
			<div class="detail-icon"><i class="bi bi-${node.icon}"></i></div>
			<div><h2 id="details-title">${node.title}</h2><span class="type-badge">${node.type}</span></div>
		</div>
		<p class="detail-description">${node.description}</p>
		<section class="detail-section"><h3>Inputs</h3><ul class="detail-list">${node.inputs.map((item) => `<li>${item}</li>`).join("")}</ul></section>
		<section class="detail-section"><h3>Outputs</h3><ul class="detail-list">${node.outputs.map((item) => `<li>${item}</li>`).join("")}</ul></section>
		<section class="detail-section"><h3>Connected to</h3><ul class="connected-list">${node.connected.map((item) => `<li><i class="bi bi-arrow-right"></i>${item}</li>`).join("")}</ul></section>
		<section class="detail-section"><h3>Attributes</h3><div class="detail-meta"><div class="meta-item"><span>Owner</span><strong>${node.owner}</strong></div><div class="meta-item"><span>Version</span><strong>3.1</strong></div></div></section>
		<button class="documentation-button" type="button" data-documentation><i class="bi bi-box-arrow-up-right"></i> View documentation</button>`;
}

function selectNode(nodeId) {
	const node = nodes.find((item) => item.id === nodeId);
	if (!node) return;
	selectedNodeId = nodeId;
	document.querySelectorAll(".workflow-node").forEach((element) => element.classList.toggle("selected", element.dataset.nodeId === nodeId));
	renderDetails(node);
	elements.workspace.classList.add("details-open");
	elements.detailsPanel.setAttribute("aria-hidden", "false");
	window.setTimeout(fitCanvas, 290);
}

function closeDetails() {
	selectedNodeId = null;
	document.querySelectorAll(".workflow-node.selected").forEach((node) => node.classList.remove("selected"));
	elements.workspace.classList.remove("details-open");
	elements.detailsPanel.setAttribute("aria-hidden", "true");
	window.setTimeout(fitCanvas, 290);
}

function updateScene() {
	elements.scene.style.transform = `translate(${canvas.x}px, ${canvas.y}px) scale(${canvas.scale})`;
	elements.zoomValue.textContent = `${Math.round(canvas.scale * 100)}%`;
}

function fitCanvas() {
	const bounds = elements.viewport.getBoundingClientRect();
	const padding = 24;
	canvas.scale = Math.min((bounds.width - padding * 2) / sceneSize.width, (bounds.height - padding * 2) / sceneSize.height, 1);
	canvas.x = (bounds.width - sceneSize.width * canvas.scale) / 2;
	canvas.y = (bounds.height - sceneSize.height * canvas.scale) / 2;
	updateScene();
}

function setZoom(nextScale, focalX = elements.viewport.clientWidth / 2, focalY = elements.viewport.clientHeight / 2) {
	const previousScale = canvas.scale;
	canvas.scale = Math.min(1.5, Math.max(0.35, nextScale));
	canvas.x = focalX - (focalX - canvas.x) * (canvas.scale / previousScale);
	canvas.y = focalY - (focalY - canvas.y) * (canvas.scale / previousScale);
	updateScene();
}

function toggleAppearance(forceOpen) {
	const open = typeof forceOpen === "boolean" ? forceOpen : !elements.appearance.classList.contains("open");
	elements.appearance.classList.toggle("open", open);
	elements.appearance.setAttribute("aria-hidden", String(!open));
	elements.appearanceButton.setAttribute("aria-expanded", String(open));
}

function applyAccent(color, persist = true) {
	document.documentElement.style.setProperty("--accent", color);
	document.documentElement.style.setProperty("--accent-rgb", accentRgb[color]);
	document.querySelectorAll(".swatch").forEach((swatch) => swatch.classList.toggle("active", swatch.dataset.accent === color));
	if (persist) localStorage.setItem("comands-accent", color);
}

function applyBackground(value, persist = true) {
	const backgrounds = {
		room: 'url("assets/design/glassmorphism_01.png")',
		graphite: "radial-gradient(circle at 20% 20%, #3c4047, transparent 38%), radial-gradient(circle at 80% 70%, #332e29, transparent 40%)"
	};
	const image = backgrounds[value] || value;
	document.documentElement.style.setProperty("--background-image", image);
	document.querySelectorAll(".background-choice").forEach((choice) => choice.classList.toggle("active", choice.dataset.background === value));
	if (persist) {
		try {
			localStorage.setItem("comands-background", image);
		} catch {
			showToast("Background applied, but could not be saved");
		}
	}
}

function showToast(message) {
	window.clearTimeout(toastTimer);
	elements.toast.textContent = message;
	elements.toast.classList.add("show");
	toastTimer = window.setTimeout(() => elements.toast.classList.remove("show"), 2200);
}

renderNodes();

elements.nodeContainer.addEventListener("click", (event) => {
	const node = event.target.closest(".workflow-node");
	if (node) selectNode(node.dataset.nodeId);
});

document.querySelector("#close-details").addEventListener("click", closeDetails);
document.querySelector("#fit-canvas").addEventListener("click", fitCanvas);
document.querySelector("#reset-canvas").addEventListener("click", () => { canvas.scale = 1; canvas.x = 20; canvas.y = 20; updateScene(); });
document.querySelectorAll("[data-zoom]").forEach((button) => button.addEventListener("click", () => setZoom(canvas.scale + (button.dataset.zoom === "in" ? 0.1 : -0.1))));

elements.viewport.addEventListener("wheel", (event) => {
	event.preventDefault();
	const bounds = elements.viewport.getBoundingClientRect();
	setZoom(canvas.scale * (event.deltaY < 0 ? 1.08 : 0.92), event.clientX - bounds.left, event.clientY - bounds.top);
}, { passive: false });

elements.viewport.addEventListener("pointerdown", (event) => {
	if (event.target.closest(".workflow-node")) return;
	canvas.dragging = true;
	canvas.startX = event.clientX - canvas.x;
	canvas.startY = event.clientY - canvas.y;
	elements.viewport.classList.add("dragging");
	elements.viewport.setPointerCapture(event.pointerId);
});

elements.viewport.addEventListener("pointermove", (event) => {
	if (!canvas.dragging) return;
	canvas.x = event.clientX - canvas.startX;
	canvas.y = event.clientY - canvas.startY;
	updateScene();
});

elements.viewport.addEventListener("pointerup", () => { canvas.dragging = false; elements.viewport.classList.remove("dragging"); });

elements.search.addEventListener("input", () => {
	const query = elements.search.value.trim().toLowerCase();
	document.querySelectorAll(".workflow-node").forEach((element) => {
		const node = nodes.find((item) => item.id === element.dataset.nodeId);
		element.classList.toggle("search-muted", Boolean(query) && !`${node.title} ${node.type} ${node.owner}`.toLowerCase().includes(query));
	});
});

elements.search.addEventListener("keydown", (event) => {
	if (event.key !== "Enter") return;
	const match = nodes.find((node) => node.title.toLowerCase().includes(elements.search.value.trim().toLowerCase()));
	if (match) selectNode(match.id);
});

document.addEventListener("keydown", (event) => {
	if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); elements.search.focus(); }
	if (event.key === "Escape") { closeDetails(); toggleAppearance(false); elements.search.blur(); }
});

elements.appearanceButton.addEventListener("click", () => toggleAppearance());
document.querySelector("#close-appearance").addEventListener("click", () => toggleAppearance(false));
document.querySelectorAll(".swatch").forEach((swatch) => swatch.addEventListener("click", () => applyAccent(swatch.dataset.accent)));
document.querySelectorAll(".background-choice").forEach((choice) => choice.addEventListener("click", () => applyBackground(choice.dataset.background)));

document.querySelector("#background-upload").addEventListener("change", (event) => {
	const file = event.target.files[0];
	if (!file) return;
	if (file.size > 2 * 1024 * 1024) { showToast("Choose an image smaller than 2 MB"); return; }
	const reader = new FileReader();
	reader.addEventListener("load", () => { applyBackground(`url("${reader.result}")`); showToast("Background updated"); });
	reader.readAsDataURL(file);
});

document.querySelector("#reset-appearance").addEventListener("click", () => {
	localStorage.removeItem("comands-accent");
	localStorage.removeItem("comands-background");
	applyAccent("#f59e0b", false);
	applyBackground("room", false);
	showToast("Appearance reset");
});

elements.runButton.addEventListener("click", () => {
	if (elements.runButton.classList.contains("running")) return;
	elements.runButton.classList.add("running");
	elements.runButton.querySelector("i").className = "bi bi-arrow-repeat";
	elements.runButton.querySelector("span").textContent = "Running";
	elements.footerStatus.textContent = "Workflow running";
	window.setTimeout(() => {
		elements.runButton.classList.remove("running");
		elements.runButton.querySelector("i").className = "bi bi-play-fill";
		elements.runButton.querySelector("span").textContent = "Run workflow";
		elements.footerStatus.textContent = "Build completed";
		showToast("Workflow validation completed");
	}, 1800);
});

elements.detailsContent.addEventListener("click", (event) => {
	if (event.target.closest("[data-documentation]")) showToast("Documentation module is ready to connect");
});

document.querySelectorAll("button.nav-button:not(.active)").forEach((button) => button.addEventListener("click", () => showToast(`${button.getAttribute("aria-label")} is reserved for a future module`)));

const savedAccent = localStorage.getItem("comands-accent");
const savedBackground = localStorage.getItem("comands-background");
if (savedAccent && accentRgb[savedAccent]) applyAccent(savedAccent, false);
if (savedBackground) applyBackground(savedBackground, false);

window.addEventListener("resize", fitCanvas);
window.addEventListener("load", fitCanvas);
fitCanvas();
