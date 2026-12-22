export interface DocumentCodec<Content> {
  read(text: string): Content;
  write(content: Content): string;
}

export interface BinaryFormatAdapter<Content> {
  read(bytes: Uint8Array, format: string): Promise<Content>;
  write(content: Content, format: string): Promise<Uint8Array>;
}

export interface DocumentFileStore<Resource> {
  readFile(resource: Resource): PromiseLike<Uint8Array>;
  writeFile(resource: Resource, bytes: Uint8Array): PromiseLike<void>;
}

export class FileDocumentService<Resource, Content> {
  constructor(
    private readonly store: DocumentFileStore<Resource>,
    private readonly adapter: BinaryFormatAdapter<Content>,
    private readonly formatOf: (resource: Resource) => string
  ) {}

  async read(resource: Resource): Promise<Content> {
    return this.adapter.read(await this.store.readFile(resource), this.formatOf(resource));
  }

  async write(resource: Resource, content: Content): Promise<void> {
    const bytes = await this.adapter.write(content, this.formatOf(resource));
    await this.store.writeFile(resource, bytes);
  }
}
