import { z } from 'zod';
import { documentCapabilitiesSchema } from '../../platform/editor';
import type { TableData } from './model';

const tableDataSchema: z.ZodType<TableData> = z.object({
  headers: z.array(z.string()),
  rows: z.array(z.array(z.string())),
  readOnly: z.boolean().optional(),
  delimiter: z.string().optional()
});

export const tableProtocol = {
  toHost: z.discriminatedUnion('type', [
    z.object({ type: z.literal('ready') }),
    z.object({ type: z.literal('importSpreadsheet') }),
    z.object({ type: z.literal('connectAgent') }),
    z.object({ type: z.literal('save') }),
    z.object({
      type: z.literal('edit'),
      row: z.number().int().nonnegative(),
      col: z.number().int().nonnegative(),
      value: z.string(),
      oldValue: z.string()
    })
  ]),
  toWebview: z.discriminatedUnion('type', [
    z.object({
      type: z.literal('load'),
      data: tableDataSchema,
      capabilities: documentCapabilitiesSchema.optional()
    }),
    z.object({ type: z.literal('saved') }),
    z.object({ type: z.literal('agentConnected') }),
    z.object({ type: z.literal('error'), message: z.string() })
  ])
};

export type TableToHost = z.infer<typeof tableProtocol.toHost>;
export type TableToWebview = z.infer<typeof tableProtocol.toWebview>;
