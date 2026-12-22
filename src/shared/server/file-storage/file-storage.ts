/** A whole video played and sought by its owner fits well inside an hour. */
export const OWNER_LINK_LIFETIME_SECONDS = 60 * 60;
/** Owner links are signed as of the start of the hour, so an hour of views reuses one link. */
export const OWNER_LINK_WINDOW_SECONDS = 60 * 60;

export interface ServedFile {
    key: string;
    /** Content-Type, Content-Disposition and caching for the file itself. */
    headers: Headers;
    /**
     * How long a signed link to a remote file stays valid. Long enough to play and seek a whole
     * video; turning sharing off takes this long to cut a link already handed out.
     */
    linkLifetimeSeconds: number;
    /**
     * Signs the link as of the start of a window this long, valid for the window plus the
     * lifetime, so every request inside the window gets the same link and the browser may cache
     * the redirect (and the file behind it) until the window ends. Only for a route whose URL
     * always means the same stored file; a link still cuts off at most window plus lifetime after
     * it was handed out. Unset: a fresh link per request that no cache keeps.
     */
    stableLinkWindowSeconds?: number | undefined;
    /** Keep authorization at the application boundary, even for remote storage. */
    shouldProxy?: boolean;
}

export interface UploadSlot {
    /** The exact size the browser declared; the link accepts no other. */
    sizeBytes: number;
    lifetimeSeconds: number;
}

export interface TransferOptions {
    /** Aborting stops the transfer; the promise then rejects and leaves no partial file. */
    signal?: AbortSignal;
}

export interface ReadFileStartOptions extends TransferOptions {
    byteCount: number;
}

export interface LocalFileOptions extends TransferOptions {
    /** How much of the file has arrived (0 to 100); only a store that downloads reports it. */
    onProgress?: (percent: number) => void;
}

/**
 * Where stored files live. Keys are storage-relative paths with forward slashes
 * ("videos/<id>/source.mp4"), the same values the database keeps, so the app and the worker agree
 * whatever the adapter.
 */
export interface FileStorage {
    /** Copies a finished local file in and returns its size; the caller keeps the local file. */
    storeLocalFile: (key: string, localPath: string, options?: TransferOptions) => Promise<number>;
    /**
     * A link the browser can PUT the file to directly, or null when the store cannot take it
     * (the disk), and the file must go through the app.
     */
    createUploadUrl: (key: string, slot: UploadSlot) => Promise<string | null>;
    /** Writes the stream as the file and returns its size; a failed stream leaves nothing behind. */
    storeStream: (key: string, stream: ReadableStream<Uint8Array>) => Promise<number>;
    /**
     * A local path ffmpeg can read the file from. A store that is not on this disk downloads it
     * into `workDirectory`, which the caller removes when done.
     */
    getLocalFile: (
        key: string,
        workDirectory: string,
        options?: LocalFileOptions,
    ) => Promise<string>;
    /**
     * Up to `byteCount` bytes from the start of the file, in memory: a header to check the real
     * file type, or a small file read whole. Fewer when the file is shorter.
     */
    readFileStart: (key: string, options: ReadFileStartOptions) => Promise<Uint8Array>;
    /** The whole file as a stream, for a response the app builds from several stored files. */
    openFileStream: (key: string, options?: TransferOptions) => Promise<ReadableStream<Uint8Array>>;
    /** The file's size; 0 when it is gone, which is the space it takes. */
    measureFile: (key: string) => Promise<number>;
    deleteFile: (key: string) => Promise<void>;
    /** Deletes every file whose key starts with `prefix` (a folder such as "videos/<id>"). */
    deleteFolder: (prefix: string) => Promise<void>;
    /**
     * Serves the file to a reader the caller already authorized: the disk streams it (ranges for
     * seeking, 404 when gone), a remote store can redirect to a short-lived signed link.
     */
    respondWithFile: (request: Request, file: ServedFile) => Promise<Response>;
}
