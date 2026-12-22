import type { IWorkbookData } from '@univerjs/presets';
import { z } from 'zod';
import type { DocumentCodec } from '../../platform/documents';

const workbookShape = z.object({
  id: z.string(),
  name: z.string(),
  sheetOrder: z.array(z.string()).min(1),
  sheets: z.record(z.string(), z.object({}).passthrough())
}).refine(data => data.sheetOrder.every(id => Object.prototype.hasOwnProperty.call(data.sheets, id)));

// Content stays engine-specific; deeper validation and version migrations belong to P02.
export const spreadsheetDataSchema = z.custom<IWorkbookData>(
  value => workbookShape.safeParse(value).success,
  'Invalid spreadsheet document. Expected a Univer workbook snapshot.'
);

export const spreadsheetDocumentCodec: DocumentCodec<IWorkbookData> = {
  read: text => spreadsheetDataSchema.parse(JSON.parse(text)),
  write: data => JSON.stringify(spreadsheetDataSchema.parse(data), null, 2)
};
