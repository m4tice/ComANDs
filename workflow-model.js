const WorkflowStore = (() => {
	const TEMPLATE_KEY = "comands-node-templates-v1";
	const WORKFLOW_KEY = "comands-designer-workflow-v1";
	const LAYOUT_KEY = "comands-designer-layout-v1";

	const defaultTemplates = [
		{ id: "artifact-dbc", type: "artifact", name: "DBC", description: "CAN database definition.", fileTypes: [".dbc"], metadata: { owner: "ComStack" } },
		{ id: "artifact-ecuc", type: "artifact", name: "ECUC", description: "Electronic control unit configuration model.", fileTypes: [".arxml"], metadata: { owner: "Configuration" } },
		{ id: "artifact-hex", type: "artifact", name: "HEX/A2L", description: "Build and calibration outputs.", fileTypes: [".hex", ".a2l"], metadata: { owner: "Build" } },
		{ id: "artifact-docs", type: "artifact", name: "Documentation", description: "Generated technical documentation.", fileTypes: [".html", ".pdf"], metadata: { owner: "Generation" } },
		{ id: "tool-importer", type: "tool", name: "Generic Importer", description: "Imports network data into the configuration model.", accepts: ["DBC"], produces: ["ECUC"], metadata: { owner: "ComStack" } },
		{ id: "tool-abacus", type: "tool", name: "ABACUS", description: "Generates code and documentation from ECUC.", accepts: ["ECUC"], produces: ["Documentation"], metadata: { owner: "Generation" } },
		{ id: "tool-build", type: "tool", name: "Build", description: "Builds generated sources into calibration artifacts.", accepts: ["ECUC"], produces: ["HEX/A2L"], metadata: { owner: "Build System" } }
	];

	const defaultWorkflow = {
		workflowName: "Engineering Workflow",
		version: "1.0",
		nodes: [
			{ id: "node-dbc", templateId: "artifact-dbc", type: "artifact", name: "DBC", description: "CAN database definition.", fileTypes: [".dbc"], metadata: { owner: "ComStack" } },
			{ id: "node-importer", templateId: "tool-importer", type: "tool", name: "Generic Importer", description: "Imports network data into the configuration model.", accepts: ["DBC"], produces: ["ECUC"], metadata: { owner: "ComStack" } },
			{ id: "node-ecuc", templateId: "artifact-ecuc", type: "artifact", name: "ECUC", description: "Electronic control unit configuration model.", fileTypes: [".arxml"], metadata: { owner: "Configuration" } },
			{ id: "node-build", templateId: "tool-build", type: "tool", name: "Build", description: "Builds generated sources into calibration artifacts.", accepts: ["ECUC"], produces: ["HEX/A2L"], metadata: { owner: "Build System" } },
			{ id: "node-hex", templateId: "artifact-hex", type: "artifact", name: "HEX/A2L", description: "Build and calibration outputs.", fileTypes: [".hex", ".a2l"], metadata: { owner: "Build" } }
		]
	};

	function clone(value) { return JSON.parse(JSON.stringify(value)); }
	function read(key, fallback) {
		try { return JSON.parse(localStorage.getItem(key)) || clone(fallback); }
		catch { return clone(fallback); }
	}
	function write(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
	function normalizeList(value) {
		return (Array.isArray(value) ? value : String(value || "").split(",")).map((item) => String(item).trim()).filter(Boolean);
	}
	function createId(prefix) { return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`; }
	function semanticNode(template) {
		const base = { id: createId("node"), templateId: template.id, type: template.type, name: template.name, description: template.description || "", metadata: clone(template.metadata || {}) };
		if (template.type === "artifact") base.fileTypes = normalizeList(template.fileTypes);
		else { base.accepts = normalizeList(template.accepts); base.produces = normalizeList(template.produces); }
		return base;
	}
	function deriveRelationships(workflow) {
		const artifacts = workflow.nodes.filter((node) => node.type === "artifact");
		const tools = workflow.nodes.filter((node) => node.type === "tool");
		const edges = [];
		const same = (left, right) => left.trim().toLowerCase() === right.trim().toLowerCase();
		tools.forEach((tool) => {
			artifacts.forEach((artifact) => {
				if ((tool.accepts || []).some((name) => same(name, artifact.name))) edges.push({ id: `${artifact.id}-${tool.id}`, source: artifact.id, target: tool.id, label: artifact.name });
				if ((tool.produces || []).some((name) => same(name, artifact.name))) edges.push({ id: `${tool.id}-${artifact.id}`, source: tool.id, target: artifact.id, label: artifact.name });
			});
		});
		return edges;
	}
	function sanitizeWorkflow(value) {
		if (!value || !Array.isArray(value.nodes)) throw new Error("Workflow JSON must contain a nodes array");
		const workflow = { workflowName: String(value.workflowName || "Imported Workflow"), version: String(value.version || "1.0"), nodes: [] };
		workflow.nodes = value.nodes.map((node) => {
			if (!node.id || !["artifact", "tool"].includes(node.type) || !node.name) throw new Error("Each node needs an id, name, and artifact/tool type");
			const clean = { id: String(node.id), templateId: node.templateId ? String(node.templateId) : undefined, type: node.type, name: String(node.name), description: String(node.description || ""), metadata: typeof node.metadata === "object" && node.metadata ? clone(node.metadata) : {} };
			if (node.type === "artifact") clean.fileTypes = normalizeList(node.fileTypes);
			else { clean.accepts = normalizeList(node.accepts); clean.produces = normalizeList(node.produces); }
			return clean;
		});
		return workflow;
	}

	return {
		getTemplates: () => read(TEMPLATE_KEY, defaultTemplates),
		saveTemplates: (templates) => write(TEMPLATE_KEY, templates),
		resetTemplates: () => { localStorage.removeItem(TEMPLATE_KEY); return clone(defaultTemplates); },
		getWorkflow: () => read(WORKFLOW_KEY, defaultWorkflow),
		saveWorkflow: (workflow) => write(WORKFLOW_KEY, sanitizeWorkflow(workflow)),
		getLayout: () => read(LAYOUT_KEY, {}),
		saveLayout: (layout) => write(LAYOUT_KEY, layout),
		createId,
		semanticNode,
		deriveRelationships,
		sanitizeWorkflow,
		clone
	};
})();