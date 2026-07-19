# ComANDs Official Design Requirements

## 1. Purpose

This document defines the design and interaction contract for the ComANDs workflow visualization frontend. It describes the implemented behavior in `home.html`, `style.css`, and `script.js` so future fixes and features preserve the application's workflow-first intent.

The application is currently frontend-only. Actions without a backend use visible simulated states or clearly identify themselves as future modules.

## 2. Design Priorities

Requirements are ordered by priority:

1. The workflow visualization shall receive the largest possible usable area.
2. Workflow nodes and connections shall remain readable and navigable.
3. Common workflow actions shall require minimal pointer movement.
4. Contextual information shall not obscure or replace the workflow.
5. The interface shall remain maintainable, scalable, simple, and accessible.
6. Decorative chrome shall yield space to the workflow when constraints conflict.

## 3. Visual Language

### DES-001 Minimal dark interface

The application shall use a dark, restrained engineering-tool aesthetic. Layout, typography, and controls shall prioritize scanning and repeated use rather than marketing presentation.

### DES-002 Glassmorphism

Major containers shall use the `.glass-panel` treatment:

- Translucent dark background through `--glass`.
- One-pixel low-contrast border through `--border`.
- Background blur of 30 px with saturation.
- Subtle inset highlight and external shadow.
- Border radius controlled by `--radius`, currently 8 px.

Glass effects shall not reduce text or connection contrast below readable levels.

### DES-003 Color hierarchy

The default accent shall be amber (`#f59e0b`). Neutral surfaces shall use graphite, silver, gray, and white values.

Accent color is reserved for:

- Active navigation.
- Process node icons.
- Selected nodes.
- Primary actions.
- Status badges and metrics.
- Selected appearance controls.
- Selected connection emphasis.

The active accent and its RGB equivalent shall be maintained together using `--accent` and `--accent-rgb`.

### DES-004 Typography

The UI shall use Manrope with weights 400, 500, 600, and 700. Text shall not use viewport-scaled font sizes or negative letter spacing.

Display hierarchy:

- Workflow title: 20 px desktop.
- Body and control copy: 10-14 px.
- Uppercase labels: 9-10 px with positive letter spacing.
- Node labels: 10 px, centered, with a constrained width.

### DES-005 Iconography

The application shall use Bootstrap Icons only. Bootstrap's CSS framework shall not be included.

## 4. Desktop Layout

### LAY-000 Centralized sizing controls

Topbar and workflow heading dimensions shall be configured through the sizing custom properties at the beginning of `style.css`. Implementations shall not duplicate resize-sensitive values inside component selectors.

Primary controls:

- `--topbar-height`: desktop topbar row height.
- `--workflow-heading-height`: desktop workflow heading height.
- `--mobile-topbar-height`: mobile topbar row height.
- `--mobile-workflow-heading-height`: mobile workflow heading height.

Related content sizes, spacing, controls, and mobile dimensions are grouped directly below these primary properties. The canvas toolbar position shall remain derived from panel padding plus heading height with `calc()`, so changing a heading-height variable does not require editing the toolbar selector.

When introducing another resize-sensitive value for these regions, add it to this top sizing block and reference it with `var()` from the component rule.

### LAY-001 Application grid

The desktop shell in `.app-shell` shall use these regions:

```text
"header header"
"nav    workspace"
"footer footer"
```

The current compact baseline is:

- Navigation column: 72 px.
- Header row: 44 px.
- Footer row: 36 px.
- Outer padding: 8 px vertical and 10 px horizontal.
- Region gaps: 8 px vertical and 10 px horizontal.

These dimensions may be reduced further when needed, but shall not be increased if that lowers workflow readability without a documented reason.

### LAY-002 Header

The top bar shall remain compact and contain:

- ComANDs brand at the left.
- Workflow search in the center.
- Appearance, notification, and profile controls at the right.

The header shall reserve space for future global controls without taking space from the workflow canvas.

### LAY-003 Navigation rail

The navigation shall float vertically at the left and use a pill-shaped glass container.

- Baseline width: 52 px.
- Maximum height: 440 px.
- Navigation controls: 38 x 38 px circular targets.
- Active control: filled accent circle with glow.
- Hovered controls: neutral translucent background.
- Desktop labels: hover tooltips from `data-tooltip`.

Inactive navigation items currently show future-module feedback rather than changing views.

### LAY-004 Workflow panel

The workflow panel shall be the dominant content region. Its desktop padding shall remain 12 px unless additional spacing demonstrably improves node readability.

The compact heading band shall be approximately 48 px high and contain:

- Engineering workflow eyebrow and live indicator.
- Workflow title and validation badge.
- Short pipeline description.
- Run workflow action aligned to the right.

### LAY-005 Canvas visibility baseline

At 1440 x 900 with the detail panel closed, the full workflow shall fit at approximately 84% scale with a canvas height of approximately 712 px.

At 1440 x 900 with the detail panel open at approximately 374 px, the full workflow shall fit at approximately 58% scale.

The page shall have no horizontal document overflow in either state.

These measurements are regression baselines, not fixed rendering values. A future change that materially lowers them shall be treated as a workflow-readability regression unless required by a new feature.

### LAY-006 Footer

The footer shall remain a compact persistent status strip on desktop. It shall contain workflow statistics and the current execution state.

Statistics belong in the footer rather than inside the workflow canvas. Lower-priority metrics may be hidden at narrower desktop widths.

## 5. Workflow Canvas

### WFL-001 Scene model

The workflow scene shall use a stable 1500 x 760 coordinate system. Node positions are defined by `x` and `y` fields in the `nodes` array in `script.js`.

SVG connection paths in `home.html` use the same coordinate system. When moving a node, the corresponding connection path endpoints shall be updated in the same change.

### WFL-002 Node data contract

Each node shall define:

```text
id, title, type, icon, x, y, description,
inputs, outputs, connected, owner
```

- `id` shall be unique and stable.
- `icon` shall be a Bootstrap Icon name without the `bi bi-` prefix.
- `type` controls visual categorization; `Process` receives accent treatment.
- Descriptive fields populate the details panel.

Nodes shall be rendered from data through `renderNodes()` rather than duplicated manually in HTML.

### WFL-003 Node appearance

Workflow nodes shall have stable dimensions of 110 x 100 px in scene coordinates. Hover states shall use neutral silver emphasis. Selected states shall use the active accent border, glow, and tinted surface.

Input and output ports shall remain visible on opposite horizontal edges. Labels shall fit without resizing the node.

### WFL-004 Connections

Connections shall be rendered as SVG paths below the nodes. Paths shall:

- Use low-contrast silver by default.
- Use arrow markers to communicate direction.
- Use the accent sparingly for visual rhythm.
- Retain a constant apparent stroke width while the scene scales.

### WFL-005 Fit behavior

`fitCanvas()` shall calculate the largest scale that fits the full scene within the viewport with 24 px padding, capped at 100%.

The scene shall refit:

- On initial load.
- On window resize.
- After the details panel opens.
- After the details panel closes.
- When the user activates Fit to view.

### WFL-006 Zoom and pan

The canvas shall support:

- Wheel zoom around the pointer position.
- Zoom buttons around the viewport center.
- Scale limits from 35% to 150%.
- Pointer drag on empty canvas space to pan.
- A reset action that restores 100% scale at a 20 px offset.

Starting a pointer gesture on a node shall select the node rather than pan the canvas.

### WFL-007 Search

The search control shall filter visually without removing nodes or changing the graph layout.

- Matching uses node title, type, and owner.
- Nonmatching nodes use `.search-muted`.
- Enter selects the first title match.
- `Command+K` on macOS and `Control+K` elsewhere focuses search.

## 6. Contextual Details

### DTL-001 Panel behavior

The details panel shall be hidden by default and shall not reserve visible width while closed.

Selecting a node shall:

1. Apply the node's selected state.
2. Render its current data through `renderDetails()`.
3. Expand the right-side panel.
4. Refit the workflow after the 280 ms layout transition.

Selecting another node shall replace content in the same panel. The application shall not use a modal for node details.

### DTL-002 Panel content

The panel shall include:

- Node title, icon, and type.
- Description.
- Inputs.
- Outputs.
- Connected nodes.
- Owner and version metadata.
- Documentation action.

The documentation action currently provides a connection-ready status message.

### DTL-003 Closing

The panel shall close through its close button or Escape. Closing shall clear the selected node and refit the canvas.

### DTL-004 Desktop sizing

The open desktop panel shall use `minmax(300px, 26vw)`. At widths up to 1050 px it shall use 300 px.

The workspace shall contain panel transitions so transformed hidden content cannot create document overflow.

## 7. Personalization

### PER-001 Appearance panel

The appearance control shall open a nonmodal popover. It shall expose accent colors, predefined backgrounds, custom image upload, and reset.

The popover shall close through its close control or Escape.

### PER-002 Accent persistence

Supported accents are defined in `accentRgb` in `script.js`. Selecting an accent shall update CSS variables and persist the hex value under `comands-accent` in local storage.

Adding an accent requires changes to both the HTML swatches and the `accentRgb` map.

### PER-003 Background persistence

The application shall support:

- Studio image preset.
- Graphite generated preset.
- Custom image upload up to 2 MB.

The selected background shall be stored under `comands-background`. Storage quota failures shall not prevent applying the image for the current session and shall produce visible feedback.

### PER-004 Reset

Reset appearance shall remove both stored keys and restore the default amber accent and Studio background.

## 8. Execution Feedback

### RUN-001 Frontend simulation

Until a backend exists, Run workflow shall demonstrate the complete interaction state:

- Ignore repeated activation while already running.
- Replace the play icon with a rotating progress icon.
- Change button text to `Running`.
- Set footer status to `Workflow running`.
- Return to idle after the simulated operation.
- Set footer status to `Build completed`.
- Announce completion through the toast status region.

Backend integration should replace the timer while retaining the same visible states.

### RUN-002 Toasts

Transient feedback shall use the shared `#toast` live region. Messages shall remain visible for approximately 2.2 seconds and shall not block interaction.

## 9. Responsive Behavior

### RSP-001 Tablet

At widths up to 1050 px:

- The detail panel shall be 300 px wide.
- Lower-priority footer metrics may be hidden.
- Workflow visibility remains the primary constraint.

### RSP-002 Mobile

At widths up to 760 px:

- The shell shall become a single-column layout.
- Header height shall be 62 px.
- Search, brand wordmark, and notifications shall be hidden.
- Navigation shall move below the workspace as a horizontal pill.
- Sign out and hover tooltips shall be hidden.
- The run action shall become icon-only.
- The status footer shall be hidden.
- Details shall overlay the right 85% of the workspace instead of shrinking the canvas.
- The document shall have no horizontal overflow.

At 390 x 844, the full overview shall remain visible, the topbar shall be 52 px high, and the details panel right edge shall remain inside the app boundary.

## 10. Accessibility

### A11Y-001 Structure

The document shall preserve semantic header, navigation, main, section, aside, and footer regions. The workflow section shall be labelled by its heading.

### A11Y-002 Controls

All icon-only controls shall have accessible names. Node elements shall be native buttons. Keyboard focus shall use a visible accent outline.

### A11Y-003 State exposure

- Detail and appearance panels shall update `aria-hidden`.
- The appearance trigger shall update `aria-expanded`.
- Toast messages shall use `role="status"` and `aria-live="polite"`.

### A11Y-004 Motion

When `prefers-reduced-motion: reduce` is active, transitions and animations shall be reduced to effectively immediate durations.

## 11. Code Ownership Map

### `home.html`

Owns:

- Semantic application regions.
- Global controls and labels.
- SVG workflow connection paths.
- Empty containers populated by JavaScript.
- Personalization controls.
- External font and Bootstrap Icon resources.

### `style.css`

Owns:

- Design tokens.
- Desktop and responsive layout.
- Glass surfaces and visual hierarchy.
- Node, connection, selection, hover, and focus states.
- Panel and popover transitions.
- Mobile adaptations and reduced-motion behavior.

### `script.js`

Owns:

- Workflow node data.
- Node and detail rendering.
- Selection and panel state.
- Canvas fitting, zooming, and panning.
- Search and keyboard shortcuts.
- Appearance application and persistence.
- Simulated workflow execution.
- Shared toast feedback.

## 12. Change Rules

### CHG-001 Adding a node

A node addition shall include:

1. A complete entry in the `nodes` array.
2. A unique scene position that does not overlap existing nodes.
3. One or more SVG connection paths.
4. Updated footer statistics when applicable.
5. Desktop and mobile fit validation.

### CHG-002 Moving a node

Node coordinates and connected SVG path endpoints shall be changed together. Validate at Fit to view and at 100% zoom.

### CHG-003 Adding a workflow type

A new type shall define its visual hierarchy in CSS without introducing an unrelated color palette. Accent remains reserved for actionable or selected states and primary processes.

### CHG-004 Adding a global feature

New global controls shall first use existing header, navigation, or footer capacity. They shall not reduce canvas height or width without measuring the workflow fit regression.

## 13. Defect Validation Checklist

For visual or interaction changes, verify:

- All 19 current nodes render.
- Connections remain aligned with node ports.
- Full graph fits without clipping.
- Closed desktop overview is near the 84% baseline at 1440 x 900.
- Open desktop overview is near the 58% baseline at 1440 x 900.
- Detail panel opens, switches content, and closes with Escape.
- Search, Enter selection, and `Command/Control+K` work.
- Wheel zoom, buttons, fit, reset, and drag pan work.
- Accent and background choices persist after reload.
- Run workflow reaches running and completed states.
- No horizontal overflow exists at 1440 x 900 or 390 x 844.
- No HTML, CSS, or JavaScript diagnostics are introduced.
- Desktop and mobile screenshots show no overlapping text or controls.
