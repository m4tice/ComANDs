# ComANDs Software Design

## 1. Document Purpose

This document is the implementation handbook for the ComANDs workflow visualization frontend. It explains how the application is assembled, where each component is defined, how components interact, which settings control them, and what a developer must update when changing behavior or appearance.

Use this document when:

- Fixing a visual or interaction defect.
- Adding, removing, or moving a workflow node.
- Changing layout dimensions or responsive behavior.
- Connecting placeholder actions to real application services.
- Adding an accent, background, navigation module, or detail field.
- Investigating which file owns a specific behavior.

Design requirements and visual acceptance criteria remain in `docs/requirements/requirement_official_design.md`. This document focuses on software structure and implementation.

## 2. System Overview

ComANDs is a static, frontend-only web application. It has no framework, package manager, build step, backend, router, or database.

```mermaid
flowchart LR
    HTML[home.html\nStructure and SVG paths]
    CSS[style.css\nLayout and visual states]
    JS[script.js\nData and interactions]
    Assets[assets/\nBackgrounds and references]
    Browser[Browser DOM]
    Storage[localStorage]

    HTML --> Browser
    CSS --> Browser
    JS --> Browser
    Assets --> CSS
    Browser <--> Storage
```

The three implementation files have strict ownership boundaries:

| File | Owns | Does not own |
|---|---|---|
| `home.html` | Semantic shell, static controls, SVG connections, empty dynamic containers | Node data, interaction logic, detailed visual styling |
| `style.css` | Design tokens, dimensions, layout, responsive behavior, component states, animation | Workflow data and event behavior |
| `script.js` | Node data, rendered node/details markup, canvas state, events, persistence, simulated execution | Static SVG path definitions and primary page layout |

## 3. Project Structure

```text
ComANDs/
├── home.html
├── style.css
├── script.js
├── assets/
│   ├── comands/
│   │   └── comands_byd.png
│   ├── design/
│   │   ├── glassmorphism_01.png
│   │   └── glassmorphism_02.png
│   └── feedbacks/
│       └── feedbacks_01.png
└── docs/
    ├── software_design.md
    └── requirements/
        ├── requirement_design.md
        ├── requirement_general.md
        └── requirement_official_design.md
```

### File roles

- `assets/comands/comands_byd.png`: source workflow diagram used to verify workflow meaning and connections.
- `assets/design/glassmorphism_01.png`: default Studio background used by CSS and JavaScript.
- `assets/design/glassmorphism_02.png`: original visual design reference.
- `assets/feedbacks/feedbacks_01.png`: visual feedback reference for workflow readability.

## 4. Setup And Runtime

### 4.1 Prerequisites

A current version of Chrome, Edge, Firefox, or Safari is sufficient. Python is optional and is used only to serve files locally.

The application uses these browser capabilities:

- CSS Grid, Flexbox, custom properties, and backdrop filters.
- ES6 JavaScript, template strings, and arrow functions.
- Pointer Events and `setPointerCapture`.
- `FileReader` for custom backgrounds.
- `localStorage` for appearance persistence.
- SVG paths and markers.

### 4.2 External resources

`home.html` loads two external resources:

- Manrope from Google Fonts.
- Bootstrap Icons 1.11.3 from jsDelivr.

An internet connection is required for these resources. If the app must work offline, download both resources into `assets/` and replace their `<link>` URLs.

Bootstrap itself is not used and must not be added. Only Bootstrap Icons are permitted by the design requirements.

### 4.3 Start the application

From the project root:

```bash
python3 -m http.server 4173
```

Open:

```text
http://localhost:4173/home.html
```

The app can also be opened directly as a local HTML file, but an HTTP server gives browser behavior closer to deployment and avoids local-file restrictions.

### 4.4 No installation or build

There is no `package.json`, dependency installation, compilation, or generated output. Changes to HTML, CSS, and JavaScript are visible after browser reload.

## 5. Application Lifecycle

`home.html` loads `script.js` at the end of `<body>`, so all required DOM elements exist before JavaScript runs.

Initialization occurs in this order:

1. JavaScript creates static configuration and state objects.
2. `renderNodes()` creates all workflow-node buttons.
3. Event listeners are registered.
4. Saved accent and background values are restored from `localStorage`.
5. `fitCanvas()` sizes and centers the workflow.
6. `fitCanvas()` runs again on the browser `load` event after external resources finish loading.

Do not move `<script src="script.js">` into `<head>` unless it is given `defer`; otherwise the `elements` map will contain `null` references.

## 6. Global Configuration And State

### 6.1 CSS sizing configuration

All resize-sensitive settings for the topbar, workflow heading, Run button, and canvas toolbar are grouped at the beginning of `style.css` under `:root`.

Primary desktop controls:

| Variable | Purpose | Current value |
|---|---|---:|
| `--topbar-height` | Topbar grid-row height | `44px` |
| `--workflow-panel-padding` | Inner workflow-panel padding | `12px` |
| `--workflow-heading-height` | Minimum workflow-heading height | `68px` |
| `--workflow-title-size` | Workflow title text | `18px` |
| `--run-button-height` | Run action height | `30px` |
| `--canvas-control-size` | Fit/reset and zoom-container height | `32px` |

Primary mobile controls:

| Variable | Purpose | Current value |
|---|---|---:|
| `--mobile-topbar-height` | Mobile topbar grid-row height | `52px` |
| `--mobile-workflow-panel-padding` | Mobile workflow-panel padding | `14px` |
| `--mobile-workflow-heading-height` | Mobile heading height | `72px` |
| `--mobile-workflow-title-size` | Mobile title size | `18px` |
| `--mobile-run-button-width` | Icon-only Run button width | `40px` |

Toolbar positioning is derived automatically:

```css
--canvas-toolbar-top: calc(
    var(--workflow-panel-padding) +
    var(--workflow-heading-height) +
    var(--canvas-toolbar-clearance)
);
```

When adding another dimension that affects these regions, define a new custom property in the top sizing block and reference it from the component selector. Do not reintroduce scattered literals.

### 6.2 CSS design tokens

| Variable | Purpose |
|---|---|
| `--accent` | Current interactive accent color |
| `--accent-rgb` | RGB channels used in translucent accent colors |
| `--text` | Primary text |
| `--muted` | Secondary text |
| `--dim` | Tertiary labels and hints |
| `--glass` | Main translucent panel background |
| `--glass-strong` | Stronger popover/toast background |
| `--glass-soft` | Low-emphasis inner surface |
| `--border` | Standard glass border |
| `--border-bright` | Higher-emphasis border |
| `--shadow` | Shared panel shadow |
| `--radius` | Shared major-container radius |
| `--background-image` | Current page background image or CSS image expression |

### 6.3 JavaScript configuration

| Name | Purpose | Current value |
|---|---|---|
| `nodes` | Workflow node records | 19 objects |
| `accentRgb` | Hex-to-RGB mapping for supported accents | Four colors |
| `sceneSize` | Logical canvas dimensions | `1500 × 760` |
| `canvas` | Mutable zoom/pan/drag state | Scale and coordinates |
| `elements` | Cached DOM references | 13 required elements |
| `selectedNodeId` | Current selected node ID | `null` initially |
| `toastTimer` | Active toast timeout | Undefined initially |

### 6.4 Persistent settings

| Storage key | Value | Writer | Reader |
|---|---|---|---|
| `comands-accent` | Supported accent hex string | `applyAccent()` | Startup restoration |
| `comands-background` | CSS image expression or data URL | `applyBackground()` | Startup restoration |

Reset Appearance removes both keys.

## 7. Component Catalog

Each component below lists its purpose, ownership, interactions, relationships, settings, and common modification procedure.

### 7.1 Application Shell

**Name:** Application Shell  
**Purpose:** Defines the full-screen page grid and allocates space to header, navigation, workspace, and footer.

**HTML:** `.app-shell` in `home.html`  
**CSS:** `.app-shell`; mobile override inside `@media (max-width: 760px)`  
**JavaScript:** None

**CSS variables:**

- `--topbar-height`
- `--mobile-topbar-height`
- `--mobile-nav-row-height`
- `--mobile-workspace-min-height`
- `--mobile-workspace-height-offset`

**Relationships:**

- Parent of `.topbar`, `.side-nav`, `.workspace`, and `.statusbar`.
- Desktop uses named CSS grid areas.
- Mobile changes to a single-column header/workspace/navigation layout and removes the footer from display.

**Settings:**

- Desktop grid columns and footer height are in `.app-shell`.
- Topbar height comes from `--topbar-height`.
- Mobile row sizes use `--mobile-*` variables.

**How to change:**

- Change topbar size through `--topbar-height`.
- Change mobile topbar through `--mobile-topbar-height`.
- If changing grid areas, update both `grid-template-areas` and each child's `grid-area`.
- Validate at 1440×900, 1050 px width, 760 px width, and 390×844.

### 7.2 Glass Surface Primitive

**Name:** Glass Panel  
**Purpose:** Applies the shared glassmorphism surface to major containers.

**HTML:** Reusable class `.glass-panel`  
**CSS:** `.glass-panel` and root glass tokens  
**JavaScript:** None

**CSS variables:**

- `--glass`
- `--border`
- `--shadow`

Containers using this primitive also inherit `--radius` in their own selectors.

**Used by:** Topbar, navigation rail, workflow panel, details panel, statusbar, and appearance popover.

**How to change:** Update `--glass`, `--border`, `--shadow`, or `.glass-panel`. Check text contrast and browser support for `backdrop-filter`.

### 7.3 Topbar

**Name:** Topbar  
**Purpose:** Hosts global identity, search, personalization, notification, and profile controls.

**HTML:** `header.topbar`  
**CSS:** `.topbar` and topbar variables in `:root`  
**JavaScript:** Child controls only

**CSS variables:**

- `--topbar-height`
- `--topbar-horizontal-padding`
- `--topbar-side-column-min`
- `--topbar-search-column-min`
- `--topbar-search-column-max`
- `--radius`
- `--mobile-topbar-height` for mobile

**Children:** Brand, Workflow Search, Appearance Trigger, Notifications, Profile.

**Relationships:** Occupies the `header` grid area. On mobile it becomes a two-column brand/actions layout; search, brand text, and notifications are hidden.

**How to resize:** Change variables at the top of `style.css`, especially `--topbar-height`, then adjust child variables only if their content no longer fits.

### 7.4 Brand

**Name:** ComANDs Brand  
**Purpose:** Identifies the application and provides a nominal home action.

**HTML:** `a.brand`, `.brand-mark`  
**CSS:** `.brand`, `.brand-mark`  
**JavaScript:** None

**CSS variables:**

- `--brand-font-size`
- `--brand-mark-size`
- `--brand-gap`
- `--text`
- `--accent`
- `--accent-rgb`

**Interaction:** `href="#"` changes the URL fragment but does not navigate to another page.

**Settings:** `--brand-font-size`, `--brand-mark-size`, and `--brand-gap`.

**How to change:**

- Change visible name in the second `<span>`.
- Change icon by replacing `bi-command` with another Bootstrap Icon.
- For real routing, replace `href="#"` with the target route or add a router-aware handler.

### 7.5 Workflow Search

**Name:** Workflow Search  
**Purpose:** Highlights matching workflow nodes without changing graph geometry.

**HTML:** `.search-box`, `#workflow-search`, and `<kbd>`  
**CSS:** `.search-box`, focus-within state, input styles, `kbd`, `.workflow-node.search-muted`  
**JavaScript:** `elements.search`; `input`, `keydown`, and document keyboard listeners

**CSS variables:**

- `--search-height`
- `--search-gap`
- `--search-horizontal-padding`
- `--search-font-size`
- `--search-shortcut-font-size`
- `--search-shortcut-padding-block`
- `--search-shortcut-padding-inline`
- `--text`
- `--muted`
- `--dim`
- `--border`
- `--glass-soft`
- `--accent-rgb`

**Interactions:**

- Typing compares the query against each node's title, type, and owner.
- Nonmatches receive `.search-muted` and fade to 18% opacity.
- Enter selects the first node whose title contains the query.
- Command+K or Control+K focuses the input.
- Escape removes focus and closes open panels.

**Relationships:** Depends on the `nodes` array and generated `[data-node-id]` buttons.

**Settings:** Search control variables in `:root`; matching code in the search `input` listener.

**How to change:**

- Add searchable fields by extending the template string in the `input` listener.
- Change selection behavior in the search `keydown` listener.
- If changing `#workflow-search`, update the HTML label's `for` attribute and `elements.search` selector.

### 7.6 Header Actions

**Name:** Header Actions Group  
**Purpose:** Aligns global icon controls on the right side of the topbar.

**HTML:** `.header-actions`  
**CSS:** `.header-actions`, `.icon-button`  
**JavaScript:** Individual child controls

**CSS variables:**

- `--header-icon-size`
- `--header-actions-gap`
- `--muted`
- `--text`
- `--border`
- `--glass-soft`

**Settings:** `--header-icon-size`, `--header-actions-gap`, and related notification/profile variables.

### 7.7 Appearance Trigger

**Name:** Appearance Trigger  
**Purpose:** Opens and closes personalization settings.

**HTML:** `#appearance-button`  
**CSS:** `.icon-button`  
**JavaScript:** `elements.appearanceButton`, `toggleAppearance()`

**CSS variables:**

- `--header-icon-size`
- `--muted`
- `--text`
- `--border`
- `--glass-soft`

**State contract:**

- Popover visibility uses `.open` on `#appearance-popover`.
- Trigger accessibility state uses `aria-expanded`.
- Popover accessibility state uses `aria-hidden`.

**How to change:** Keep `toggleAppearance()` as the single state transition so class and ARIA state remain synchronized.

### 7.8 Notification Control

**Name:** Notifications  
**Purpose:** Reserves a global notification affordance and displays an unread indicator.

**HTML:** `.notification-button`, `.notification-dot`  
**CSS:** Corresponding selectors and `--notification-*` variables  
**JavaScript:** None

**CSS variables:**

- `--header-icon-size`
- `--notification-dot-size`
- `--notification-dot-offset`
- `--accent`
- `--muted`

**Current status:** Placeholder. It has no click behavior.

**How to implement:** Add a panel or route, register a listener, and make the dot conditional on actual unread state. It is hidden on mobile.

### 7.9 Profile Control

**Name:** Profile  
**Purpose:** Reserves user-account access and shows user initials.

**HTML:** `.profile-button`  
**CSS:** `.profile-button` and `--profile-*` variables  
**JavaScript:** None

**CSS variables:**

- `--profile-size`
- `--profile-left-margin`
- `--profile-font-size`
- `--border-bright`

**Current status:** Placeholder.

**How to implement:** Replace hard-coded `MC`, add an account menu, and expose expanded state through ARIA when the menu exists.

### 7.10 Primary Navigation

**Name:** Navigation Rail  
**Purpose:** Provides access points for application modules.

**HTML:** `nav.side-nav`, `.nav-items`, `.nav-button`  
**CSS:** `.side-nav`, `.nav-items`, `.nav-button`, hover, active, and tooltip states  
**JavaScript:** Listener on `.nav-button:not(.active)`

**CSS variables:**

- `--muted`
- `--text`
- `--accent`
- `--accent-rgb`
- `--glass-strong`
- `--border`

Navigation dimensions are currently defined directly in `.side-nav`, `.nav-items`, and `.nav-button`, not as root variables.

**Items:** Workflow, Dashboard, Marketplace, Documents, Settings, and Sign out.

**Interactions:**

- Workflow is statically active.
- Other buttons show a future-module toast.
- Desktop hover uses `data-tooltip` through `.nav-button::after`.
- Mobile converts the rail to a bottom horizontal pill and hides Sign out and tooltips.

**How to add an item:**

1. Add a button with `aria-label`, `data-tooltip`, and a Bootstrap Icon.
2. Decide whether it is a real route or placeholder.
3. Update JavaScript if it should not receive the generic placeholder toast.
4. Check horizontal mobile capacity.

### 7.11 Workspace

**Name:** Workspace  
**Purpose:** Coordinates the workflow panel and contextual details panel.

**HTML:** `#workspace.workspace`  
**CSS:** `.workspace`, `.workspace.details-open`  
**JavaScript:** `selectNode()` and `closeDetails()` toggle `.details-open`

**CSS variables:**

- None dedicated

Column widths, gaps, and transition duration are currently defined directly in `.workspace`; child panels use shared surface variables.

**States:**

- Closed: workflow gets all available width; details column is zero width.
- Open: workflow shares width with `minmax(300px, 26vw)` details panel.
- Tablet: details panel is fixed to 300 px.
- Mobile: details overlays the workspace instead of shrinking the workflow.

**Relationships:** Details state triggers `fitCanvas()` after 290 ms so the scene refits after the 280 ms CSS transition.

**Pitfall:** If changing the CSS transition duration, update the JavaScript refit delay or replace the timeout with a `transitionend` listener.

### 7.12 Workflow Panel

**Name:** Workflow Panel  
**Purpose:** Main engineering work surface containing heading, controls, and canvas.

**HTML:** `section.workflow-panel`  
**CSS:** `.workflow-panel` and `--workflow-panel-padding`  
**JavaScript:** Child controls and canvas

**CSS variables:**

- `--workflow-panel-padding`
- `--mobile-workflow-panel-padding`
- `--radius`
- `--glass` inherited from `.glass-panel`
- `--border` inherited from `.glass-panel`
- `--shadow` inherited from `.glass-panel`

**Relationships:** Dominant workspace child. Its padding participates in the derived canvas-toolbar position.

### 7.13 Workflow Heading

**Name:** Workflow Heading  
**Purpose:** Identifies the workflow and displays validation and execution controls.

**HTML:** `.workflow-heading`, `.eyebrow`, `.live-dot`, `.title-row`, `#workflow-title`, `.status-badge`  
**CSS:** Corresponding selectors and `--workflow-*` variables  
**JavaScript:** Run button only

**CSS variables:**

- `--workflow-heading-height`
- `--workflow-heading-gap`
- `--workflow-eyebrow-size`
- `--workflow-eyebrow-gap`
- `--workflow-eyebrow-bottom-margin`
- `--workflow-eyebrow-letter-spacing`
- `--workflow-live-dot-size`
- `--workflow-title-row-gap`
- `--workflow-title-size`
- `--workflow-title-line-height`
- `--workflow-subtitle-size`
- `--workflow-subtitle-top-margin`
- `--workflow-badge-height`
- `--workflow-badge-font-size`
- `--workflow-badge-horizontal-padding`
- `--mobile-workflow-heading-height`
- `--mobile-workflow-title-size`
- `--text`
- `--muted`
- `--accent`
- `--accent-rgb`

**Content:** Engineering workflow label, Workflow BYD title, Validated status, pipeline description, Run workflow.

**How to change:**

- Edit text directly in `home.html`.
- Resize through the root variables.
- Do not manually reposition the toolbar; its top position is derived from heading height and panel padding.

### 7.14 Run Workflow

**Name:** Run Workflow Action  
**Purpose:** Demonstrates execution-state feedback until a backend is connected.

**HTML:** `#run-workflow.run-button`  
**CSS:** `.run-button`, hover, `.running`, and `@keyframes spin`  
**JavaScript:** Run-button click listener

**CSS variables:**

- `--run-button-height`
- `--run-button-font-size`
- `--run-button-horizontal-padding`
- `--run-button-content-gap`
- `--mobile-run-button-width`
- `--accent`
- `--accent-rgb`

**Interaction sequence:**

1. Ignore click if `.running` already exists.
2. Add `.running`.
3. Replace play icon with `bi-arrow-repeat`.
4. Change text to `Running`.
5. Set footer text to `Workflow running`.
6. Wait 1800 ms.
7. Restore idle icon/text.
8. Set footer text to `Build completed`.
9. Show completion toast.

**Mobile:** Text is hidden and button becomes icon-only.

**How to connect a backend:** Replace the timeout with an asynchronous service call. Preserve disabled/re-entrance protection, visible running state, success state, and add an error state.

### 7.15 Canvas Toolbar

**Name:** Canvas Toolbar  
**Purpose:** Groups zoom, fit, and reset controls over the canvas.

**HTML:** `.canvas-toolbar`  
**CSS:** `.canvas-toolbar`, `.zoom-control`, `.tool-button` and root canvas variables  
**JavaScript:** Zoom, fit, and reset listeners

**CSS variables:**

- `--canvas-toolbar-top`
- `--canvas-toolbar-right`
- `--canvas-toolbar-gap`
- `--canvas-toolbar-clearance`
- `--mobile-canvas-toolbar-clearance`
- `--workflow-panel-padding`
- `--workflow-heading-height`
- `--mobile-workflow-panel-padding`
- `--mobile-workflow-heading-height`

**Positioning:** Derived from panel padding, heading height, and toolbar clearance. Mobile uses corresponding mobile variables.

**How to resize:** Change `--canvas-control-size` and related `--canvas-zoom-*` variables at the top of `style.css`.

### 7.16 Zoom Controls

**Name:** Zoom Out, Zoom Value, Zoom In  
**Purpose:** Changes scene scale while preserving the point under the zoom focus.

**HTML:** `[data-zoom="out"]`, `#zoom-value`, `[data-zoom="in"]`  
**CSS:** `.zoom-control` and descendants  
**JavaScript:** `setZoom()` and data-zoom listeners

**CSS variables:**

- `--canvas-control-size`
- `--canvas-zoom-button-width`
- `--canvas-zoom-button-height`
- `--canvas-zoom-value-width`
- `--canvas-zoom-font-size`
- `--muted`
- `--border`

**Settings:**

- Button increment: `0.1`.
- Minimum scale: `0.35`.
- Maximum scale: `1.5`.
- Wheel multipliers: `1.08` and `0.92`.

**How to change:** Edit limits/factors in `setZoom()` and the listeners. Keep the zoom value generated by `updateScene()` rather than editing it directly.

### 7.17 Fit To View

**Name:** Fit Canvas  
**Purpose:** Scales and centers the complete logical scene inside the visible viewport.

**HTML:** `#fit-canvas`  
**CSS:** `.tool-button`  
**JavaScript:** `fitCanvas()`

**CSS variables:**

- `--canvas-control-size`
- `--muted`
- `--text`
- `--border`
- `--glass-soft`

Fit padding and scale limit are JavaScript constants inside `fitCanvas()`.

**Algorithm:** Uses viewport width/height, 24 px padding, `sceneSize`, and a maximum fitted scale of 1.

**Called by:** Initial script, window load, resize, panel open/close, and explicit Fit button.

**How to change:** Adjust fit padding inside `fitCanvas()`. If changing scene dimensions, update every scene-size owner listed in the Scene component.

### 7.18 Reset Canvas

**Name:** Reset Canvas  
**Purpose:** Restores a predictable manual view.

**HTML:** `#reset-canvas`  
**CSS:** `.tool-button`  
**JavaScript:** Inline listener sets scale to 1 and position to `(20, 20)`, then calls `updateScene()`.

**CSS variables:**

- `--canvas-control-size`
- `--muted`
- `--text`
- `--border`
- `--glass-soft`

Reset scale and position are JavaScript literals in the listener.

**Difference from Fit:** Reset uses 100% scale and does not guarantee the whole graph is visible. Fit calculates a full overview.

### 7.19 Workflow Viewport

**Name:** Interactive Viewport  
**Purpose:** Clips the logical workflow scene and receives mouse, touch, wheel, and focus input.

**HTML:** `#workflow-viewport.workflow-viewport`, `tabindex="0"`  
**CSS:** `.workflow-viewport`, `.workflow-viewport.dragging`  
**JavaScript:** Wheel and pointer listeners

**CSS variables:**

- `--accent` for the shared focus state

The viewport has no dedicated variables. Its border and grid values are fixed in CSS.

**Interactions:**

- Wheel zooms around the pointer location.
- Pointer down on empty space begins panning.
- Pointer movement updates scene translation.
- Pointer up ends panning.
- Pointer down on a node is ignored by pan logic so node selection wins.

**Pitfalls:** There is no keyboard pan/zoom implementation and no `pointercancel` or `lostpointercapture` handler. Add these if interaction robustness becomes a priority.

### 7.20 Workflow Scene

**Name:** Logical Scene  
**Purpose:** Holds nodes, paths, labels, and notes in one coordinate system.

**HTML:** `#workflow-scene.workflow-scene`  
**CSS:** Fixed `1500 × 760`, transform origin `(0,0)`  
**JavaScript:** `sceneSize`, `canvas`, and `updateScene()`

**CSS variables:**

- None

Logical width and height are intentionally synchronized literals across CSS, JavaScript, and the SVG `viewBox`.

**Transform:**

```text
translate(canvas.x, canvas.y) scale(canvas.scale)
```

**How to resize the logical scene:** Update all three locations together:

1. `sceneSize` in `script.js`.
2. `.workflow-scene` width and height in `style.css`.
3. SVG `viewBox` in `home.html`.

Then verify node and path bounds and run Fit to view.

### 7.21 Connection Layer

**Name:** Workflow Connections  
**Purpose:** Shows directed data/process flow between nodes.

**HTML:** `svg.connections`, `.connection-lines`, individual `<path>` elements, `#arrow` marker  
**CSS:** `.connections`, `.connection-lines path`, accent path cadence, `#arrow path`  
**JavaScript:** None

**CSS variables:**

- `--accent-rgb`

Neutral path and marker colors are currently fixed RGBA values in their selectors.

**Relationship:** Paths share the 1500×760 coordinate system with node `x/y` positions. Path geometry is not generated from node data.

**How to change a connection:**

1. Identify source and target node coordinates in `nodes`.
2. Update or add the SVG path in `home.html`.
3. Update `connected` metadata in relevant node objects.
4. Check arrow direction and alignment at Fit and 100% zoom.

**Pitfall:** Moving a node without changing its SVG paths creates visible misalignment.

### 7.22 Lane Labels

**Name:** Inputs, Development, Generated Lane Labels  
**Purpose:** Provides high-level grouping inside the workflow.

**HTML:** Three `.lane-label` elements with inline `left/top` coordinates  
**CSS:** `.lane-label`, `.lane-label span`  
**JavaScript:** None

**CSS variables:**

- `--dim`
- `--accent`

Positions are inline scene-coordinate values in `home.html`.

**How to change:** Edit text or inline coordinates in `home.html`. Coordinates are scene coordinates and scale with the scene.

### 7.23 Workflow Node Container

**Name:** Node Container  
**Purpose:** Provides a target into which JavaScript renders workflow nodes.

**HTML:** `#workflow-nodes`  
**CSS:** Nodes are styled individually; container has no dedicated layout  
**JavaScript:** `elements.nodeContainer`, `renderNodes()`, delegated click listener

**CSS variables:**

- None on the container

Generated child nodes use the variables listed in Workflow Node.

**Contract:** The ID must exist before `script.js` executes.

### 7.24 Workflow Node

**Name:** Generated Workflow Node  
**Purpose:** Represents one input, model, process, development artifact, or generated artifact.

**HTML:** Generated button `.workflow-node[data-node-id]`  
**CSS:** `.workflow-node`, hover/focus, `.selected`, `.search-muted`, `.process` descendant styling  
**JavaScript:** `nodes`, `renderNodes()`, `selectNode()`

**CSS variables:**

- `--text`
- `--accent`
- `--accent-rgb`

Node width, height, padding, and typography are currently fixed in `.workflow-node`, `.node-icon`, and `.node-title`.

**Generated children:** Input port, icon, title, output port.

**Data contract:**

```js
{
    id,
    title,
    type,
    icon,
    x,
    y,
    description,
    inputs,
    outputs,
    connected,
    owner
}
```

**Type behavior:** Only exact type `Process` receives the `process` class. Every other type receives `file`.

**How to add a node:**

1. Add a complete object to `nodes`.
2. Use a unique stable `id`.
3. Use a Bootstrap Icon suffix without `bi bi-`.
4. Choose non-overlapping scene coordinates.
5. Add SVG paths.
6. Update reciprocal connection metadata.
7. Update footer counts if the footer remains static.
8. Validate search and details rendering.

**Security note:** Node text is interpolated into `innerHTML` without escaping. Treat node data as trusted source code. Escape values before supporting external/user-provided data.

### 7.25 Node Ports

**Name:** Input and Output Ports  
**Purpose:** Visually anchor incoming and outgoing connections.

**HTML:** Generated `.node-port.in` and `.node-port.out`  
**CSS:** `.node-port`, `.in`, `.out`  
**JavaScript:** Generated by `renderNodes()`

**CSS variables:**

- `--accent` for the output port

Port size and input color are fixed in CSS.

**Current behavior:** Decorative only; they do not create or edit edges.

### 7.26 Node Icon And Title

**Name:** Node Identity  
**Purpose:** Communicates node artifact type and name.

**HTML:** Generated `.node-icon` and `.node-title`  
**CSS:** Corresponding selectors; process icon accent override  
**JavaScript:** Uses `node.icon` and `node.title`

**CSS variables:**

- `--text`
- `--accent`
- `--accent-rgb`

Icon/title dimensions and font sizes are currently fixed in their selectors.

**How to change icons:** Select a Bootstrap Icon and update the node's `icon` property.

### 7.27 Canvas Note And Pan Hint

**Name:** Flow Note and Canvas Hint  
**Purpose:** Adds workflow context and tells users that the canvas can be dragged.

**HTML:** `.flow-note`, `.canvas-hint`  
**CSS:** Same selectors  
**JavaScript:** None

**CSS variables:**

- `--dim`

The hint background and note coordinates are fixed values.

**Current flow note:** `Existing variables from PVER`. There is no explicit PVER node in the current model.

### 7.28 Details Panel

**Name:** Node Details Panel  
**Purpose:** Shows contextual node information without a modal.

**HTML:** `#details-panel.details-panel`, `.details-header`, `#close-details`, `#details-content`  
**CSS:** Details panel and `.detail-*` selectors  
**JavaScript:** `renderDetails()`, `selectNode()`, `closeDetails()`

**CSS variables:**

- `--radius`
- `--border`
- `--muted`
- `--text`
- `--dim`
- `--accent`
- `--accent-rgb`
- `--glass-soft`
- `--border-bright`
- `--glass` inherited from `.glass-panel`
- `--shadow` inherited from `.glass-panel`

**Open sequence:**

1. Find node by ID.
2. Set `selectedNodeId`.
3. Toggle `.selected` on nodes.
4. Render details.
5. Add `.details-open` to workspace.
6. Set details `aria-hidden="false"`.
7. Refit after 290 ms.

**Close sequence:** Clears selection, removes `.details-open`, sets `aria-hidden="true"`, and refits.

**Content sections:** Identity, description, inputs, outputs, connections, owner/version metadata, documentation action.

**How to add a field:** Add the property to every relevant node object, then add markup in `renderDetails()`. Add CSS only if existing `.detail-section` patterns are insufficient.

**Accessibility limitation:** Focus is not moved into the panel and hidden descendants remain focusable. A future accessibility improvement should manage focus and inertness.

### 7.29 Documentation Action

**Name:** View Documentation  
**Purpose:** Reserves a node-specific documentation action.

**HTML:** Generated `[data-documentation]` button  
**CSS:** `.documentation-button`  
**JavaScript:** Delegated click on `elements.detailsContent`

**CSS variables:**

- `--text`
- `--border-bright`
- `--glass-soft`

**Current status:** Shows `Documentation module is ready to connect`.

**How to implement:** Add a documentation URL or identifier to node data, then open an internal view or safe external link from the delegated handler.

### 7.30 Statusbar

**Name:** Workflow Statusbar  
**Purpose:** Displays summary counts, duration, and execution state outside the canvas.

**HTML:** `.statusbar`, `.metric`, `.footer-status`, `#footer-status-text`  
**CSS:** Corresponding selectors; tablet and mobile rules  
**JavaScript:** Run workflow changes footer status text

**CSS variables:**

- `--radius`
- `--accent`
- `--dim`
- `--glass` inherited from `.glass-panel`
- `--border` inherited from `.glass-panel`
- `--shadow` inherited from `.glass-panel`

Footer height and spacing are currently direct values in `.app-shell` and `.statusbar`.

**Responsive behavior:** Metrics 4 and 5 hide at 1050 px. Entire footer hides at 760 px.

**Current limitation:** Counts are hard-coded and do not derive from `nodes`. There are 19 rendered nodes while the footer displays 12 steps.

**Recommended improvement:** Compute counts from `nodes` and render them during initialization.

### 7.31 Appearance Popover

**Name:** Appearance Popover  
**Purpose:** Provides client-side color and background personalization.

**HTML:** `#appearance-popover`, `.popover-heading`, fieldsets  
**CSS:** `.appearance-popover`, `.open`, and child selectors  
**JavaScript:** `toggleAppearance()` and child actions

**CSS variables:**

- `--radius`
- `--dim`
- `--muted`
- `--text`
- `--border`
- `--glass-soft`
- `--accent`
- `--glass` inherited from `.glass-panel`
- `--shadow` inherited from `.glass-panel`

**State:** Closed by default through opacity, pointer-events, transform, and `aria-hidden`. Escape closes it.

**How to change:** Preserve `.open`, `aria-hidden`, and trigger `aria-expanded` synchronization.

### 7.32 Accent Swatches

**Name:** Accent Color Choices  
**Purpose:** Changes the application accent across all CSS components.

**HTML:** `.swatch[data-accent]`  
**CSS:** `.swatches`, `.swatch`, `.swatch.active`  
**JavaScript:** `accentRgb`, `applyAccent()`

**CSS variables:**

- `--text` for the active ring
- `--swatch` for the displayed color
- `--accent` updated after selection
- `--accent-rgb` updated after selection

`--swatch` is a per-button inline custom property defined on each HTML button rather than in `:root`.

**How to add an accent:**

1. Add a swatch button with hex `data-accent` and matching `--swatch`.
2. Add the same lowercase hex key to `accentRgb`.
3. Verify text contrast for active navigation and Run button.
4. Test persistence after reload.

Both `--accent` and `--accent-rgb` must update together.

### 7.33 Background Presets

**Name:** Studio and Graphite Backgrounds  
**Purpose:** Switches between predefined page backgrounds.

**HTML:** `.background-choice[data-background]`  
**CSS:** `.room-preview`, `.graphite-preview`, choice states  
**JavaScript:** `backgrounds` map inside `applyBackground()`

**CSS variables:**

- `--border`
- `--accent`
- `--text`
- `--muted`
- `--background-image` globally

Preset preview images and gradients are defined in their CSS selectors.

**How to add a preset:**

1. Add an HTML choice with a unique `data-background` value.
2. Add that key to the JavaScript `backgrounds` map.
3. Add a CSS preview selector.
4. Confirm active-state and reload persistence.

### 7.34 Custom Background Upload

**Name:** Background Image Upload  
**Purpose:** Applies a local image as the page background.

**HTML:** `.upload-button`, `#background-upload`  
**CSS:** `.upload-button`  
**JavaScript:** File input change listener, `FileReader`, `applyBackground()`

**CSS variables:**

- `--text`
- `--border`
- `--glass-soft`
- `--background-image` updated after accepting an image

**Rules:**

- Accepts image MIME types through `accept="image/*"`.
- Rejects files larger than 2 MiB.
- Converts accepted files to data URLs.
- Attempts to persist the data URL.
- Storage quota failure leaves the current-session background applied and shows a toast.

**Pitfall:** Base64 expansion makes stored data larger than the source file. For production, store uploaded files in backend/object storage rather than localStorage.

### 7.35 Reset Appearance

**Name:** Reset Appearance  
**Purpose:** Restores amber accent and Studio background.

**HTML:** `#reset-appearance`  
**CSS:** `.text-button`  
**JavaScript:** Removes both storage keys and calls apply functions without persistence

**CSS variables:**

- `--dim`
- `--accent` restored through JavaScript
- `--accent-rgb` restored through JavaScript
- `--background-image` restored through JavaScript

### 7.36 Toast

**Name:** Shared Toast / Live Region  
**Purpose:** Reports temporary nonblocking feedback.

**HTML:** `#toast.toast`, `role="status"`, `aria-live="polite"`  
**CSS:** `.toast`, `.toast.show`  
**JavaScript:** `showToast(message)` and `toastTimer`

**CSS variables:**

- `--text`
- `--border`
- `--glass-strong`

Toast position, padding, and transition are currently fixed in `.toast`.

**Behavior:** Replaces any active timer, shows the new message, and hides after 2200 ms.

**Used by:** Future navigation modules, documentation placeholder, appearance reset/upload issues, and workflow completion.

### 7.37 JavaScript Function Reference

| Function | Inputs | Side effects | Called by |
|---|---|---|---|
| `renderNodes()` | None; reads `nodes` | Replaces `#workflow-nodes` contents | Initialization |
| `renderDetails(node)` | Complete node object | Replaces `#details-content` contents | `selectNode()` |
| `selectNode(nodeId)` | Stable node ID | Selects node, renders and opens details, schedules fit | Node click, search Enter |
| `closeDetails()` | None | Clears selection, closes details, schedules fit | Close button, Escape |
| `updateScene()` | None; reads `canvas` | Sets scene transform and zoom label | Fit, zoom, pan, reset |
| `fitCanvas()` | None; reads viewport and `sceneSize` | Calculates scale and centered translation | Load, resize, details transitions, Fit |
| `setZoom(nextScale, focalX, focalY)` | Requested scale and optional viewport focus | Clamps scale, adjusts translation, updates scene | Zoom buttons and wheel |
| `toggleAppearance(forceOpen)` | Optional Boolean | Synchronizes popover class and ARIA state | Appearance trigger, close, Escape |
| `applyAccent(color, persist)` | Supported hex and optional persistence flag | Updates CSS variables, swatch state, and storage | Swatch, reset, startup restore |
| `applyBackground(value, persist)` | Preset key or CSS image and persistence flag | Updates CSS variable, choice state, and storage | Preset, upload, reset, startup restore |
| `showToast(message)` | Display string | Replaces toast timer and toggles `.show` | Placeholder and feedback actions |

Required DOM references are centralized in `elements`. Changing any ID below requires changing both `home.html` and the corresponding selector in `script.js`.

| `elements` key | Required selector | Component |
|---|---|---|
| `workspace` | `#workspace` | Workspace/details layout |
| `nodeContainer` | `#workflow-nodes` | Generated node host |
| `viewport` | `#workflow-viewport` | Pan/zoom input region |
| `scene` | `#workflow-scene` | Transformed logical scene |
| `detailsPanel` | `#details-panel` | Context drawer |
| `detailsContent` | `#details-content` | Generated detail host |
| `search` | `#workflow-search` | Workflow search input |
| `zoomValue` | `#zoom-value` | Current zoom display |
| `appearance` | `#appearance-popover` | Appearance panel |
| `appearanceButton` | `#appearance-button` | Appearance trigger |
| `toast` | `#toast` | Shared feedback region |
| `runButton` | `#run-workflow` | Execution action |
| `footerStatus` | `#footer-status-text` | Execution status text |

### 7.38 Current Workflow Node Inventory

This table is a navigation index into the `nodes` array. Node details remain authored in `script.js`, which is the source of truth.

| ID | Title | Type | Position | Owner |
|---|---|---|---:|---|
| `dbc` | DBC | Input | `35, 140` | ComStack |
| `generic-importer` | Generic Importer | Process | `230, 140` | ComStack |
| `comstack-ecuc` | ComStack EcuC | Model | `420, 140` | ComStack |
| `comstack-dev` | ComStack EcuC Dev | Development | `610, 75` | ComStack |
| `nds-importer` | rba_Nds Importer | Process | `505, 300` | Network Design |
| `nds-net` | rba_Nds Net EcuC | Model | `705, 300` | Network Design |
| `variables` | Variables PaVaSt | Input | `35, 435` | Project Architecture |
| `update-model` | Update Model | Process | `505, 435` | Project Architecture |
| `nds-map` | rba_Nds Map EcuC | Model | `705, 435` | Network Design |
| `oem-excel` | OEM Excel | Input | `35, 590` | BYD |
| `sysd-excel` | SYSD Excel | Input | `35, 640` | BYD |
| `xls-ecuc` | BYD XLS2EcuC | Process | `230, 590` | BYD |
| `byd-map` | BYD Map EcuC | Model | `420, 590` | BYD |
| `abacus` | ABACUS | Process | `930, 140` | Generation |
| `code-wcd` | Code/S WCDs | Generated | `1130, 140` | Generation |
| `documentation` | Documentation | Generated | `1270, 40` | Generation |
| `ecu-extract` | ECU Extract | Generated | `1130, 350` | Build System |
| `build` | Build | Process | `1320, 350` | Build System |
| `hex-a2l` | HEX/A2L | Generated | `1420, 350` | Build System |

## 8. Interaction Relationships

### 8.1 Node selection flow

```mermaid
sequenceDiagram
    participant User
    participant Node as Workflow Node
    participant JS as script.js
    participant Panel as Details Panel
    participant Canvas as Canvas Fit

    User->>Node: Click
    Node->>JS: delegated click with data-node-id
    JS->>JS: selectNode(id)
    JS->>Node: apply selected class
    JS->>Panel: renderDetails(node)
    JS->>Panel: open and update aria-hidden
    JS->>Canvas: fitCanvas after transition
```

### 8.2 Appearance flow

```mermaid
sequenceDiagram
    participant User
    participant Control as Appearance Control
    participant JS as script.js
    participant CSS as CSS Variables
    participant Store as localStorage

    User->>Control: Select accent/background
    Control->>JS: applyAccent/applyBackground
    JS->>CSS: update root custom properties
    JS->>Control: update active class
    JS->>Store: persist selection
```

### 8.3 Canvas transform flow

All canvas operations update the `canvas` object and then call `updateScene()`.

```text
fit / zoom / pan / reset
          |
          v
canvas.scale, canvas.x, canvas.y
          |
          v
workflow-scene CSS transform + zoom label
```

Do not manipulate the scene transform from another function without updating the `canvas` object, or the next interaction will jump to stale state.

## 9. Responsive Design

### Desktop: greater than 1050 px

- Full shell grid.
- Floating vertical navigation.
- Full statusbar.
- Details width is `max(300px, 26vw)` through `minmax`.

### Tablet: 761-1050 px

- Details width is 300 px.
- Output and duration footer metrics are hidden.
- Other desktop structure remains.

### Mobile: 760 px and below

- Shell becomes one column.
- Navigation moves below workspace.
- Brand wordmark, search, notifications, Sign out, footer, and Run text are hidden.
- Details becomes an overlay from 15% of workspace width to the right edge.
- Body allows vertical scrolling but suppresses horizontal overflow.
- Mobile dimensions are controlled by root `--mobile-*` variables.

When changing responsive behavior, check both CSS media queries and any JavaScript behavior that assumes dimensions. `fitCanvas()` reacts automatically to viewport size, but panel transition timing is shared across breakpoints.

## 10. Accessibility Design

Implemented accessibility features:

- Semantic `header`, `nav`, `main`, `section`, `aside`, and `footer` elements.
- `lang="en"` and responsive viewport metadata.
- Native buttons for all actions and nodes.
- Accessible names on icon-only controls.
- Visible focus outline using the accent color.
- Keyboard shortcut for search.
- Escape closes details and appearance.
- Canvas is focusable and has a descriptive label.
- Details and appearance expose hidden state with ARIA.
- Toast is a polite live region.
- Reduced-motion media query minimizes transitions and animations.

Known improvement opportunities:

- Add keyboard pan and zoom commands to the canvas.
- Move focus into the details panel when opened and restore it when closed.
- Use `inert` while panels are hidden.
- Make navigation tooltips available on keyboard focus.
- Handle pointer cancellation.
- Mark generated decorative ports/icons as hidden from assistive technology.

## 11. Common Change Playbooks

### 11.1 Resize topbar or workflow heading

1. Open `style.css`.
2. Edit the variables at the beginning of `:root`.
3. Start with `--topbar-height` or `--workflow-heading-height`.
4. Adjust child variables only when necessary.
5. Do not edit `.canvas-toolbar`; its position is derived.
6. Verify fitted scale and toolbar/canvas alignment at desktop and mobile sizes.

### 11.2 Add or move a workflow node

1. Update `nodes` in `script.js`.
2. Update SVG paths in `home.html`.
3. Keep `connected` metadata synchronized.
4. Check logical scene bounds.
5. Update statusbar counts if they remain static.
6. Test node selection, search, details, fit, and 100% zoom.

### 11.3 Add a node type

1. Set the new `type` in node records.
2. Update `renderNodes()` if the type needs a class other than `file`.
3. Add a CSS selector for the class.
4. Keep the palette neutral unless the type is actionable or selected.
5. Update computed status counts if implemented.

### 11.4 Add detail information

1. Extend node records with the new field.
2. Update `renderDetails()`.
3. Reuse `.detail-section`, `.detail-list`, or `.meta-item` where possible.
4. Confirm every node handles missing/empty values.
5. Escape data before accepting content from external sources.

### 11.5 Connect a placeholder module

1. Identify the placeholder listener in `script.js`.
2. Remove the generic toast behavior for that control.
3. Add the new view, panel, route, or service.
4. Define loading, empty, error, and success states.
5. Preserve keyboard and ARIA behavior.
6. Recheck mobile navigation capacity.

### 11.6 Change workflow scene dimensions

1. Update `sceneSize` in `script.js`.
2. Update `.workflow-scene` in `style.css`.
3. Update SVG `viewBox` in `home.html`.
4. Move notes and lane labels if required.
5. Check all node bounds and connections.
6. Validate Fit to view at desktop and mobile sizes.

### 11.7 Add a theme color or background

Follow the paired HTML/JavaScript/CSS procedures in the Accent Swatches and Background Presets component sections. Never add only the visible control; persistence and application maps must also recognize the value.

## 12. Known Constraints And Technical Debt

These are current implementation facts, not necessarily immediate defects:

- SVG paths and node connection metadata are maintained separately.
- Footer counts are static and do not match all current node categories.
- `HEX/A2L` extends beyond the nominal scene width, and Build/HEX placement is tight.
- PVER is referenced by text and connection metadata but has no rendered node.
- Node details use a hard-coded version `3.1`.
- Dynamic HTML interpolation assumes trusted node data.
- Notification, profile, navigation modules, documentation, and execution are placeholders.
- Custom image persistence is constrained by localStorage quotas.
- No automated test suite or lint configuration exists.
- The app depends on remote font and icon CDNs.

When addressing one constraint, keep the change scoped and update this document if ownership or component contracts change.

## 13. Validation Checklist

After changing any component, run the narrowest relevant checks and then verify the shared application shell.

### General

- HTML, CSS, JavaScript, and Markdown show no editor diagnostics.
- Browser console has no errors.
- External font, icons, and default background load.

### Workflow

- All 19 current nodes render.
- Paths align with ports.
- Fit, reset, button zoom, wheel zoom, and pan work.
- Search fades nonmatches and Enter opens a match.
- Details opens, changes nodes, and closes with Escape.

### Layout

- No horizontal overflow at 1440×900 and 390×844.
- Workflow remains the dominant region.
- Canvas toolbar is inside the viewport.
- Details panel does not clip or create document overflow.
- Mobile bottom navigation does not overlap the workspace.

### State and persistence

- Accent survives reload.
- Background preset survives reload.
- Invalid/oversized upload reports feedback.
- Reset Appearance removes saved values.
- Run Workflow prevents repeated activation and reaches completion.
- Toast messages are announced and disappear.

### Accessibility

- Every icon-only button has an accessible name.
- Focus outlines remain visible.
- ARIA expanded/hidden states match visual state.
- Reduced-motion mode removes meaningful animation delay.

## 14. Documentation Maintenance

Update this document whenever a change:

- Adds or removes a component.
- Moves ownership between HTML, CSS, and JavaScript.
- Adds a persistent setting or storage key.
- Changes a public selector or required DOM ID.
- Changes the workflow node data contract.
- Adds a runtime dependency or setup step.
- Resolves or introduces a documented constraint.

Update `requirement_official_design.md` when the change affects design intent or acceptance criteria. Update `software_design.md` when the change affects implementation structure or developer procedures.

## 15. Advanced Designer V1

The Engineering Workflow Designer specified by `requirement_advance.md` is implemented on separate navigation pages. The original BYD visualization in `home.html` remains an independent, protected view.

### 15.1 Pages And Files

| Surface | HTML | JavaScript | Purpose |
|---|---|---|---|
| Workflow visualization | `home.html` | `script.js` | Existing read-oriented BYD workflow |
| Node library | `nodes.html` | `nodes.js` | Reusable Artifact and Tool template CRUD |
| Workflow Designer | `designer.html` | `designer.js` | Semantic composition, automatic edges, canvas interaction, and JSON exchange |
| Shared model | None | `workflow-model.js` | Validation, persistence, node creation, and relationship derivation |
| Advanced styles | Both advanced pages | `advanced.css` | Page layouts, forms, palette, designer canvas, and responsive behavior |

All pages reuse `style.css` for the application shell, dark glass surfaces, navigation, tokens, footer, and toast styling.

### 15.2 Semantic Contracts

Only two node types are accepted:

- `artifact`: `id`, `name`, `description`, `fileTypes[]`, and `metadata`.
- `tool`: `id`, `name`, `description`, `accepts[]`, `produces[]`, and `metadata`.

Workflow JSON contains:

- `workflowName`
- `version`
- `nodes[]`

Exported and imported workflow JSON does not contain positions, edges, zoom, pan, or visual styling. `WorkflowStore.sanitizeWorkflow()` enforces this boundary.

### 15.3 Relationship Engine

`WorkflowStore.deriveRelationships(workflow)` is the only edge owner. It compares Artifact names case-insensitively against each Tool's semantic contract:

- An Artifact matching a Tool `accepts[]` entry generates `Artifact -> Tool`.
- An Artifact matching a Tool `produces[]` entry generates `Tool -> Artifact`.

The Designer calls the relationship engine after node creation, editing, deletion, import, and rendering. There is no manual edge creation control.

The graph renderer checks whether a generated edge would pass through another node. In free mode, a clear edge uses a compact curve while a blocked edge is routed through a separate lane above or below the intervening node. In rounded 90-degree mode, edges use horizontal and vertical runs joined by quadratic corner curves. The corner size is controlled by `--designer-edge-corner-radius` in `advanced.css`. This makes fan-out such as `DBC -> Generic Importer` and `DBC -> NDS Importer` visually distinct without storing or manually editing edge geometry.

Each rendered node has a neutral input port centered on its left border and an accent output port centered on its right border. Generated paths use those port centers as their endpoints. Ports and route geometry are visual-only and are never added to semantic workflow JSON.

Designer node transparency is controlled by `--designer-node-glass-opacity` at the top of `advanced.css`. Use a value closer to `0` for clearer glass or closer to `1` for a more opaque component. Blur and saturation remain on `.designer-node`.

### 15.4 Persistence

| Key | Content |
|---|---|
| `comands-node-templates-v1` | Reusable Artifact and Tool templates |
| `comands-designer-workflow-v1` | Semantic workflow model |
| `comands-designer-layout-v1` | Local node coordinates only |
| `comands-designer-route-style` | Visual edge mode: `free` or `orthogonal` |

Layout is deliberately stored separately from workflow data. Saving a workflow writes both records, while JSON export writes only the semantic model.

### 15.5 Nodes Page

The Nodes page supports:

- Artifact and Tool filters.
- Create, edit, and delete operations.
- Artifact file-type lists.
- Tool accepts and produces lists.
- Owner metadata.
- Persistent reusable templates.

Deleting a template does not delete workflow nodes previously created from it. Those workflow nodes contain their own semantic copy.

### 15.6 Designer Page

The Designer supports:

- Click-to-add and drag/drop from the template palette.
- Node selection and a right-side details panel.
- Node customization and deletion.
- Node dragging with separately persisted coordinates.
- Canvas zoom, pan, and Fit to view.
- Unbounded node placement in positive or negative model coordinates.
- Automatic edge regeneration.
- Glass node surfaces with input/output ports and hover glow.
- Persisted free-curve or 90-degree connection routing from Designer settings.
- Save and Load through localStorage.
- Semantic JSON import and export.

The right-side inspector is hidden and inert until a node is selected or Settings is opened from navigation. Node details and Designer settings are mutually exclusive views in that inspector. Desktop uses a dedicated third column; tablet and mobile use a workspace overlay rather than a detached popover.

The `1200 x 720` Designer scene is a coordinate reference and empty-state fallback, not a placement boundary. Drag and drop coordinates are not clamped. Fit to view calculates the current minimum and maximum node coordinates, then centers and scales those content bounds. This allows workflows to expand left, right, above, or below the initial scene without adding visual fields to semantic workflow JSON. Manual zoom supports scales down to 5% so its controls remain coherent after fitting a large workflow.

### 15.7 Validation Checklist

- Node template CRUD persists after reload.
- Artifact forms show file types; Tool forms show accepts and produces.
- Adding matching Artifacts and Tools creates edges automatically.
- Editing accepts, produces, or Artifact names regenerates relationships.
- Dragging a node moves attached edges without changing semantic JSON.
- Saved workflow JSON contains no visual fields.
- Invalid imports report an error and do not replace the active model.
- Nodes and Designer have no horizontal overflow at 1440x900 or 390x844.
- Workflow navigation returns to the unchanged 19-node BYD view.

## 16. Reusable Dashboard Base

The `base/` and `panel/` directories provide an independent dashboard shell for new tools. They do not import or modify the original workflow, Nodes, or Designer implementations.

### 16.1 Ownership

| File | Responsibility |
|---|---|
| `base/base.html` | Canonical blank dashboard page and page metadata example |
| `base/base.css` | Shell tokens, header, navigation, title, panel, footer, responsive layout, and generic feedback styles |
| `base/base.js` | Shell markup, active navigation, appearance persistence, search event, and public extension API |
| `panel/panel1.html`, `panel/panel2.html` | Page metadata and ordered shared/page-specific asset loading |
| `panel/panel1.css`, `panel/panel2.css` | Panel-specific styles only |
| `panel/panel1.js`, `panel/panel2.js` | Panel-specific content and behavior only |

The base renderer creates `#panel-content` with no children. This is intentional: `base.js` owns the surrounding chrome, while each panel JavaScript file exclusively owns the content inside that element.

### 16.2 Page Configuration

Configure a page through attributes on its `body` element:

| Attribute | Purpose |
|---|---|
| `data-page-id` | Matches a navigation item and controls its active state |
| `data-page-title` | Page heading and footer label |
| `data-page-eyebrow` | Small category label above the heading |
| `data-page-subtitle` | Supporting text below the heading |
| `data-footer-status` | Initial footer status text |
| `data-profile-initials` | Optional profile button initials |

Load `base.js` before the panel JavaScript. Load `base.css` before the panel stylesheet so scoped panel rules can extend the shell without editing shared files.

### 16.3 Panel API

After rendering, `base.js` exposes `window.BaseDashboard`:

| Member | Purpose |
|---|---|
| `content` | The `#panel-content` element for panel markup |
| `titleActions` | Empty title action container for page commands |
| `showToast(message)` | Shows nonblocking status feedback |
| `setStatus(message)` | Replaces footer status text |
| `setTitle(title, subtitle)` | Replaces visible title and subtitle |

Typing in the shell search input dispatches `base:search` on `window` with `event.detail.query`. Panel code can subscribe without changing the shell.

### 16.4 Add A Panel

1. Copy one panel HTML/CSS/JavaScript triplet and rename all three files.
2. Set a unique `data-page-id`, title, eyebrow, and subtitle in the new HTML file.
3. Add its navigation record to the `navigation` array in `base/base.js`.
4. Add content through `BaseDashboard.content` in the panel JavaScript file.
5. Scope panel styles beneath `#panel-content` and keep shared shell changes in `base/base.css`.
6. Validate at 1440x900 and 390x844, including horizontal overflow and keyboard focus.

The appearance accent is persisted under `comands-base-accent`, separate from the original application's `comands-accent` setting.
