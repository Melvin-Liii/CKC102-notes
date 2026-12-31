---
title: Dockerfile與映像檔瘦身
aliases: [Dockerfile, docker build, dockerignore, Dockerfile.site, 兩段式建置, multi-stage, 建置快取]
tags: [類型/實作, 課程/Container, 主題/指令]
source: raw/Container.md（主題3）；講義《從拉取到交付：容器指令講義》3-1～3-2
updated: 2026-12-17
description: 用 Dockerfile 把部落格做成自己的 image（v1），再用 .dockerignore 和兩段式 Dockerfile 做出瘦身正式版（v2）。
---

## 3-1 用 Dockerfile 做出自己的 image

**目標**：之前用的都是別人做好的 image（nginx、node）。這次照 Dockerfile 把**自己的部落格**做成 image，用它開容器。
- **Dockerfile**：做 image 的食譜（一行一個步驟）
- **docker build**：照食譜做出 image
- v1 裡面是 **Node＋Quartz＋文章**，容器啟動後跑 Quartz 預覽伺服器（聽 8080）；不是 nginx

```bash
cat Dockerfile                                         # 先看食譜
docker build -t study-blog:v1 .                        # 照 Dockerfile 做出 image
docker run -d --name blog -p 8080:8080 study-blog:v1   # 用做出來的 image 開容器（Quartz 聽 8080）
docker logs -f blog                                    # 持續看紀錄，出現 Started a Quartz server 就能開網頁；Ctrl+C 只是停止看
```

### docker build 指令格式
```text
docker build  -t 名稱:標籤  [-f 哪份Dockerfile]  材料資料夾
docker build  -t study-blog:v1                  .
```
| 部分 | 意思 |
|---|---|
| `-t study-blog:v1` | 幫做好的 image 取名 study-blog、版本標籤 v1 |
| `-f 檔名` | 指定用哪份 Dockerfile；不寫＝用材料資料夾裡叫 `Dockerfile` 的檔案 |
| `.` | **材料資料夾**＝目前資料夾；Dockerfile 的 COPY 從這裡拿檔案。不能漏打 |

### Dockerfile 五個關鍵字
| 關鍵字 | 意思 |
|---|---|
| `FROM` | 從哪個 image 開始做 |
| `WORKDIR` | 之後在容器的哪個資料夾工作（類似 cd） |
| `COPY 主機 容器` | 把主機檔案**複製進 image**（跟 -v 接線不同） |
| `RUN` | **做 image 時**執行的指令（裝東西），只跑一次 |
| `CMD` | **容器啟動時**要做的事 |

## 3-2 映像檔的瘦身與加速

**目標**：v1 有 1.53GB，同事下載很久；但同事只想**看網站**，不需要 Node 和套件。所以做一個只有「nginx＋做好的網頁」的正式版 v2。

### 1. 先量出問題
```bash
docker images study-blog          # 看大小：v1 ＝ 1.53GB
docker build -t study-blog:v1 .   # 改一篇文章後重建：觀察 CACHED（建置快取）
```
- **建置快取**：Docker 記住每一步的結果，材料沒變就直接沿用（顯示 CACHED）；從第一個有變的步驟開始重做
- **順序原則**：越少變動的放越前面 → 先複製套件清單、裝套件，最後才 `COPY . .` 複製文章；每天改文章時，最慢的裝套件步驟都能跳過

### 2. .dockerignore：不送給 Docker 的東西
`COPY . .` 會把整個資料夾複製進去。在專案最上層新增 `.dockerignore`（跟 Dockerfile 同一層，寫法同 .gitignore）：
```text
node_modules
public
.git
.quartz-cache
```
| 東西 | 為什麼不包 |
|---|---|
| node_modules | image 裡會自己 `npm install` 一份 |
| public | 建置時會重新產生 |
| .git | 版本紀錄，網站用不到又很大 |
| .quartz-cache | 暫存檔 |
- 機密（例如 `.env`）也絕對不能包：推上 Docker Hub 後別人下載就看得到

### 3. Dockerfile.site：兩段式（multi-stage）正式版
**想法**：第一段在「廚房」把網站**做出來**，第二段只把**做好的網頁**搬進一個很小的 nginx 盒子。最後的 image 只留第二段，Node 和套件都不會帶走。

```dockerfile
# ── 第一段：廚房（用完就丟）──
FROM node:22-slim AS build                     # 從有 Node 的 image 開始，這一段取名 build
WORKDIR /usr/src/app                           # 在容器的 /usr/src/app 裡工作
COPY package.json package-lock.json ./         # 先複製套件清單（少變動放前面，吃得到快取）
RUN npm install                                # 照清單裝套件
COPY . .                                       # 複製整個專案（.dockerignore 列的不會進來）
RUN npx quartz build                           # 把文章建成網站，成品在 /usr/src/app/public

# ── 第二段：真正交出去的 image ──
FROM nginx:alpine                              # 換成很小的 nginx（alpine＝精簡版）
COPY --from=build /usr/src/app/public /usr/share/nginx/html   # 只從 build 那段搬「成品」到 nginx 放網頁的位置
# 不用寫 CMD：nginx 本來就會在 80 送網頁
```
> [!warning] npm install，不是 npm ci
> 講義寫 `RUN npm ci`。`npm ci` 會嚴格照 `package-lock.json` 安裝，但範本的 lock 檔跟 `package.json` 沒同步，會失敗；改用 `npm install`（對不上會自己補齊）。
> `package.json`＝要裝哪些套件；`package-lock.json`＝確切裝哪個版本。

> [!tip] 檔名大小寫
> Linux 分大小寫：`-f` 後面要跟實際檔名一字不差（`Dockerfile.site` 和 `dockerfile.site` 是不同檔案）。

### 4. 做出 v2、比大小、跑起來
```bash
docker build -f Dockerfile.site -t study-blog:v2 .   # 用 Dockerfile.site 再做一個 image，取名 v2
docker images study-blog                             # v1 1.53GB → v2 105MB
docker run -d --name site -p 8081:80 study-blog:v2   # 用 v2 開容器（nginx 聽 80；8080 被 blog 佔走所以主機用 8081）
```

| | v1（Dockerfile） | v2（Dockerfile.site） |
|---|---|---|
| 裡面有什麼 | Node＋套件＋Quartz＋文章 | nginx＋做好的網頁 |
| 誰送網頁 | Quartz 預覽伺服器 | nginx |
| 容器 port | 8080 | 80 |
| 大小 | 1.53GB | 105MB |
| 用途 | 寫作預覽 | 交給同事的正式版 |

## 容易搞混
| | 差別 |
|---|---|
| `RUN` vs `CMD` | RUN 在做 image 時跑；CMD 在容器啟動時跑 |
| `COPY` vs `-v` | COPY 是 build 時複製進 image；-v 是 run 時把主機資料夾接進容器 |
| `npm ci` vs `npm install` | ci 嚴格照 lock 檔，對不上就停；install 會自己補齊 |
| `.gitignore` vs `.dockerignore` | 不交給 Git／不交給 Docker |

## 相關
- [[01-Docker基本操作]]
- [[03-交付映像檔DockerHub]]
