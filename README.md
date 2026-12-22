# 紐西蘭幼教職缺

每天紐西蘭時間中午 12 點後，從 [Education Gazette](https://gazette.education.govt.nz/vacancies?sector=early-learning) 收集幼教職缺並更新網頁，新刊登會標示 NEW。

- `npm run collect`：立即收集一次，寫入 `site/data/jobs.json`
- `npm test`：執行測試
- `site/`：網頁；`.github/workflows/daily.yml`：每日排程與部署

「新刊登」指職缺編號在先前的收集中沒出現過；第一次收集則以 Gazette 的刊登日期判斷。
下架的職缺保留在資料中，不會刪除。只儲存職稱、機構、地區等事實與連結，不儲存廣告內文，因為內文版權屬於刊登者。

## 認證雇主名冊

`site/data/employers.json` 由人工維護，依[移民局名單](https://www.immigration.govt.nz/work/requirements-for-work-visas/approved-employers/accredited-employer-list/)查核後填寫：

```json
{ "orgs": ["Gazette 上的園名"], "status": "accredited", "legalName": "法定名稱", "checked": "2026-12-23" }
```

- `status`：`accredited`（已查到）或 `not-found`（名單未查到，不需 `legalName`）
- `orgs` 可用 `品牌名*` 套用到所有分園，僅限確定各分園屬於同一雇主時使用；完整園名優先

首次部署：在 GitHub 專案的 Settings → Pages，將 Source 設為 **GitHub Actions**。
