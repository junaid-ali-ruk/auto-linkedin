import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";

const SECRET = process.env.BETTER_AUTH_SECRET;

if (!SECRET) {
    throw new Error("BETTER_AUTH_SECRET is not set");
}

const GCM_ALGORITHM = "aes-256-gcm";
const LEGACY_ALGORITHM = "aes-256-cbc";
const GCM_IV_LENGTH = 12;
const LEGACY_IV_LENGTH = 16;
const GCM_PREFIX = "gcm";

const GCM_KEY = scryptSync(SECRET, "postai-encryption-salt", 32);
const LEGACY_KEY = scryptSync(SECRET, "salt", 32);

export function encrypt(text: string): string {
    const iv = randomBytes(GCM_IV_LENGTH);
    const cipher = createCipheriv(GCM_ALGORITHM, GCM_KEY, iv);
    const encrypted = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
    const tag = cipher.getAuthTag();
    return `${GCM_PREFIX}:${iv.toString("hex")}:${tag.toString("hex")}:${encrypted.toString("hex")}`;
}

function decryptGcm(payload: string): string {
    const [prefix, ivHex, tagHex, encryptedHex] = payload.split(":");
    if (prefix !== GCM_PREFIX || !ivHex || !tagHex || !encryptedHex) {
        throw new Error("Invalid encrypted payload format");
    }

    const iv = Buffer.from(ivHex, "hex");
    const tag = Buffer.from(tagHex, "hex");
    const encrypted = Buffer.from(encryptedHex, "hex");
    const decipher = createDecipheriv(GCM_ALGORITHM, GCM_KEY, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    return decrypted.toString("utf8");
}

function decryptLegacy(payload: string): string {
    const parts = payload.split(":");
    const iv = Buffer.from(parts.shift()!, "hex");
    const encrypted = Buffer.from(parts.join(":"), "hex");
    const decipher = createDecipheriv(LEGACY_ALGORITHM, LEGACY_KEY, iv);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    return decrypted.toString("utf8");
}

export function decrypt(text: string): string {
    if (!text) return text;

    try {
        if (text.startsWith(`${GCM_PREFIX}:`)) {
            return decryptGcm(text);
        }

        if (!text.includes(":")) {
            return text;
        }

        return decryptLegacy(text);
    } catch (e) {
        console.error("Decryption failed:", e);
        return text;
    }
}
