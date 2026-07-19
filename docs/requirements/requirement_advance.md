# Feature Requirement Specification

> Feature Name: Engineering Workflow Designer (V1)

---

## 1. Overview

The Engineering Workflow Designer provides a semantic and visual way to model engineering workflows.

The system is not a diagram drawing tool. Instead, it is a workflow modeling tool where users define:

* Artifacts (inputs/outputs)
* Tools (processes/generators/build steps)
* Relationships between them

The canvas is only a visualization of the underlying workflow model.

### Design Philosophy

```text
User edits the workflow model
            |
            V
      Relationship Engine
            |
            V
     Automatic Edge Generation
            |
            V
        Graph Renderer
            |
            V
       Workflow Canvas
```

Users should never manually draw arrows or relationships.

---

## 2. Implementation Philosophy

The implementation should follow the following principles:

* Model-driven design.
* Workflow JSON is the single source of truth.
* The UI is only a visualization layer.
* Relationships are automatically generated.
* No manual arrow drawing.
* Templates should be reusable across workflows.
* Future extensibility should be considered.

The system should prioritize:

* Simplicity
* Reusability
* Future scalability

---

## 3. Application Structure

```text
----------------------------------
            NODES
----------------------------------

Artifact Templates
Tool Templates

(create/edit/delete)


                |
                V

----------------------------------
           WORKFLOW
----------------------------------

- Drag & Drop Nodes
- Customize Nodes
- Zoom & Pan
- Save Workflow
- Load Workflow
- Export JSON
- Import JSON

- Automatic Relationships
- Automatic Edge Generation


                |
                V

----------------------------------
          WORKFLOW.JSON
----------------------------------

- Nodes
- Metadata
- Relationships (optional)

```

---

## 4. Node Types

Only TWO node types are allowed.

### Artifact

Represents:

* Input files
* Output files
* Models
* Documents
* Configurations

Properties:

```text
- Name
- Description
- File Type(s)
- Metadata
```

Examples:

```text
DBC
ECUC
HEX
A2L
Documentation
CAN Matrix
```

---

### Tool

Represents:

* Importers
* Generators
* Validators
* Build processes
* Converters

Properties:

```text
- Name
- Description
- Accepts[] (1..*)
- Produces[] (1..*)
- Metadata
```

Examples:

```text
Generic Importer
ABACUS
Build
Validator
Documentation Generator
```

---

## 5. Workflow Canvas

The workflow canvas should support:

```text
- Drag & Drop
- Zoom
- Pan
- Node Selection
- Save
- Load
- Export JSON
- Import JSON
```

Users should be able to:

* Add nodes from the Nodes page
* Customize node properties
* Delete nodes
* Rearrange node positions

---

## 6. Relationship Generation

Relationships are automatically generated.

Example:

```text
DBC

        |
        V

Generic Importer

Accepts:
---------
- DBC

Produces:
----------
- ECUC


        |
        V

ECUC
```

The system should automatically generate:

```text
DBC
    |
    V

Importer
    |
    V

ECUC
```

Users should never:

* Draw arrows
* Create relationships manually

The workflow model should determine the graph representation.

---

## 7. Description Panel

Clicking a node opens the description panel.

Displays:

```text
Name

Type

Description

Metadata

Accepts[]

Produces[]

Connected Nodes

Documentation Links (future)
```

The panel should:

* Appear on the right side
* Have the same height as the workflow canvas
* Be hidden by default

---

## 8. Workflow JSON

The exported workflow should contain the workflow model.

Example:

```json
{
    "workflowName":"CAN Workflow",

    "version":"1.0",

    "nodes":[

        {
            "id":"001",
            "type":"artifact",
            "name":"DBC"
        },

        {
            "id":"002",
            "type":"tool",
            "name":"Importer",

            "accepts":[
                "DBC"
            ],

            "produces":[
                "ECUC"
            ]
        }

    ]
}
```

The graph representation should be generated from the workflow model.

The JSON should not depend on:

* Positions
* Edges
* Visual elements

The workflow model must remain independent from the UI implementation.

---

## 9. UI Requirements

```text
Theme:
-------
- Dark Mode
- Glassmorphism
- Grey/Silver/Orange palette


Layout:
--------
- Floating vertical menu (left)
- Header bar
- Workflow dashboard (center)
- Description panel (right)
- Footer bar


Workflow:
----------
- Zoom
- Pan
- Smooth animations
- Automatic edge generation
- Responsive layouts


Description Panel:
------------------
- Hidden by default
- Opens when selecting a node
- Displays node information


Navigation:
------------
- Nodes
- Workflow
- Settings
- About
```

---

## 10. Future Features (NOT V1)

The architecture should support future expansion.

Examples:

```text
- Marketplace
- Workflow Templates
- Validation Engine
- AI Generated Workflows
- Plugin System
- Build Execution
- Documentation Generation
- Collaboration
- Versioning
```

These features are outside the scope of V1.

---

## 11. Technical Recommendations

```text
Native:
--------
- HTML
- CSS Grid
- Flexbox
- Javascript / Typescript


Library:
---------
- React Flow


Optional (Future):
-----------------
- ELK
- Dagre


Avoid:
-------
- Bootstrap
- Large UI Frameworks
```

---

## 12. Core Philosophy

```text
The user models workflows, not diagrams.

            Workflow Model
                    |
                    V
            Relationship Engine
                    |
                    V
            Automatic Graph Generation
                    |
                    V
                Workflow Canvas
                    |
                    V
                  UI

The workflow model is the single source of truth.
The canvas is only a visualization of that model.
```

> **V1 Principle:** Keep the implementation minimal and semantic. Users should describe engineering workflows by composing reusable Artifact and Tool templates. The system is responsible for discovering relationships and rendering the workflow graph automatically. Manual diagram management should never be required.
