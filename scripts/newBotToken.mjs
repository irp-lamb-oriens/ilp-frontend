// Makes an access token for one QA bot (src/lib/bots/access.ts).
//
//   node scripts/newBotToken.mjs <bot id>      e.g. merlin-qa
//
// Prints the token once, for the bot's owner, and the `<bot id>=<hash>` pair
// for QA_BOT_TOKEN_HASHES on the host. The token is not stored anywhere. To
// revoke a bot, remove its pair and redeploy.
import { createHash, randomBytes } from "node:crypto";

const botId = process.argv[2] ?? "";
if (!/^[a-z0-9-]{2,40}$/.test(botId)) {
  console.error("Usage: node scripts/newBotToken.mjs <bot id>   (lowercase letters, digits and dashes)");
  process.exit(1);
}

const token = randomBytes(32).toString("base64url");
const hash = createHash("sha256").update(token).digest("hex");

console.log(`Token for ${botId}. Send it privately; the bot sends it as the X-ILP-QA-Token header:`);
console.log(`  ${token}`);
console.log("");
console.log("Add this pair to QA_BOT_TOKEN_HASHES in Netlify (pairs separated by commas), then redeploy:");
console.log(`  ${botId}=${hash}`);
