// Claude 遠端 plugin：只封裝公開連線設定及說明，不包含 Token、MCPB 或本機程式。
import { zipSync } from "fflate";
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const stage = join(root, "build", "claude-plugin");
const files = [".claude-plugin/plugin.json", ".mcp.json", "LICENSE", "README.md", "assets/icon.png"];
rmSync(stage, { recursive: true, force: true });
const entries = {};
for (const rel of files) {
  const source = join(root, rel === "LICENSE" ? rel : join("claude", rel));
  const target = join(stage, rel);
  mkdirSync(dirname(target), { recursive: true });
  cpSync(source, target);
  entries[rel] = [new Uint8Array(readFileSync(target)), {
    level: 9, mtime: new Date("2026-01-01T00:00:00Z"), os: 3, attrs: 0o100644 << 16,
  }];
}
const zip = zipSync(entries);
const output = join(root, "dist", "openfun-claude-plugin.zip");
mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, zip);
console.log(`Claude 遠端 plugin：${output}（${zip.length} bytes）`);
console.log(`sha256：${createHash("sha256").update(zip).digest("hex")}`);
