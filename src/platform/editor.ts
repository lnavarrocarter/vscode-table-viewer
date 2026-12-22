import { z } from 'zod';

export const documentCapabilitiesSchema = z.object({
  editable: z.boolean(),
  agentEditable: z.boolean(),
  multipleSheets: z.boolean(),
  formulas: z.boolean()
});

export type DocumentCapabilities = z.infer<typeof documentCapabilitiesSchema>;

export interface EditorModule<Content> {
  readonly id: string;
  readonly viewType: string;
  capabilities(content: Content): DocumentCapabilities;
}

export interface EditorProtocol<ToHost, ToWebview> {
  readonly toHost: z.ZodType<ToHost>;
  readonly toWebview: z.ZodType<ToWebview>;
}

export function createEditorChannel<ToHost, ToWebview>(
  protocol: EditorProtocol<ToHost, ToWebview>,
  send: (message: ToWebview) => unknown
) {
  return {
    receive: (message: unknown) => protocol.toHost.safeParse(message),
    post: (message: ToWebview) => send(protocol.toWebview.parse(message))
  };
}
