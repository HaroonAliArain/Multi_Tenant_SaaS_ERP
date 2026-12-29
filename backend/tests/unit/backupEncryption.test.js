import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { test } from "node:test";

import {
    decryptBackupBuffer,
    encryptStreamToFile,
    parseBackupKey,
} from "../../src/core/utils/backupEncryption.js";

test("AES-256-GCM backup envelope round-trips compressed data and rejects tampering", async (t) => {
    const directory = await mkdtemp(path.join(os.tmpdir(), "erp-backup-encryption-test-"));
    t.after(() => rm(directory, { recursive: true, force: true }));

    const key = parseBackupKey("ab".repeat(32));
    const payload = Buffer.from("tenant backup fixture");
    const encryptedPath = path.join(directory, "fixture.enc");

    await encryptStreamToFile(Readable.from([payload]), encryptedPath, key);
    const envelope = await readFile(encryptedPath);

    assert.deepEqual(decryptBackupBuffer(envelope, key, { decompress: true }), payload);
    const tampered = Buffer.from(envelope);
    tampered[tampered.length - 1] ^= 1;
    assert.throws(() => decryptBackupBuffer(tampered, key));
    assert.throws(() => parseBackupKey("not-a-32-byte-key"));
});
