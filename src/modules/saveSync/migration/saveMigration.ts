export type SaveSchemaMigrationInput = {
    fromSchemaVersion: number;
    payload: unknown;
};

export function migrateSaveToLatest(input: SaveSchemaMigrationInput): unknown {
    // Prototype: no-op for now.
    // Later we will implement deterministic migrations v1->v2->v3...
    return {
        schemaVersion: input.fromSchemaVersion,
        data: input.payload
    };
}
