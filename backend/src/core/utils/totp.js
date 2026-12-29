import crypto from "node:crypto";

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const TOTP_PERIOD_SECONDS = 30;

const encodeBase32 = (buffer) => {
    let bits = 0;
    let value = 0;
    let output = "";

    for (const byte of buffer) {
        value = (value << 8) | byte;
        bits += 8;
        while (bits >= 5) {
            output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
            bits -= 5;
        }
    }

    if (bits > 0) {
        output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
    }

    return output;
};

const decodeBase32 = (value) => {
    let bits = 0;
    let accumulator = 0;
    const bytes = [];

    for (const character of value.toUpperCase().replace(/=+$/g, "")) {
        const index = BASE32_ALPHABET.indexOf(character);
        if (index < 0) {
            throw new Error("Invalid authenticator secret");
        }

        accumulator = (accumulator << 5) | index;
        bits += 5;
        if (bits >= 8) {
            bytes.push((accumulator >>> (bits - 8)) & 255);
            bits -= 8;
        }
    }

    return Buffer.from(bytes);
};

const generateTotp = (secret, counter) => {
    const counterBuffer = Buffer.alloc(8);
    counterBuffer.writeBigUInt64BE(BigInt(counter));

    const digest = crypto
        .createHmac("sha1", decodeBase32(secret))
        .update(counterBuffer)
        .digest();
    const offset = digest[digest.length - 1] & 15;
    const binary = digest.readUInt32BE(offset) & 0x7fffffff;

    return String(binary % 1_000_000).padStart(6, "0");
};

const verifyTotp = (secret, suppliedCode, {
    now = Date.now(),
    lastCounter = -1,
} = {}) => {
    const code = String(suppliedCode || "").trim();
    if (!/^\d{6}$/.test(code)) {
        return null;
    }

    const currentCounter = Math.floor(now / 1000 / TOTP_PERIOD_SECONDS);
    for (const counter of [currentCounter, currentCounter - 1, currentCounter + 1]) {
        if (counter > lastCounter && generateTotp(secret, counter) === code) {
            return counter;
        }
    }

    return null;
};

export { decodeBase32, encodeBase32, generateTotp, verifyTotp };
