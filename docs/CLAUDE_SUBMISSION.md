# Claude 官方目錄送審

準備兩份送審項目，先提交遠端 connector，再提交連到同一網址的 plugin bundle。

| 項目 | 送審設定 |
|---|---|
| MCP connector | `https://data.openfun.tw/mcp` |
| Plugin bundle | Repository：`openfunltd/openfun-database-ai-plugins`；Plugin path：`claude`；Branch：`main`（變更合併後） |

Plugin 的連線設定在 `claude/.mcp.json`，與 connector 的網址完全相同。送審來源是 GitHub 中的 plugin 資料夾；`npm run pack:claude-plugin` 另產生 `dist/openfun-claude-plugin.zip` 供本機檢查。桌面 `.mcpb` 可繼續直接安裝，但不能當成獨立 connector 送進官方目錄。

## 工具標記

網站專案的五個遠端工具已有可讀的頂層 `title`，以及 `annotations.readOnlyHint: true`。另標示 `destructiveHint: false`、`idempotentHint: true`、`openWorldHint: false`（只查歐噴資料庫）。

唯讀提示供 Claude 判斷是否要求確認；實際提示仍受使用者、組織及對話權限設定影響，不保證每次都免確認。

## 送審前需完成

- 送審前複查公開 `/mcp` 的 `tools/list`，確認五個工具均有標題與唯讀標記。
- 完成 OAuth：目前查詢與統計需要 Bearer Token；官方要求需驗證的 connector 使用 OAuth，不能將 Token 放在 plugin 檔案或網址中代替。
- 在 Claude 實際連接並逐一使用五個工具，完成帳號授權與查詢驗收。
- 在送審入口填入支援聯絡方式、圖示及隱私說明，完成官方驗證與審查。

Plugin 已包含現有圖示與 [隱私及使用條款](https://data.openfun.tw/terms) 連結；政策內容與送審資料仍須由發布者確認。這些原始碼與套件準備不等於已部署、送審或上架。

官方依據：[Connector 送審](https://claude.com/docs/connectors/building/submission)、[工具標記與確認提示](https://claude.com/docs/connectors/building/review-criteria)、[Plugin 格式](https://claude.com/docs/plugins/build)、[Plugin 送審](https://claude.com/docs/plugins/submit)。
