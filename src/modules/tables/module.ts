import type { EditorModule } from '../../platform/editor';
import type { TableData } from './model';

export const tablesModule: EditorModule<TableData> = {
  id: 'tables',
  viewType: 'csvXlsTableViewer.tableEditor',
  capabilities: data => ({
    editable: !data.readOnly,
    agentEditable: false,
    multipleSheets: false,
    formulas: false
  })
};
