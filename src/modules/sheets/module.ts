import type { IWorkbookData } from '@univerjs/presets';
import type { EditorModule } from '../../platform/editor';

export const sheetsModule: EditorModule<IWorkbookData> = {
  id: 'sheets',
  viewType: 'csvXlsTableViewer.spreadsheetEditor',
  capabilities: () => ({
    editable: true,
    agentEditable: true,
    multipleSheets: true,
    formulas: true
  })
};
