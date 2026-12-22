import * as vscode from 'vscode';
import * as path from 'path';
import { randomBytes } from 'crypto';
import { spreadsheetFileAdapter } from './parsers/spreadsheetParser';
import { spreadsheetDocumentCodec } from './modules/sheets/model';
import { sheetsModule } from './modules/sheets/module';
import { spreadsheetProtocol } from './modules/sheets/protocol';
import { createEditorChannel } from './platform/editor';

export class SpreadsheetEditorProvider implements vscode.CustomTextEditorProvider {
  static readonly viewType = sheetsModule.viewType;

  static register(context: vscode.ExtensionContext): vscode.Disposable {
    return vscode.window.registerCustomEditorProvider(this.viewType, new SpreadsheetEditorProvider(context), {
      supportsMultipleEditorsPerDocument: false, webviewOptions: { retainContextWhenHidden: true }
    });
  }

  static async importFile(uri?: vscode.Uri): Promise<void> {
    const source = uri ?? (await vscode.window.showOpenDialog({
      canSelectMany: false, filters: { 'Tabular files': ['csv', 'tsv', 'txt', 'dbf', 'xlsx', 'xls', 'ods'] }
    }))?.[0];
    if (!source) return;
    try {
      const ext = path.extname(source.path).slice(1).toLowerCase();
      const bytes = await vscode.workspace.fs.readFile(source);
      const data = await spreadsheetFileAdapter.import(bytes, ext, path.basename(source.path));
      const accepted = await vscode.window.showWarningMessage(
        'Experimental import copies values, formulas, number formats and merges, not full Excel formatting. The original stays unchanged. DBF memo fields are unsupported. Text imports currently require UTF-8.',
        { modal: true }, 'Create working copy'
      );
      if (!accepted) return;
      const destination = await vscode.window.showSaveDialog({
        defaultUri: source.with({ path: `${source.path}.sheet.json` }),
        filters: { 'Spreadsheet working document': ['sheet.json'] }
      });
      if (!destination) return;
      if (destination.toString() === source.toString()) throw new Error('Choose a different file. The import cannot overwrite its source.');
      if (!destination.path.endsWith('.sheet.json')) throw new Error('Use the .sheet.json extension for the working document.');
      await vscode.workspace.fs.writeFile(destination, Buffer.from(spreadsheetDocumentCodec.write(data)));
      await vscode.commands.executeCommand('vscode.openWith', destination, this.viewType);
    } catch (error) {
      vscode.window.showErrorMessage(error instanceof Error ? error.message : String(error));
    }
  }

  constructor(private readonly context: vscode.ExtensionContext) {}

  static async createFile(): Promise<void> {
    const destination = await vscode.window.showSaveDialog({
      filters: { 'OpenSpreadsheet document': ['sheet.json'] },
      defaultUri: vscode.workspace.workspaceFolders?.[0]?.uri.with({
        path: `${vscode.workspace.workspaceFolders[0].uri.path}/Untitled.sheet.json`
      })
    });
    if (!destination) return;
    try {
      if (!destination.path.endsWith('.sheet.json')) throw new Error('Use the .sheet.json extension.');
      const data = await spreadsheetFileAdapter.prepare('', path.basename(destination.path));
      await vscode.workspace.fs.writeFile(destination, Buffer.from(spreadsheetDocumentCodec.write(data)));
      await vscode.commands.executeCommand('vscode.openWith', destination, this.viewType);
    } catch (error) {
      await vscode.window.showErrorMessage(error instanceof Error ? error.message : String(error));
    }
  }

  async resolveCustomTextEditor(document: vscode.TextDocument, panel: vscode.WebviewPanel): Promise<void> {
    const originalText = document.getText();
    try {
      spreadsheetDocumentCodec.read(originalText);
    } catch {
      try {
        const data = await spreadsheetFileAdapter.prepare(originalText, path.basename(document.uri.path));
        if (originalText.trim()) {
          const accepted = await vscode.window.showWarningMessage(
            'Convert this JSON array into an OpenSpreadsheet document? Object keys become column headers; nested values are preserved as JSON text. This replaces the document content and can be undone.',
            { modal: true }, 'Convert document'
          );
          if (accepted !== 'Convert document') {
            await vscode.commands.executeCommand('vscode.openWith', document.uri, 'default');
            return;
          }
        }
        if (document.getText() !== originalText) throw new Error('The document changed. Reopen it to convert the latest content.');
        const edit = new vscode.WorkspaceEdit();
        edit.replace(document.uri, new vscode.Range(0, 0, document.lineCount, 0), spreadsheetDocumentCodec.write(data));
        if (!await vscode.workspace.applyEdit(edit)) throw new Error('Could not initialize the spreadsheet document.');
      } catch (error) {
        await vscode.window.showErrorMessage(error instanceof Error ? error.message : String(error));
        await vscode.commands.executeCommand('vscode.openWith', document.uri, 'default');
        return;
      }
    }
    panel.webview.options = {
      enableScripts: true, localResourceRoots: [vscode.Uri.joinPath(this.context.extensionUri, 'media')]
    };
    let applyingEdit = false;
    let writes = Promise.resolve();
    const channel = createEditorChannel(spreadsheetProtocol, message => panel.webview.postMessage(message));
    const load = () => {
      try {
        const data = spreadsheetDocumentCodec.read(document.getText());
        channel.post({ type: 'load', data, version: document.version, capabilities: sheetsModule.capabilities(data) });
      } catch (error) {
        channel.post({ type: 'error', message: error instanceof Error ? error.message : String(error) });
      }
    };
    const changeListener = vscode.workspace.onDidChangeTextDocument(event => {
      if (event.document.uri.toString() === document.uri.toString() && !applyingEdit) load();
    });
    const messageListener = panel.webview.onDidReceiveMessage(async (raw: unknown) => {
      const incoming = channel.receive(raw);
      if (!incoming.success) {
        const message = `Invalid Spreadsheet message: ${incoming.error.message}`;
        channel.post({ type: 'error', message });
        await vscode.window.showErrorMessage(message);
        return;
      }
      const message = incoming.data;
      try {
        switch (message.type) {
          case 'ready': load(); break;
          case 'loaded': break;
          case 'error': await vscode.window.showErrorMessage(message.message); break;
          case 'connectAgent': await vscode.commands.executeCommand('csvXlsTableViewer.connectAgent', document.uri); break;
          case 'exportChart': {
            if (typeof message.dataUrl !== 'string' || message.dataUrl.length > 12 * 1024 * 1024 || !/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(message.dataUrl)) throw new Error('Invalid or oversized PNG image.');
            const bytes = Buffer.from(message.dataUrl.slice('data:image/png;base64,'.length), 'base64');
            if (!bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) throw new Error('Invalid PNG signature.');
            const destination = await vscode.window.showSaveDialog({ filters: { 'PNG image': ['png'] },
              defaultUri: document.uri.with({ path: document.uri.path.replace(/[^/]+$/, 'chart.png') }) });
            if (!destination) break;
            if (!destination.path.toLowerCase().endsWith('.png') || destination.toString() === document.uri.toString()) throw new Error('Choose a .png destination.');
            await vscode.workspace.fs.writeFile(destination, bytes);
            break;
          }
          case 'edit': {
            const write = writes.then(async () => {
              if (message.version !== document.version) { load(); return; }
              const text = spreadsheetDocumentCodec.write(message.data);
              const edit = new vscode.WorkspaceEdit();
              edit.replace(document.uri, new vscode.Range(0, 0, document.lineCount, 0), text);
              applyingEdit = true;
              try {
                const applied = await vscode.workspace.applyEdit(edit);
                if (!applied) { load(); return; }
                channel.post({ type: 'ack', version: document.version });
              } finally { applyingEdit = false; }
            });
            writes = write.catch(() => {});
            await write;
            break;
          }
          case 'save': await writes; await document.save(); break;
          case 'clipboardRead': {
            const text = await vscode.env.clipboard.readText();
            channel.post({ type: 'clipboardResult', requestId: message.requestId, text });
            break;
          }
          case 'clipboardWrite': {
            if (typeof message.text !== 'string' || message.text.length > 4 * 1024 * 1024) throw new Error('Clipboard text exceeds 4 MB.');
            await vscode.env.clipboard.writeText(message.text);
            channel.post({ type: 'clipboardResult', requestId: message.requestId });
            break;
          }
          case 'export': {
            const data = message.data;
            const accepted = await vscode.window.showWarningMessage(
              'Export writes calculated values only. Formulas, styles and spreadsheet settings stay in the .sheet.json document. CSV/TSV/TXT export only the active sheet and escape formula-like text.',
              { modal: true }, 'Export values'
            );
            if (!accepted) break;
            const destination = await vscode.window.showSaveDialog({
              defaultUri: document.uri.with({ path: document.uri.path.replace(/\.sheet\.json$/, '.values.xlsx') }),
              filters: { 'Excel values': ['xlsx'], 'CSV values': ['csv'], 'Tab-separated values': ['tsv', 'txt'] }
            });
            if (!destination) break;
            if (destination.toString() === document.uri.toString()) throw new Error('Export cannot overwrite the working document.');
            const ext = path.extname(destination.path).slice(1).toLowerCase();
            await vscode.workspace.fs.writeFile(destination, spreadsheetFileAdapter.exportValues(data, ext, message.sheetId));
            break;
          }
        }
      } catch (error) {
        vscode.window.showErrorMessage(error instanceof Error ? error.message : String(error));
        if (message.type === 'clipboardRead' || message.type === 'clipboardWrite') {
          channel.post({ type: 'clipboardResult', requestId: message.requestId, error: error instanceof Error ? error.message : String(error) });
          return;
        }
        load();
      }
    });
    panel.onDidDispose(() => { changeListener.dispose(); messageListener.dispose(); });
    panel.webview.html = this.getHtml(panel.webview);
  }

  getHtml(webview: vscode.Webview): string {
    const nonce = randomBytes(16).toString('hex');
    const resource = (file: string) => webview.asWebviewUri(vscode.Uri.joinPath(this.context.extensionUri, 'media', file));
    return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'nonce-${nonce}'; style-src ${webview.cspSource} 'unsafe-inline'; img-src ${webview.cspSource} data: blob:; font-src ${webview.cspSource} data:;">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<link rel="stylesheet" href="${resource('generated/spreadsheet.css')}">
<title>Spreadsheet</title></head><body>
<header id="spreadsheet-toolbar"><span id="document-name">Spreadsheet</span><span id="status" role="status">Loading...</span>
<button id="connect-agent" type="button" title="Connect Sheet Agent (MCP)" aria-label="Connect Sheet Agent (MCP)"></button>
<button id="chart" type="button" title="Insert chart" aria-label="Insert chart"></button>
<button id="copy-values" type="button" title="Copy values" aria-label="Copy values"></button>
<button id="paste-values" type="button" title="Paste values" aria-label="Paste values"></button>
<button id="pivot" type="button" title="Create pivot table" aria-label="Create pivot table"></button>
<button id="refresh-pivot" type="button" title="Refresh pivot table" aria-label="Refresh pivot table" disabled></button>
<button id="save" type="button" title="Save working document" aria-label="Save working document"></button>
<button id="export" type="button" title="Export values" aria-label="Export values"></button></header>
<dialog id="pivot-dialog" aria-labelledby="pivot-title"><form id="pivot-form">
<h2 id="pivot-title">Pivot table</h2>
<label for="pivot-source">Source sheet</label><select id="pivot-source" required></select>
<label for="pivot-range">Source range</label><input id="pivot-range" required autocomplete="off">
<label for="pivot-rows">Rows</label><select id="pivot-rows" required></select>
<label for="pivot-columns">Columns</label><select id="pivot-columns"></select>
<label for="pivot-values">Values</label><select id="pivot-values" required></select>
<label for="pivot-aggregation">Aggregation</label><select id="pivot-aggregation">
<option value="SUM">Sum</option><option value="COUNT">Count non-empty</option>
<option value="AVERAGE">Average</option><option value="MIN">Minimum</option><option value="MAX">Maximum</option></select>
<p id="pivot-error" role="alert"></p><div class="dialog-actions">
<button id="pivot-cancel" type="button">Cancel</button><button id="pivot-create" type="submit">Create</button>
</div></form></dialog>
<dialog id="chart-dialog" aria-labelledby="chart-heading"><form id="chart-form">
<h2 id="chart-heading">Chart</h2>
<label for="chart-title-input">Title</label><input id="chart-title-input" maxlength="100" required>
<label for="chart-type">Type</label><select id="chart-type"><option value="bar">Columns</option><option value="horizontal">Horizontal bars</option><option value="stacked">Stacked columns</option><option value="combo">Columns + line (last series)</option><option value="line">Line</option><option value="pie">Pie</option></select>
<label for="chart-format">Number format</label><select id="chart-format"><option value="number">Number</option><option value="currency">Currency</option><option value="percent">Percent (0.25 = 25%)</option></select>
<label for="chart-currency">Currency</label><select id="chart-currency"><option>USD</option><option>CLP</option><option>EUR</option><option>MXN</option><option>ARS</option><option>PEN</option></select>
<label for="chart-range">Range</label><input id="chart-range" required autocomplete="off">
<label for="chart-width">Width</label><input id="chart-width" type="number" min="280" max="1000" step="10" value="440" required>
<label for="chart-height">Height</label><input id="chart-height" type="number" min="200" max="700" step="10" value="300" required>
<label><input id="chart-legend" type="checkbox" checked> Legend</label>
<p id="chart-error" role="alert"></p><div class="dialog-actions"><button id="chart-cancel" type="button">Cancel</button><button type="submit">Apply</button></div>
</form></dialog>
<main id="sheet-stage"><div id="spreadsheet"></div><div id="chart-layer"></div></main><script nonce="${nonce}" src="${resource('generated/spreadsheet.js')}"></script>
</body></html>`;
  }
}