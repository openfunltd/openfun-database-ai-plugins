// Claude 遠端 plugin：只封裝公開連線設定及說明，不包含 Token、MCPB 或本機程式。
import { zipSync } from "fflate";
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const forbidden = /(^|\/)(?:\.git|node_modules)(?:\/|$)|(^|\/)\.env(?:\.|$)|(^|\/)(?:credentials\.json|\.DS_Store|id_(?:rsa|ed25519|ecdsa)|\.npmrc|\.netrc)$|\.(?:log|mcpb|zip|pem|key|p12|pfx)$/i;

function listFiles(sourceDir, prefix = "") {
  return readdirSync(join(sourceDir, prefix), { withFileTypes: true }).flatMap((entry) => {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (forbidden.test(rel)) throw new Error(`Claude plugin 不可包含 ${rel}`);
    if (entry.isDirectory()) return listFiles(sourceDir, rel);
    if (!entry.isFile()) throw new Error(`Claude plugin 不可包含 symlink 或特殊檔案：${rel}`);
    return [rel];
  });
}

export function packClaudePlugin({
  sourceDir = join(root, "claude"),
  stageDir = join(root, "build", "claude-plugin"),
  output = join(root, "dist", "openfun-claude-plugin.zip"),
} = {}) {
  const files = listFiles(sourceDir).sort();
  rmSync(stageDir, { recursive: true, force: true });
  const entries = {};
  for (const rel of files) {
    const target = join(stageDir, rel);
    mkdirSync(dirname(target), { recursive: true });
    cpSync(join(sourceDir, rel), target);
    entries[rel] = [new Uint8Array(readFileSync(target)), {
      level: 9, mtime: new Date("2026-01-01T00:00:00Z"), os: 3, attrs: 0o100644 << 16,
    }];
  }
  const zip = zipSync(entries);
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, zip);
  return { output, zip };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { output, zip } = packClaudePlugin();
  console.log(`Claude 遠端 plugin：${output}（${zip.length} bytes）`);
  console.log(`sha256：${createHash("sha256").update(zip).digest("hex")}`);
}
