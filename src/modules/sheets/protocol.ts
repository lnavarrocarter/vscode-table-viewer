import { z } from 'zod';
import { documentCapabilitiesSchema } from '../../platform/editor';
import { spreadsheetDataSchema } from './model';

const version = z.number().int().nonnegative();
const requestId = z.number().int().positive();

export const spreadsheetProtocol = {
  toHost: z.discriminatedUnion('type', [
    z.object({ type: z.literal('ready') }),
    z.object({ type: z.literal('loaded') }),
    z.object({ type: z.literal('error'), message: z.string() }),
    z.object({ type: z.literal('connectAgent') }),
    z.object({ type: z.literal('save') }),
    z.object({ type: z.literal('edit'), data: spreadsheetDataSchema, version }),
    z.object({ type: z.literal('export'), data: spreadsheetDataSchema, sheetId: z.string() }),
    z.object({ type: z.literal('exportChart'), dataUrl: z.string(), title: z.string().optional() }),
    z.object({ type: z.literal('clipboardRead'), requestId }),
    z.object({ type: z.literal('clipboardWrite'), requestId, text: z.string() })
  ]),
  toWebview: z.discriminatedUnion('type', [
    z.object({
      type: z.literal('load'),
      data: spreadsheetDataSchema,
      version,
      capabilities: documentCapabilitiesSchema.optional()
    }),
    z.object({ type: z.literal('ack'), version }),
    z.object({ type: z.literal('error'), message: z.string() }),
    z.object({
      type: z.literal('clipboardResult'), requestId,
      text: z.string().optional(), error: z.string().optional()
    })
  ])
};

export type SpreadsheetToHost = z.infer<typeof spreadsheetProtocol.toHost>;
export type SpreadsheetToWebview = z.infer<typeof spreadsheetProtocol.toWebview>;
