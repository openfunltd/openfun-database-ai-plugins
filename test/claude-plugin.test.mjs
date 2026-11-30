// 驗證實際交付的 Claude 遠端 plugin，避免誤包成 Codex、本機 MCP 或含有憑證的套件。
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { extractZip } from "./helpers/unzip.mjs";
import { packClaudePlugin } from "../scripts/pack-claude-plugin.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
let dir, archive;
function sourceFiles(path, prefix = "") {
  return readdirSync(path, { withFileTypes: true }).flatMap((entry) => {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    return entry.isDirectory() ? sourceFiles(join(path, entry.name), rel) : [rel];
  }).sort();
}
before(() => {
  dir = mkdtempSync(join(tmpdir(), "openfun-claude-plugin-"));
  archive = extractZip(readFileSync(join(root, "dist", "openfun-claude-plugin.zip")), dir);
});
after(() => { if (dir) rmSync(dir, { recursive: true, force: true }); });

test("Claude plugin ZIP 與實際送審資料夾逐檔一致", () => {
  const source = join(root, "claude");
  assert.deepEqual(archive.names.sort(), sourceFiles(source));
  for (const rel of archive.names) {
    assert.deepEqual(readFileSync(join(dir, rel)), readFileSync(join(source, rel)), `${rel} 內容不符`);
  }
  const manifest = JSON.parse(readFileSync(join(dir, ".claude-plugin/plugin.json"), "utf8"));
  assert.equal(manifest.name, "openfun-data");
  assert.equal(manifest.displayName, "歐噴資料庫");
  assert.equal(manifest.version, JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version);
  assert.equal(manifest.privacyPolicyUrl, "https://data.openfun.tw/terms");
  assert.equal(manifest.icon, "./assets/icon.png");
  assert.deepEqual(readFileSync(join(dir, "assets/icon.png")), readFileSync(join(root, "icon.png")));
  assert.deepEqual(readFileSync(join(dir, "LICENSE")), readFileSync(join(root, "LICENSE")));
});

test("Claude plugin 連到同一遠端 MCP，不附本機啟動命令或 Token", () => {
  const config = JSON.parse(readFileSync(join(dir, ".mcp.json"), "utf8"));
  assert.deepEqual(config, { mcpServers: { "openfun-data": { type: "http", url: "https://data.openfun.tw/mcp" } } });
});

test("新增的巢狀 plugin 元件也會封裝，拒絕秘密檔與系統檔", () => {
  const fixture = mkdtempSync(join(tmpdir(), "openfun-claude-pack-"));
  try {
    const source = join(fixture, "source");
    cpSync(join(root, "claude"), source, { recursive: true });
    mkdirSync(join(source, "skills", "example"), { recursive: true });
    writeFileSync(join(source, "skills", "example", "SKILL.md"), "---\nname: example\ndescription: Example fixture\n---\nExample skill.\n");
    const options = { sourceDir: source, stageDir: join(fixture, "stage"), output: join(fixture, "plugin.zip") };
    const { zip } = packClaudePlugin(options);
    const extracted = join(fixture, "extracted");
    const contents = extractZip(zip, extracted);
    assert.deepEqual(contents.names.sort(), sourceFiles(source));
    assert.deepEqual(readFileSync(join(extracted, "skills", "example", "SKILL.md")), readFileSync(join(source, "skills", "example", "SKILL.md")));
    for (const name of [".env", ".env.local", ".DS_Store", "id_rsa", "id_ed25519", ".npmrc", ".netrc", "private.pem", "private.key", "client.p12", "client.pfx"]) {
      writeFileSync(join(source, name), "fixture-only\n");
      assert.throws(() => packClaudePlugin(options), /不可包含/);
      rmSync(join(source, name));
    }
  } finally {
    rmSync(fixture, { recursive: true, force: true });
  }
});

test("送審資料夾及解壓後套件都通過 Claude 官方 directory 嚴格驗證", (t) => {
  if (spawnSync("claude", ["--version"], { encoding: "utf8", timeout: 10000 }).error?.code === "ENOENT") {
    t.skip("未安裝 Claude CLI");
    return;
  }
  for (const target of [join(root, "claude"), dir]) {
    const result = spawnSync("claude", ["plugin", "validate", target, "--profile", "directory", "--strict"], { encoding: "utf8", timeout: 30000 });
    assert.equal(result.status, 0, `${target}\n${result.stdout}\n${result.stderr}`);
  }
});
