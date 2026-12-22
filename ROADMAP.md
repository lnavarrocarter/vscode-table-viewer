# Roadmap

**English** · [Español](ROADMAP.es.md) · [Product overview](README.md)

## Direction and status

Evolve Table Viewer into a **local-first, file-oriented office suite inside VS Code**: Tables, Sheets, Documents and Slides. Reuse VS Code's editors, tabs, explorer and commands instead of building a separate desktop inside a webview.

This is the agreed implementation direction, not a list of available features or a delivery-date commitment. P01 [#5](https://github.com/lnavarrocarter/vscode-table-viewer/issues/5) is the first implementation step: module boundaries and validated editor contracts, without a file-format migration. The [tracking issue #4](https://github.com/lnavarrocarter/vscode-table-viewer/issues/4) is the live status source; the [implementation plan](docs/OFFICE_SUITE_PLAN.md) defines architecture, dependencies and release gates.

## Available today

- **Tables:** inspect CSV/TSV/XLSX/XLS/ODS and read-only DBF; edit existing cells where supported.
- **Experimental Sheets:** separate `.sheet.json` working copies using local Univer OSS, formulas, formatting, charts and basic pivot summaries.
- **Optional MCP:** explicitly authorized reading, analysis and confirmed native-document edits.

Existing restrictions still apply: the classic viewer rebuilds workbooks as one sheet of text values; Spreadsheet exports calculated values only; native snapshots are experimental and engine-version-dependent. See [supported formats and limitations](README.md#supported-formats).

## Planned sequence

| Phase | Outcome and exit gate | Tasks |
| --- | --- | --- |
| 0. Shared foundation | Explicit module contracts, versioned persistence, coherent lifecycle, fidelity policies, shared commands and reusable quality gates; existing workflows remain compatible | P01 [#5](https://github.com/lnavarrocarter/vscode-table-viewer/issues/5), P02 [#6](https://github.com/lnavarrocarter/vscode-table-viewer/issues/6), P03 [#7](https://github.com/lnavarrocarter/vscode-table-viewer/issues/7), P04 [#8](https://github.com/lnavarrocarter/vscode-table-viewer/issues/8), P05 [#9](https://github.com/lnavarrocarter/vscode-table-viewer/issues/9), P06 [#10](https://github.com/lnavarrocarter/vscode-table-viewer/issues/10) |
| 1. Consolidate Tables and Sheets | Reliable editing/save/recovery and truthful format support, verified in browser, host and packaged-extension checks | P07 [#11](https://github.com/lnavarrocarter/vscode-table-viewer/issues/11) |
| 2. Documents | Select a structured-text engine and asset strategy, then deliver native rich-text documents with tables and images | P08 [#12](https://github.com/lnavarrocarter/vscode-table-viewer/issues/12), P09 [#13](https://github.com/lnavarrocarter/vscode-table-viewer/issues/13) |
| 3. Slides | Validate a scene model and presentation interaction, then deliver a bounded native presentation editor | P10 [#14](https://github.com/lnavarrocarter/vscode-table-viewer/issues/14), P11 [#15](https://github.com/lnavarrocarter/vscode-table-viewer/issues/15) |
| 4. Verified interoperability | Publish external-application results, upgrade/recovery evidence and release gates before strengthening compatibility claims | P12 [#16](https://github.com/lnavarrocarter/vscode-table-viewer/issues/16) |

Interoperability fixtures start during the foundation work and grow with each module; phase 4 is the final cross-suite gate, not permission to postpone testing.

## Product boundaries

- One modular extension first; preserve existing command IDs, editor associations and published identity.
- Each editor owns its content model and engine. Share document services, not a universal office-document model.
- Native saving, import and export are different operations. Disclose losses and protect originals.
- Editing must work offline without AI. MCP remains optional and does not broaden permissions automatically.
- Start with desktop VS Code and existing remote-URI behavior. Browser-hosted VS Code requires a separate compatibility assessment.
- Full Office fidelity, macros, real-time collaboration, cloud services and advanced presentation animation are not part of this initiative. Limited DOCX/PPTX support requires explicit scope and evidence.

## Independent distribution work

[Open VSX publishing #3](https://github.com/lnavarrocarter/vscode-table-viewer/issues/3) remains a separate backlog item, not a dependency of the architecture work. Publishing to another registry does not establish web-extension compatibility.

## Keeping this roadmap current

Close implementation issues only with the applicable acceptance evidence. Update both roadmap languages, the plan and product documentation when scope or compatibility changes. Do not remove experimental labels or advertise future modules solely because this plan exists.
