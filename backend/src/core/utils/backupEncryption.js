import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { appendFile, open, stat } from "node:fs/promises";
import { createGzip, gunzipSync } from "node:zlib";
import { pipeline } from "node:stream/promises";

const MAGIC = Buffer.from("ERPBACKUP1");
const IV_LENGTH = 12;
const TAG_LENGTH = 16;

const parseBackupKey = (value) => {
    if (typeof value !== "string" || !/^[a-f0-9]{64}$/i.test(value)) {
        throw new Error("BACKUP_ENCRYPTION_KEY must be 64 hexadecimal characters");
    }

    return Buffer.from(value, "hex");
};

const encryptStreamToFile = async (source, outputPath, key, { compress = true } = {}) => {
    const iv = randomBytes(IV_LENGTH);
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    const output = createWriteStream(outputPath, { flags: "wx" });
    output.write(Buffer.concat([MAGIC, iv]));

    const streams = [source];
    if (compress) streams.push(createGzip());
    streams.push(cipher, output);

    await pipeline(...streams);
    await appendFile(outputPath, cipher.getAuthTag());
    return (await stat(outputPath)).size;
};

const decryptBackupBuffer = (envelope, key, { decompress = false } = {}) => {
    const headerLength = MAGIC.length + IV_LENGTH;
    if (!Buffer.isBuffer(envelope) || envelope.length < headerLength + TAG_LENGTH) {
        throw new Error("Encrypted backup is truncated");
    }

    if (!envelope.subarray(0, MAGIC.length).equals(MAGIC)) {
        throw new Error("Encrypted backup has an unsupported format");
    }

    const iv = envelope.subarray(MAGIC.length, headerLength);
    const tag = envelope.subarray(envelope.length - TAG_LENGTH);
    const ciphertext = envelope.subarray(headerLength, envelope.length - TAG_LENGTH);
    const decipher = createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);

    const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return decompress ? gunzipSync(plaintext) : plaintext;
};

const decryptBackupFileToGzip = async (inputPath, outputPath, key) => {
    const inputStat = await stat(inputPath);
    const headerLength = MAGIC.length + IV_LENGTH;
    if (inputStat.size < headerLength + TAG_LENGTH) {
        throw new Error("Encrypted backup is truncated");
    }

    const handle = await open(inputPath, "r");
    try {
        const header = Buffer.alloc(headerLength);
        const tag = Buffer.alloc(TAG_LENGTH);
        await handle.read(header, 0, header.length, 0);
        await handle.read(tag, 0, tag.length, inputStat.size - TAG_LENGTH);

        if (!header.subarray(0, MAGIC.length).equals(MAGIC)) {
            throw new Error("Encrypted backup has an unsupported format");
        }

        const decipher = createDecipheriv(
            "aes-256-gcm",
            key,
            header.subarray(MAGIC.length)
        );
        decipher.setAuthTag(tag);

        await pipeline(
            createReadStream(inputPath, {
                start: headerLength,
                end: inputStat.size - TAG_LENGTH - 1,
            }),
            decipher,
            createWriteStream(outputPath, { flags: "wx" })
        );
    } finally {
        await handle.close();
    }
};

export {
    decryptBackupBuffer,
    decryptBackupFileToGzip,
    encryptStreamToFile,
    parseBackupKey,
};
