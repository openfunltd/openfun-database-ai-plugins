// 驗證實際交付的 Claude 遠端 plugin，避免誤包成 Codex、本機 MCP 或含有憑證的套件。
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { extractZip } from "./helpers/unzip.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
let dir, archive;
before(() => {
  dir = mkdtempSync(join(tmpdir(), "openfun-claude-plugin-"));
  archive = extractZip(readFileSync(join(root, "dist", "openfun-claude-plugin.zip")), dir);
});
after(() => { if (dir) rmSync(dir, { recursive: true, force: true }); });

test("Claude plugin ZIP 只有公開設定、說明、授權及圖示", () => {
  assert.deepEqual(archive.names.sort(), [".claude-plugin/plugin.json", ".mcp.json", "LICENSE", "README.md", "assets/icon.png"].sort());
  const manifest = JSON.parse(readFileSync(join(dir, ".claude-plugin/plugin.json"), "utf8"));
  assert.equal(manifest.name, "openfun-data");
  assert.equal(manifest.displayName, "歐噴資料庫");
  assert.equal(manifest.version, JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version);
  assert.equal(manifest.privacyPolicyUrl, "https://data.openfun.tw/terms");
  assert.equal(manifest.icon, "./assets/icon.png");
  assert.deepEqual(readFileSync(join(dir, "assets/icon.png")), readFileSync(join(root, "icon.png")));
});

test("Claude plugin 連到同一遠端 MCP，不附本機啟動命令或 Token", () => {
  const config = JSON.parse(readFileSync(join(dir, ".mcp.json"), "utf8"));
  assert.deepEqual(config, { mcpServers: { "openfun-data": { type: "http", url: "https://data.openfun.tw/mcp" } } });
});

test("解壓後通過 Claude 官方 directory 嚴格驗證", (t) => {
  if (spawnSync("claude", ["--version"], { encoding: "utf8", timeout: 10000 }).error?.code === "ENOENT") {
    t.skip("未安裝 Claude CLI");
    return;
  }
  const result = spawnSync("claude", ["plugin", "validate", dir, "--profile", "directory", "--strict"], { encoding: "utf8", timeout: 30000 });
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
});
