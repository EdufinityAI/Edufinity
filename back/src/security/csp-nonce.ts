import { randomBytes } from "node:crypto";

export function createCspNonce(): string {
  return randomBytes(16).toString("base64url");
}

export function requireValidCspNonce(value: string): string {
  if (!/^[A-Za-z0-9_-]{16,128}$/.test(value)) {
    throw new Error("Invalid CSP nonce");
  }
  return value;
}
