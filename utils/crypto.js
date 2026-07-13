import crypto from "crypto";

const ALGORITHM = "aes-256-gcm";

const SECRET =
  process.env.ENCRYPTION_KEY ||
  "change-this-in-production";

const KEY = crypto
  .createHash("sha256")
  .update(SECRET)
  .digest();

export function encrypt(text) {
  if (!text) return null;

  const iv = crypto.randomBytes(16);

  const cipher = crypto.createCipheriv(
    ALGORITHM,
    KEY,
    iv
  );

  let encrypted = cipher.update(
    text,
    "utf8",
    "hex"
  );

  encrypted += cipher.final("hex");

  const authTag = cipher.getAuthTag();

  return [
    iv.toString("hex"),
    authTag.toString("hex"),
    encrypted,
  ].join(":");
}

export function decrypt(payload) {
  if (!payload) return null;

  const [ivHex, tagHex, encrypted] =
    payload.split(":");

  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    KEY,
    Buffer.from(ivHex, "hex")
  );

  decipher.setAuthTag(
    Buffer.from(tagHex, "hex")
  );

  let decrypted = decipher.update(
    encrypted,
    "hex",
    "utf8"
  );

  decrypted += decipher.final("utf8");

  return decrypted;
}