---
title: "Trivy"
date: 2026-12-30
tags: [學習筆記, Trivy]
---

> [!tip] 三層、三個指令：掃描 → 修 → 重建（有改 Dockerfile 時）→ 再掃，直到歸零
> Trivy 是上線前的資安檢查工具，只查靜態內容，容器啟動後的行為不在範圍內。

| 層次 | 指令 | 掃什麼 | 這次抓到 | 結果 |
| --- | --- | --- | --- | --- |
| 映像檔（系統層） | `trivy image` | 系統套件的漏洞 | 66 個 | 0 |
| 專案資料夾（軟體專案層） | `trivy fs .` | 相依套件的漏洞、金鑰 | 1 組金鑰 | 0 |
| Dockerfile（封裝層） | `trivy config` | Dockerfile 的寫法 | 2 項沒過 | 0（1 項是接受風險） |

## 1. 映像檔：trivy image

```bash
trivy image cxcxc-web                            # 掃映像檔裡的系統套件
trivy image --severity HIGH,CRITICAL cxcxc-web   # 只看高風險和嚴重，逗號後面不能空格
```

- **錯誤**：很多漏洞，都是因為版本過舊
- **解決方法**：更新版本，改 `web/Dockerfile` 的第二個 `FROM`

```docker
# 換成新版，版本號要寫死，每次建置結果才會一致
FROM nginx:1.30.9-alpine
# 補上 nginx 映像檔還沒跟上的 Alpine 修補
RUN apk upgrade --no-cache
```

```bash
docker compose build    # 改了 Dockerfile 一定要重建，不然掃到的還是舊的
trivy image cxcxc-web   # 再掃一次，確認歸零
```

**表格怎麼看**

| 欄位 | 意思 |
| --- | --- |
| Library | 哪個套件有問題 |
| Vulnerability | 漏洞編號（CVE） |
| Severity | 嚴重度：LOW < MEDIUM < HIGH < CRITICAL |
| Installed Version | 現在裝的版本 |
| Fixed Version | 有值就代表有修補方法 |

**怎麼找到來源**：標題寫 alpine → 是作業系統套件的問題 → 作業系統是 `FROM` 帶進來的 → 看 Dockerfile 最後一個 `FROM`。

## 2. 專案資料夾：trivy fs

```bash
trivy fs .   # 掃整個資料夾的相依套件和金鑰；. 是目前這個資料夾，前面要空格
```

- **錯誤**：`.env` 裡有金鑰，被放進 repo
- **解決方法**：刪掉 `.env`，再把 `.env` 這個檔名寫進 `.gitignore`

```bash
rm .env                            # 刪掉含金鑰的檔案
printf '\n.env\n' >> .gitignore    # 在忽略名單最後加一行 .env；>> 是接在後面，> 會蓋掉整個檔案
trivy fs .                         # 再掃一次，.env 那列會消失
```

> [!warning]
> 刪掉檔案後，金鑰還留在 Git 的歷史紀錄裡。真的外洩時，第一件事是把金鑰**作廢並重新申請**。
> `.gitignore` 只對還沒被 Git 追蹤的檔案有效，已經 commit 過的要先刪掉。

## 3. Dockerfile：trivy config

```bash
trivy config web/   # 檢查 web 資料夾裡 Dockerfile 的寫法
```

**錯誤 1：沒有健康檢查（DS-0026，LOW）**

解決方法：在 Dockerfile 最後加上 `HEALTHCHECK`，讓 Docker 自動定時檢查。

```docker
# 從容器裡面連，所以是 80 不是 8080；連不上就回報失敗
HEALTHCHECK CMD wget -qO- http://127.0.0.1/healthz || exit 1
```

```bash
docker compose build   # 重建
docker compose up -d   # 在背景重新啟動；少了 -d 會佔住終端機
docker compose ps      # STATUS 要是 (healthy)，剛啟動顯示 starting 是正常的
```

**錯誤 2：容器用 root 身分執行（DS-0002，HIGH）**

- 被入侵時，對方的權限會很大
- 換成免 root 的映像檔，漏洞反而更多（講義實測超過百個），所以先不換
- 解決方法：把編號和理由寫進 `.trivyignore`，這叫**接受風險**

```
# 改用無 root 映像檔（nginx-unprivileged:alpine）漏洞反而超過百個，暫緩切換待上游收斂
DS-0002
```

再掃一次會是 0，但 root 的問題還在，只是不再報出來。

## 4. 留下紀錄

把三份結果做成報告，放在 `reports/` 資料夾，再推上 GitHub。

```bash
mkdir -p reports                              # 建立資料夾
trivy image -o reports/image.txt cxcxc-web    # -o 是把結果存成檔案
trivy fs -o reports/fs.txt .                  # 專案資料夾的報告
trivy config -o reports/config.txt web/       # Dockerfile 的報告
git add .                                     # 加入所有變更
git commit -m "chore: fix security issues and add reports"   # 存成一筆紀錄
git push                                      # 推上 GitHub
```

## 容易搞混

| 比較 | 差別 |
| --- | --- |
| `trivy fs` 和 `trivy config` | `fs` 查套件和金鑰；`config` 查設定寫法 |
| `.gitignore` 和 `.trivyignore` | 前者叫 Git 不要收哪些檔案；後者叫 Trivy 不要報哪些問題 |
| 表格裡的 `-` 和 `0` | `-` 是沒掃這項；`0` 是掃過而且乾淨 |
