export type ConflictResolveInput = {
    baseServerSaveVersion: number;
    serverSave: unknown | null;
    clientSave: unknown;

    // If baseServerSaveVersion matches current server version -> safe to accept.
    // Otherwise we do a deterministic merge strategy for gameplay-critical fields.
};

export function resolveSaveConflict(_input: ConflictResolveInput): unknown {
    // Prototype merge strategy:
    // - Last-write-wins for now (server authoritative later can be improved with field-level merge)
    // - We keep a deterministic output by only returning clientSave.
    return _input.clientSave;
}
