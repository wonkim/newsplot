#!/usr/bin/env node
/**
 * Generate a standard W3C Web Push (ECDSA P-256) VAPID keypair using Node's
 * built-in `node:crypto` (zero external dependencies).
 *
 * Writes:
 *  - Public key JS module (`apps/newsplot-poc/src/push-config.js` by default)
 *  - Private key file (`~/.newsplot-vapid-private.key`, mode 0600, NEVER printed)
 */
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const args = process.argv.slice(2);
const getArg = (flag, fallback) => {
  const idx = args.indexOf(flag);
  return idx >= 0 && args[idx + 1] ? args[idx + 1] : fallback;
};

const publicConfigPath = getArg(
  "--public-config",
  path.resolve("apps/newsplot-poc/src/push-config.js")
);
const privateOutPath = getArg(
  "--private-out",
  path.join(os.homedir(), ".newsplot-vapid-private.key")
);
const subject = getArg("--subject", "mailto:newsplot-alerts@users.noreply.github.com");

const ecdh = crypto.createECDH("prime256v1");
ecdh.generateKeys();

const publicKey = ecdh.getPublicKey().toString("base64url");
const privateKey = ecdh.getPrivateKey().toString("base64url");

fs.mkdirSync(path.dirname(publicConfigPath), { recursive: true });
fs.writeFileSync(
  publicConfigPath,
  [
    "/**",
    " * Public W3C Web Push (VAPID) configuration for NewsPlot.",
    " * Safe to commit — only the public key lives here.",
    " * The matching private key belongs exclusively in GitHub Secrets (`VAPID_PRIVATE_KEY`).",
    " */",
    `export const VAPID_PUBLIC_KEY = ${JSON.stringify(publicKey)};`,
    `export const VAPID_SUBJECT = ${JSON.stringify(subject)};`,
    ""
  ].join("\n"),
  "utf-8"
);

fs.writeFileSync(privateOutPath, `${privateKey}\n`, { encoding: "utf-8", mode: 0o600 });
fs.chmodSync(privateOutPath, 0o600);

console.log(`Generated VAPID keypair.`);
console.log(`- Public config written: ${publicConfigPath}`);
console.log(`- Public key (length ${publicKey.length}): ${publicKey}`);
console.log(`- Private key saved (chmod 600, NOT printed): ${privateOutPath}`);
