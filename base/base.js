(() => {
	const root = document.querySelector("#dashboard-root");
	if (!root) throw new Error("Base dashboard requires #dashboard-root");

	const settings = {
		pageId: document.body.dataset.pageId || "base",
		title: document.body.dataset.pageTitle || "Dashboard",
		eyebrow: document.body.dataset.pageEyebrow || "Workspace",
		subtitle: document.body.dataset.pageSubtitle || "",
		status: document.body.dataset.footerStatus || "Ready",
		profile: document.body.dataset.profileInitials || "MC"
	};

	const navigation = [
		{ id: "base", label: "Base", icon: "layout-text-window", href: "../base/base.html" },
		{ id: "panel1", label: "Panel 1", icon: "grid-1x2", href: "../panel/panel1.html" },
		{ id: "panel2", label: "Panel 2", icon: "columns-gap", href: "../panel/panel2.html" },
		{ id: "workflow", label: "Workflow", icon: "diagram-3", href: "../home.html" }
	];

	const navMarkup = navigation.map((item) => `<a class="base-nav-link${item.id === settings.pageId ? " active" : ""}" href="${item.href}" aria-label="${item.label}" data-tooltip="${item.label}"${item.id === settings.pageId ? ' aria-current="page"' : ""}><i class="bi bi-${item.icon}" aria-hidden="true"></i></a>`).join("");

	root.innerHTML = `
		<div class="dashboard-shell">
			<header class="base-topbar glass-panel">
				<a class="base-brand" href="../home.html" aria-label="ComANDs home"><span class="base-brand-mark"><i class="bi bi-command" aria-hidden="true"></i></span><span>ComANDs</span></a>
				<label class="base-search" for="base-search"><i class="bi bi-search" aria-hidden="true"></i><input id="base-search" type="search" placeholder="Search this panel" autocomplete="off"><kbd>⌘ K</kbd></label>
				<div class="base-header-actions">
					<button class="base-icon-button" id="base-appearance-button" type="button" aria-label="Customize appearance" aria-expanded="false"><i class="bi bi-sliders2" aria-hidden="true"></i></button>
					<button class="base-icon-button base-notifications" type="button" aria-label="Notifications" data-base-placeholder="Notifications"><i class="bi bi-bell" aria-hidden="true"></i><span class="base-notification-dot"></span></button>
					<button class="base-profile" type="button" aria-label="Open profile" data-base-placeholder="Profile">${settings.profile}</button>
				</div>
			</header>

			<nav class="base-nav glass-panel" aria-label="Dashboard navigation"><div class="base-nav-items">${navMarkup}</div><a class="base-nav-link" href="../home.html" aria-label="Exit dashboard" data-tooltip="Exit dashboard"><i class="bi bi-box-arrow-left" aria-hidden="true"></i></a></nav>

			<main class="base-main">
				<section class="base-panel glass-panel" aria-labelledby="base-page-title">
					<header class="base-titlebar">
						<div class="base-title-copy"><div class="base-eyebrow"><span class="base-live-dot"></span>${settings.eyebrow}</div><h1 id="base-page-title">${settings.title}</h1><p>${settings.subtitle}</p></div>
						<div class="base-title-actions" id="panel-title-actions"></div>
					</header>
					<div class="base-panel-content" id="panel-content" tabindex="-1" aria-label="${settings.title} content"></div>
				</section>
			</main>

			<footer class="base-footer glass-panel"><div class="base-footer-group"><div class="base-footer-item"><i class="bi bi-layout-text-window"></i><strong>${settings.title}</strong></div><div class="base-footer-item"><i class="bi bi-shield-check"></i><span>Base shell</span></div></div><div class="base-footer-item base-footer-status"><span></span><strong id="base-footer-status">${settings.status}</strong></div></footer>
		</div>

		<aside class="base-popover glass-panel" id="base-appearance" aria-hidden="true"><div class="base-popover-header"><strong>Appearance</strong><button class="base-icon-button" id="base-close-appearance" type="button" aria-label="Close appearance"><i class="bi bi-x-lg"></i></button></div><div class="base-swatches"><button class="base-swatch active" type="button" data-accent="#f59e0b" data-rgb="245, 158, 11" style="--swatch:#f59e0b" aria-label="Amber"></button><button class="base-swatch" type="button" data-accent="#27c499" data-rgb="39, 196, 153" style="--swatch:#27c499" aria-label="Emerald"></button><button class="base-swatch" type="button" data-accent="#ef6a72" data-rgb="239, 106, 114" style="--swatch:#ef6a72" aria-label="Coral"></button><button class="base-swatch" type="button" data-accent="#70a7ff" data-rgb="112, 167, 255" style="--swatch:#70a7ff" aria-label="Blue"></button></div></aside>
		<div class="base-toast" id="base-toast" role="status" aria-live="polite"></div>`;

	const appearance = document.querySelector("#base-appearance");
	const appearanceButton = document.querySelector("#base-appearance-button");
	const search = document.querySelector("#base-search");
	const toast = document.querySelector("#base-toast");
	let toastTimer;

	function toggleAppearance(open = !appearance.classList.contains("open")) {
		appearance.classList.toggle("open", open);
		appearance.setAttribute("aria-hidden", String(!open));
		appearanceButton.setAttribute("aria-expanded", String(open));
	}

	function showToast(message) {
		window.clearTimeout(toastTimer);
		toast.textContent = message;
		toast.classList.add("show");
		toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2200);
	}

	function applyAccent(accent, rgb, persist = true) {
		document.documentElement.style.setProperty("--accent", accent);
		document.documentElement.style.setProperty("--accent-rgb", rgb);
		document.querySelectorAll(".base-swatch").forEach((swatch) => swatch.classList.toggle("active", swatch.dataset.accent === accent));
		if (persist) localStorage.setItem("comands-base-accent", JSON.stringify({ accent, rgb }));
	}

	appearanceButton.addEventListener("click", () => toggleAppearance());
	document.querySelector("#base-close-appearance").addEventListener("click", () => toggleAppearance(false));
	document.querySelectorAll(".base-swatch").forEach((swatch) => swatch.addEventListener("click", () => applyAccent(swatch.dataset.accent, swatch.dataset.rgb)));
	document.querySelectorAll("[data-base-placeholder]").forEach((button) => button.addEventListener("click", () => showToast(`${button.dataset.basePlaceholder} is ready for panel integration`)));

	search.addEventListener("input", () => window.dispatchEvent(new CustomEvent("base:search", { detail: { query: search.value } })));
	document.addEventListener("keydown", (event) => {
		if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); search.focus(); }
		if (event.key === "Escape") { toggleAppearance(false); search.blur(); }
	});

	try {
		const savedAccent = JSON.parse(localStorage.getItem("comands-base-accent"));
		if (savedAccent?.accent && savedAccent?.rgb) applyAccent(savedAccent.accent, savedAccent.rgb, false);
	} catch {}

	window.BaseDashboard = {
		content: document.querySelector("#panel-content"),
		titleActions: document.querySelector("#panel-title-actions"),
		showToast,
		setStatus(message) { document.querySelector("#base-footer-status").textContent = message; },
		setTitle(title, subtitle = settings.subtitle) { document.querySelector("#base-page-title").textContent = title; document.querySelector(".base-titlebar p").textContent = subtitle; }
	};

	window.dispatchEvent(new CustomEvent("base:ready", { detail: window.BaseDashboard }));
})();
