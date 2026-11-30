# 歐噴資料庫

在 Claude 中用中文搜尋台灣公共資料、查詢記錄與分組統計，並取得資料集來源、欄位與使用說明。

## 連線與使用

這個外掛連到 `https://data.openfun.tw/mcp`，與歐噴 MCP connector 使用同一個網址。在 Claude 網頁聊天、桌面版 Chat 或 Cowork 安裝後，於外掛的 Connectors 分頁加入或連接「歐噴資料庫」。不需要另外安裝 skill 或桌面 MCPB。

搜尋與閱讀指引可免 Token 使用；查詢記錄與統計需要歐噴 API Token。網站目前使用 Bearer Token，尚未提供 OAuth 登入；只有提供 Request headers 設定的連接器畫面，才能設定 `Authorization: Bearer <你的 Token>`。Token 請到 https://data.openfun.tw/user 建立，不要貼進聊天或網址。沒有該設定欄位時，請使用桌面擴充套件。

Claude Code 會直接連線，沒有上述 Connectors 分頁。目前這份 plugin 沒有提供 Claude Code 的 Token 設定，因此在 Claude Code 中僅支援搜尋與閱讀指引；透過此 plugin 查詢記錄及分組統計暫不支援。

設定完成後，在新聊天問：

> 請檢查歐噴資料庫的設定是否正常。

確認時應實際執行查詢；只成功搜尋或讀取指引，不代表已可使用需 Token 的工具。

## 可以問什麼

- 幫我查「開放文化基金會」出現在哪些資料集，附上來源。
- 查詢指定年度、地區的統計數值，先確認欄位及單位。
- 統計各縣市符合條件的登記家數，說明資料範圍與限制。

## 工具與資料處理

提供 `openfun_guide`、`openfun_search`、`openfun_query`、`openfun_agg`、`openfun_skill` 五個唯讀工具，不會修改歐噴資料。本套件不包含本機執行程式或完整 Excel 匯出功能。

連接器會透過 HTTPS 將查詢與驗證資訊送到歐噴資料庫；請勿分享 Token 或含 Token 的設定截圖。資料涵蓋範圍、更新時間及授權依各資料集說明為準。

服務方蒐集的資料、API 使用紀錄及隱私權利行使方式，見[使用者條款](https://data.openfun.tw/terms)第八至十節。

English summary: OpenFun provides read-only access to Taiwan public datasets through a remote MCP connector. Search for datasets and entities, inspect field definitions, retrieve filtered records, and calculate grouped statistics. Record queries and aggregation require authentication. The connector currently uses bearer tokens; OAuth integration and end-to-end Claude web authentication still need to be completed before public directory submission.

使用問題請至 https://github.com/openfunltd/openfun-database-ai-plugins/issues 回報，勿附上 Token。套件授權：MIT。
