# Office suite implementation plan

**English** · [Español](OFFICE_SUITE_PLAN.es.md) · [Roadmap](../ROADMAP.md) · [Tracking issue #4](https://github.com/lnavarrocarter/vscode-table-viewer/issues/4)

Status: agreed direction; implementation is tracked in the linked issues. This document records intended architecture, not functionality already delivered. No delivery dates or new engine choices are committed.

## 1. Goal and baseline

Deliver a local-first, file-oriented office suite within normal VS Code editor tabs, with Tables, Sheets, Documents and Slides. Keep existing Tables/Sheets behavior compatible while replacing tightly coupled infrastructure incrementally.

The starting point is the existing TypeScript extension: `TableEditorProvider`, `SpreadsheetEditorProvider`, PapaParse/SheetJS adapters, local Univer webviews, domain analysis helpers and optional MCP. Native `.sheet.json` files currently contain raw Univer snapshots. Existing package, protocol and Extension Host tests remain the regression baseline; see the [development guide](DEVELOPMENT.md).

P01 introduces the platform contracts, module-owned content/capabilities and validated host message boundaries documented in [module boundaries](DEVELOPMENT.md#module-boundaries-and-contracts-p01). It deliberately retains raw snapshots, existing formats and identifiers; completing P01 does not complete P02-P06.

The classic table editor is not a faithful workbook editor: saving rebuilds a single sheet of text values. The native spreadsheet imports selected workbook features and exports calculated values only. Keep these limitations visible throughout the transition.

## 2. Architecture decisions

### One extension, explicit module boundaries

Use a modular monolith first. Preserve the published extension ID, command IDs, custom-editor viewTypes and existing associations. Renaming or splitting extensions requires a separate decision and migration plan.

```text
VS Code registration and host adapters
  |
  +-- Platform
  |     document lifecycle / validation / migrations
  |     typed webview protocol / format capabilities
  |     themes / clipboard / asset access
  |     authorization / command dispatch / optional MCP adapter
  |
  +-- Tables       lightweight tabular inspection
  +-- Sheets       typed workbook and Univer integration
  +-- Documents    structured rich text; engine to be selected
  +-- Slides       slides and scene objects; engine to be selected
```

Module content and commands must not depend on VS Code APIs; host adapters own filesystem, dialogs and editor integration. Keep `workspace.fs` and URI-based access for remote files. Each module supplies its own schema, capabilities, engine adapter and command handlers. Shared services must not assume every document is a workbook.

Only the selected editor's frontend should initialize for an open document. No required backend, CDN, account or AI service. Browser-hosted VS Code is a separate initiative because the current host and MCP use Node APIs.

### Versioned persistence, not a universal document model

Proposed envelope; the exact contract is finalized in P02:

```json
{
  "schemaVersion": 1,
  "kind": "spreadsheet",
  "engine": "univer",
  "engineVersion": "<version used to write the content>",
  "content": {},
  "metadata": {}
}
```

`content` remains engine-specific and must contain a valid document for its kind; the empty object above only illustrates the envelope. Schema migrations and engine upgrades are separate concerns. Recognize existing raw `.sheet.json` snapshots and migrate only with explicit consent or into a separate copy. Opening alone must not rewrite them. Unknown future versions must fail with an actionable message without changing source bytes.

Documents and Slides have independent schemas and engine adapters. Do not invent a universal Office intermediate representation. Choose their native filenames in their engine ADRs rather than announcing unsupported file associations.

P08 specifies resource identifiers, image portability, size limits and path validation. Decide between embedded, sidecar or packaged resources using save/recovery/export requirements; do not introduce a ZIP container merely for symmetry. Resource paths must not grant access outside the document's permitted resources.

### One mutation path, coherent history

```text
UI action or authorized MCP request
              |
       validated domain command
              |
       revision / permission checks
              |
       module operation and history
              |
       host persistence and view synchronization
```

UI and MCP adapters invoke the same semantic commands. Authorization and confirmation remain mandatory for agent access; internal command reuse does not confer access. Commands return structured errors and reject stale edits. Choose and test the interaction between engine history and VS Code undo/redo instead of maintaining divergent histories.

P03 covers dirty state, save/save-as, revert, close/reopen, backups, interrupted writes, external changes and webview disposal. P05 extends the proven path to existing agent operations without saving agent changes automatically.

### Compatibility is a capability, not a filename claim

Each adapter declares read/write support and preservation of cell types, formulas, styles, multiple sheets, charts, pivots, layout and resources as applicable. Distinguish:

- **Open:** inspect the source with its documented editing limits.
- **Import:** create a native working copy; do not change the original.
- **Save:** persist the native model with defined upgrade behavior.
- **Export:** write an explicitly chosen representation and report losses.

Lossy operations need informed confirmation and a safe separate-output path. Do not claim faithful XLSX, DOCX or PPTX editing without demonstrated preservation. DBF remains read-only. Add new compatibility only through scoped tasks and fixtures.

## 3. Task backlog and dependencies

Each issue contains actionable acceptance criteria and requires implementation/test/documentation evidence before completion.

| Task | Deliverable | Depends on |
| --- | --- | --- |
| P01 [#5](https://github.com/lnavarrocarter/vscode-table-viewer/issues/5) | Module boundaries and runtime-validated typed editor contracts | None |
| P02 [#6](https://github.com/lnavarrocarter/vscode-table-viewer/issues/6) | Versioned envelope, legacy migration and failure-safe validation | P01 |
| P03 [#7](https://github.com/lnavarrocarter/vscode-table-viewer/issues/7) | Coherent history, lifecycle, recovery and conflict handling | P01, P02 |
| P04 [#8](https://github.com/lnavarrocarter/vscode-table-viewer/issues/8) | Format capability matrix and protection around lossy operations | P01 |
| P05 [#9](https://github.com/lnavarrocarter/vscode-table-viewer/issues/9) | Shared validated UI/MCP commands with unchanged permissions | P01, P02, P03 |
| P06 [#10](https://github.com/lnavarrocarter/vscode-table-viewer/issues/10) | Reusable tests, representative fixtures and measured quality budgets | P01 |
| P07 [#11](https://github.com/lnavarrocarter/vscode-table-viewer/issues/11) | Consolidated Tables/Sheets editing and UX | P03, P04, P05, P06 |
| P08 [#12](https://github.com/lnavarrocarter/vscode-table-viewer/issues/12) | Documents engine spike/ADR and portable resource strategy | P02, P04, P06, P07 |
| P09 [#13](https://github.com/lnavarrocarter/vscode-table-viewer/issues/13) | Native Documents MVP | P03, P05, P08 |
| P10 [#14](https://github.com/lnavarrocarter/vscode-table-viewer/issues/14) | Slides engine spike/ADR, scene model and presentation feasibility | P08, P09 |
| P11 [#15](https://github.com/lnavarrocarter/vscode-table-viewer/issues/15) | Native Slides MVP | P03, P05, P10 |
| P12 [#16](https://github.com/lnavarrocarter/vscode-table-viewer/issues/16) | External interoperability evidence and suite release gate | P04, P06, P07, P09, P11 |

Recommended start: P01, followed by P02/P04/P06 in parallel where changes do not conflict. P03 precedes command unification. Finish P07 before expanding into Documents. P12's fixture work starts after P04/P06 and extends per editor; its final completion waits for all MVPs. The dependencies are acyclic; no fixed calendar or team capacity is assumed.

## 4. Phase outcomes and acceptance gates

### Phase 0: shared foundation (P01-P06)

- Existing commands, file associations and user workflows remain usable.
- Legacy documents open safely; migrations are explicit, tested and recoverable.
- Undo/redo, save, revert and external changes produce a consistent view/model.
- UI and authorized agent operations share validations and semantic results.
- Published fidelity policies match adapters and tests.
- Quality checks distinguish unit/protocol tests, browser behavior, real VS Code and packaged-extension validation.

### Phase 1: consolidate Tables and Sheets (P07)

Keep Tables optimized for quick inspection and Sheets for native typed workbooks. Address measured rendering bottlenecks with bounded or virtualized rendering as warranted, not an unmeasured rewrite. Verify formulas, formatting, clipboard, charts, pivots, joins and financial analysis against regressions.

Exit with reliable save/recovery, refreshed views after undo/revert, documented performance limits, and keyboard/theme/accessibility checks. Do not expand current export guarantees implicitly.

### Phase 2: Documents (P08-P09)

Evaluate at least two structured-text engines with the same offline webview scenario. ProseMirror/Tiptap is a candidate, not an adopted dependency. An ADR records license, maintenance, accessibility, serialization, bundle cost, rejected alternatives, native naming and selected interchange scope.

MVP: paragraphs, headings, lists, tables, images and basic styles; normal editor tabs; shared lifecycle, resources and commands. Any limited DOCX import needs explicit scope and loss reporting. Full pagination/layout parity, track changes and collaborative editing are not MVP requirements.

### Phase 3: Slides (P10-P11)

Compare a library-backed editor against a bounded custom scene model before selecting an engine. Prove rendering and selection in a real webview, including keyboard alternatives, text layout and presentation-mode constraints.

MVP: deck/slide creation, duplication, deletion and ordering; positioned text/images/basic shapes; moving/resizing/layer ordering; presentation mode; a deliberately bounded export chosen in the ADR. PPTX round trips and advanced animations are excluded.

### Phase 4: verified interoperability (P12)

For each supported import/export path, record external application/version, fixture, operation, semantic preservation, visible differences and unsupported or unverified features. Use available Excel/LibreOffice/other applications without claiming checks that were not run.

Exercise upgrades from previously released native files, migration failures and recovery. Update both documentation languages and licensing notices. Experimental labels are removed only with applicable evidence, not automatically at a phase boundary.

## 5. Definition of done and risk controls

- Implementation issues link their PR, focused regression tests and relevant manual evidence.
- Applicable existing build, protocol, browser, real-host and isolated-package checks pass; document environment-specific manual gates.
- Repeatable keyboard, light/dark/high-contrast, narrow-layout and screen-reader checks record actual limitations.
- Native save/reopen preserves supported content and resources; failed operations surface errors and leave recoverable data.
- Performance claims use representative fixtures and measured budgets, established in P06 rather than invented here.
- Imported content, resources and webview messages are validated. Engine selection includes license review; no silent cloud conversion or expanded agent authorization.
- Keep English/Spanish roadmap, product and development docs aligned; never advertise an unimplemented format or module.

Main risks are engine-coupled snapshots, competing undo histories, workbook fidelity loss, resource portability, webview performance and overly broad Office compatibility promises. P02/P03/P04/P06/P08 address those before feature expansion.

## 6. Out of scope and maintenance

No required server, account, cloud sync, real-time collaboration, macro execution, full Office clone, universal content schema or automatic migration on open. Separate extensions, a marketplace rename, browser-hosted support and commercial integrations require their own decisions.

[Open VSX publication #3](https://github.com/lnavarrocarter/vscode-table-viewer/issues/3) stays independent and must not be duplicated or treated as proof of browser compatibility.

Use [#4](https://github.com/lnavarrocarter/vscode-table-viewer/issues/4) to coordinate implementation, record scope decisions in the relevant issue/ADR, and update this plan when dependencies or release guarantees change. Do not mark an implementation task done merely because its planning documentation is merged.
