import crypto from "node:crypto";
import env from "../../config/env.js";
import {
    encodeBase32,
    generateTotp,
    verifyTotp,
} from "./totp.js";

const encryptionKey = () => {
    const value = env.mfaEncryptionKey;
    if (!value || !/^[a-f0-9]{64}$/i.test(value)) {
        throw new Error("MFA_ENCRYPTION_KEY must be configured as 64 hexadecimal characters");
    }
    return Buffer.from(value, "hex");
};

const generateMfaSecret = () => encodeBase32(crypto.randomBytes(20));

const encryptMfaSecret = (secret) => {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", encryptionKey(), iv);
    const encrypted = Buffer.concat([
        cipher.update(secret, "utf8"),
        cipher.final(),
    ]);

    return [
        "v1",
        iv.toString("base64url"),
        cipher.getAuthTag().toString("base64url"),
        encrypted.toString("base64url"),
    ].join(".");
};

const decryptMfaSecret = (value) => {
    const [version, ivValue, tagValue, encryptedValue] = String(value || "").split(".");
    if (version !== "v1" || !ivValue || !tagValue || !encryptedValue) {
        throw new Error("Stored MFA secret has an unsupported format");
    }

    const decipher = crypto.createDecipheriv(
        "aes-256-gcm",
        encryptionKey(),
        Buffer.from(ivValue, "base64url")
    );
    decipher.setAuthTag(Buffer.from(tagValue, "base64url"));

    return Buffer.concat([
        decipher.update(Buffer.from(encryptedValue, "base64url")),
        decipher.final(),
    ]).toString("utf8");
};

const createOtpAuthUri = ({ secret, accountName, issuer = "CloudERP" }) => {
    // Authenticator apps are strict about otpauth URIs. Prefer %20 (not +)
    // for spaces and keep the secret Base32 without whitespace.
    const normalizedSecret = String(secret || "").replace(/\s+/g, "").toUpperCase();
    const normalizedIssuer = String(issuer || "CloudERP").trim() || "CloudERP";
    const normalizedAccount = String(accountName || "account").trim() || "account";
    const label = `${encodeURIComponent(normalizedIssuer)}:${encodeURIComponent(normalizedAccount)}`;
    const query = [
        `secret=${encodeURIComponent(normalizedSecret)}`,
        `issuer=${encodeURIComponent(normalizedIssuer)}`,
        "algorithm=SHA1",
        "digits=6",
        "period=30",
    ].join("&");

    return `otpauth://totp/${label}?${query}`;
};

const generateRecoveryCodes = (count = 10) => Array.from(
    { length: count },
    () => crypto.randomBytes(16).toString("hex")
);

const hashRecoveryCode = (code) => crypto
    .createHash("sha256")
    .update(String(code || "").trim().toLowerCase())
    .digest("hex");

export {
    createOtpAuthUri,
    decryptMfaSecret,
    encryptMfaSecret,
    generateMfaSecret,
    generateRecoveryCodes,
    generateTotp,
    hashRecoveryCode,
    verifyTotp,
};
