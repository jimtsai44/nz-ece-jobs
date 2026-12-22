# 紐西蘭幼教職缺

每天紐西蘭時間中午 12 點後，從 [Education Gazette](https://gazette.education.govt.nz/vacancies?sector=early-learning) 收集幼教職缺並更新網頁，新刊登會標示 NEW。

- `npm run collect`：立即收集一次，寫入 `site/data/jobs.json`
- `npm test`：執行測試
- `site/`：網頁；`.github/workflows/daily.yml`：每日排程與部署

「新刊登」指職缺編號在先前的收集中沒出現過；第一次收集則以 Gazette 的刊登日期判斷。
下架的職缺保留在資料中，不會刪除。只儲存職稱、機構、地區等事實與連結，不儲存廣告內文，因為內文版權屬於刊登者。

首次部署：在 GitHub 專案的 Settings → Pages，將 Source 設為 **GitHub Actions**。
