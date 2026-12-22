export interface TableData {
  headers: string[];
  rows: string[][];
  readOnly?: boolean;
  /** Original delimiter detected when parsing (preserved on save). */
  delimiter?: string;
}

export class TableModel {
  constructor(public tableData: TableData) {}

  editCell(row: number, column: number, value: string): { undo(): void; redo(): void } {
    if (this.tableData.readOnly) throw new Error('This file is read-only. Use Save As to export it.');
    const cells = this.tableData.rows[row];
    if (!Number.isInteger(row) || !Number.isInteger(column) || row < 0 || column < 0 ||
        !cells || column >= this.tableData.headers.length || column >= cells.length) {
      throw new Error('Cell coordinates are outside the table.');
    }
    const oldValue = cells[column];
    cells[column] = value;
    return {
      undo: () => { cells[column] = oldValue; },
      redo: () => { cells[column] = value; }
    };
  }
}
