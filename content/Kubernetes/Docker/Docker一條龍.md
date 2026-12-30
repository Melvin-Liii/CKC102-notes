---
title: "Docker 一條龍：用「Melvin Cafe 網站」看懂全部指令"
date: 2026-12-18
tags: [學習筆記, Kubernetes, Docker]
description: 用一家咖啡店從頭走到尾：借現成的 → 放自己的網頁 → 打包 → 交給別人 → 一次管多個。
---

整理日期：2026-12-18 ｜ 範圍：容器講義 1-1～4-2、單元五 5-1～5-3 ｜ 一個例子從頭走到尾：借現成的 → 放自己的網頁 → 打包 → 交給別人 → 一次管多個

> [!tip] 怎麼讀這份
> 不用背指令。先看第一章的「大地圖」知道有哪幾樣東西，再看第二章學會「怎麼讀懂任何一行指令」，之後每一章都是同一家咖啡店往前走一步。每一行指令都會拆成**格式**，看久了就會發現：**其實只有幾種句型一直重複。**

## 第一章｜大地圖：只有 5 樣東西

![[Kubernetes/assets/docker-大地圖.png]]

| 東西 | 比喻 | 一句話 |
| --- | --- | --- |
| ① image | 冷凍包 | 打包好的環境（例：nginx:alpine＝裝好網頁伺服器的小 Linux） |
| ② Dockerfile | 食譜 | 寫著「從哪個 image 開始、放什麼進去」，用 build 做出自己的 image |
| ③ container | 熱好端上桌的一份菜 | 用 image run 出來、正在跑的東西；刪掉它，在裡面改的東西就沒了 |
| ④ Docker Hub | 大家共用的冷凍倉庫 | pull 拿別人的、push 放自己的 |
| ⑤ compose 檔 | 訂單 | 「A 餐和 B 餐一起上」：一次開多個容器、接到同一個網路 |

> [!tip] 兩個「接線」
> `-p 8080:80` ＝門（讓瀏覽器連進容器）；`-v 主機資料夾:容器資料夾` ＝窗（讓容器看到主機的檔案）。**兩個都是左邊主機、右邊容器。**

## 第二章｜怎麼讀懂任何一行指令（最重要的一章）

### 1. Docker 指令只有一種句型

```txt
docker   動詞   [選項 選項 …]   對象
         做什麼    怎麼做         對誰做（永遠放最後）
```

| 例子 | 動詞 | 選項 | 對象（最後） |
| --- | --- | --- | --- |
| `docker pull nginx:alpine` | pull 拉 | （沒有） | nginx:alpine |
| `docker stop cafe` | stop 停 | （沒有） | cafe |
| `docker run -d --name cafe -p 8080:80 nginx:alpine` | run 開容器 | -d、--name cafe、-p 8080:80 | nginx:alpine |
| `docker build -t cafe-site:v1 -f Dockerfile.cafe .` | build 做 image | -t cafe-site:v1、-f Dockerfile.cafe | .（材料資料夾） |

> [!tip] 讀指令三步驟
> ① 找 docker 後面的**動詞**（要做什麼）→ ② 看**最後一個字**（對誰做）→ ③ 中間的**選項**一個一個對照下表。

### 2. 選項的長相

| 長相 | 意思 | 例子 |
| --- | --- | --- |
| 一個減號＋一個字母 | 短選項（縮寫） | -d、-p、-v、-t、-f、-a |
| 兩個減號＋一個字 | 長選項（全名） | --name、--from |
| 後面**不接**值 | 開關：寫了就打開 | -d（背景跑）、-a（全部）、-it（互動） |
| 後面**要接**值 | 設定：選項＋空白＋值 | --name cafe、-p 8080:80、-t cafe-site:v1 |

| 選項 | 原文 | 意思 | 用在 |
| --- | --- | --- | --- |
| -d | detach | 放到背景跑，終端機可以繼續打 | run、compose up |
| --name | name | 幫**容器**取名 | run |
| -p | port | 主機 port:容器 port（門） | run |
| -v | volume | 主機資料夾:容器資料夾（窗） | run |
| -t | tag | 幫 **image** 取名（名稱:標籤） | build |
| -f | file | 用哪個檔案（哪份 Dockerfile／哪份 compose 檔） | build、compose |
| -a | all | 全部（包含已停止的） | ps |
| -it | interactive＋tty | 互動模式：可以在裡面打字 | exec |
| -f（在 logs 後） | follow | 持續追蹤；Ctrl+C 只是停止看 | logs |

### 3. 名字的格式

```txt
melvinliii / cafe-site : v1
   帳號        名稱      版本標籤
```

- **帳號**：只有推上 Docker Hub 時需要（官方 image 像 nginx 沒有帳號）
- **標籤**：不寫就是 `:latest`；名字差一個符號（- 和 .）就是不同的 image
- **容器名字**（--name）和 **image 名字**（-t）是兩回事：nginx:alpine 是 image，cafe 是用它開的容器

### 4. 冒號：永遠「左邊外面、右邊裡面」

| 寫法 | 左邊 | 右邊 |
| --- | --- | --- |
| `-p 8080:80` | 主機的 port（自己挑沒人用的） | 容器的 port（查 image 說明） |
| `-v "$PWD/site":/usr/share/nginx/html` | 主機的資料夾 | 容器裡的資料夾（查 image 說明） |
| `COPY site/ /usr/share/nginx/html/` | 主機的檔案（從材料資料夾算起） | image 裡的位置 |

### 5. 兩個特別的符號

| 符號 | 意思 |
| --- | --- |
| `.` | **目前所在的資料夾**（看提示字元 ➜ 後面，或打 pwd）。build 最後的 . ＝材料在這裡；COPY . . ＝整個專案複製到 WORKDIR |
| `$PWD` | 目前資料夾的**完整路徑**（/workspaces/docker-study-blog）。-v 左邊要完整路徑，就用它 |

## 第三章｜借現成的：先讓咖啡店網站跑起來（對應 1-1、1-2）

> [!note] 情境
> 你要幫 Melvin Cafe 架網站。先不寫任何東西，直接借現成的網頁伺服器 nginx 跑跑看。

```bash
docker pull nginx:alpine                          # ① 拉：從 Docker Hub 把 nginx 精簡版拿下來
docker images                                     # ② 看：主機上有哪些 image
docker run -d --name cafe -p 8080:80 nginx:alpine # ③ 開：用 nginx:alpine 開一個叫 cafe 的容器
docker ps                                         # ④ 查：正在跑的容器（STATUS＝Up）
```

**第 ③ 行拆解：**

```txt
docker run   -d   --name cafe   -p 8080:80   nginx:alpine
       動詞  背景  容器叫 cafe   門：主機8080→容器80   用哪個 image（最後）
```

- 連接埠分頁 → 8080 → 看到 **Welcome to nginx!**
- -p 右邊的 80 怎麼知道：查 Docker Hub 說明，或 `docker image inspect nginx:alpine --format '{{.Config.ExposedPorts}}'`

```bash
docker stop cafe       # 停下：容器還在、設定還在，8080 先放開
docker start cafe      # 開回原本那個（不用重打參數）
docker rm -f cafe      # 刪掉容器（-f＝正在跑也強制刪）
docker rmi nginx:alpine   # 刪 image（要先刪用它的容器）
```

| 容易搞混 | 差別 |
| --- | --- |
| run vs start | run 用 image 開**新的**容器；start 把**原本那個**停掉的開回來 |
| stop vs rm | stop 只是停；rm 才是刪 |
| rm vs rmi | rm 刪容器；rmi 刪 image；順序先 rm 再 rmi |
| ps vs ps -a | 只列正在跑的／全部 |

## 第四章｜放自己的網頁、出問題怎麼查（對應 2-1、2-2）

> [!note] 情境
> 老闆要首頁寫「今日拿鐵 80 元」。網頁要放在**主機**上，用 -v 接進容器——因為容器刪掉，在裡面改的東西就沒了。

```bash
mkdir site                                                # 在主機建資料夾（$ 提示字元）
echo "<h1>Melvin Cafe - Latte 80</h1>" > site/index.html  # 寫首頁（> ＝寫進檔案、蓋掉原內容）
docker rm -f cafe                                         # -v 只能在 run 時給 → 舊的刪掉重開
docker run -d --name cafe -p 8080:80 -v "$PWD/site":/usr/share/nginx/html nginx:alpine
```

**拆解：**

```txt
docker run -d --name cafe -p 8080:80   -v "$PWD/site" : /usr/share/nginx/html   nginx:alpine
                                       窗：主機的 site  →  nginx 讀網頁的地方
```

- 重新整理 → **Melvin Cafe - Latte 80**；之後直接改主機的 site/index.html，重新整理就變
- （首頁先用英文：nginx 預設沒宣告中文編碼，中文可能變亂碼）

**出問題時的排查順序：先看紀錄、再進去看**

```bash
docker logs cafe              # 看紀錄："GET / HTTP/1.1" 200 ＝有請求進來、成功
docker exec -it cafe sh       # 走進容器（$ 變成 #）
ls /usr/share/nginx/html      # 在容器裡看網頁檔案
exit                          # 回到主機（# 變回 $），容器繼續跑
```

| 容易搞混 | 差別 |
| --- | --- |
| run vs exec | run 開新容器；exec 走進**已經在跑**的容器 |
| $ vs # | $＝主機（左邊檔案總管看得到的）；#＝容器裡面 |
| -p vs -v | -p 接 port（門）；-v 接資料夾（窗） |

## 第五章｜打包成自己的 image（對應 3-1、3-2、5-1）

> [!note] 情境
> 要把網站交給分店。用 -v 的話，分店還得有你的 site 資料夾；所以要把網頁**直接放進 image**，變成一包自己的冷凍包。

**寫食譜**：在專案最上層新增 `Dockerfile.cafe`

```dockerfile
FROM nginx:alpine                  # 從現成的 nginx 開始
COPY site/ /usr/share/nginx/html/  # 把主機的 site 資料夾內容，複製進 nginx 放網頁的地方
EXPOSE 80                          # 註明這個容器用 80（只是說明，真正開門還是 -p）
```

**照食譜做：**

```bash
docker build -t cafe-site:v1 -f Dockerfile.cafe .
docker images cafe-site                              # 先確認名字對，再 run
docker run -d --name cafe2 -p 8081:80 cafe-site:v1   # 用自己的 image 開（8080 被 cafe 佔著 → 8081）
```

**build 拆解：**

```txt
docker build   -t cafe-site:v1    -f Dockerfile.cafe    .
       動詞    做好叫什麼（tag）   照哪份食譜（file）   材料在哪（一定要寫）
```

> [!tip] 口訣
> 「取名（-t）、食譜（-f）、材料（.）」。食譜就叫 Dockerfile 且在最上層時，-f 可省。COPY 只拿得到**材料資料夾裡**的東西，所以材料通常給 .（專案最上層）。

**Dockerfile 關鍵字**

| 關鍵字 | 意思 | 什麼時候執行 |
| --- | --- | --- |
| FROM | 從哪個 image 開始 | — |
| COPY 主機 image | 把檔案放進 image | build 時 |
| RUN 指令 | 做 image 時執行（裝套件、檢查設定） | **build 時**，一次 |
| CMD [...] | 容器啟動時要做的事（nginx 本來就有，不用寫） | **run 時**，每次 |
| EXPOSE | 註明用哪個 port | — |
| WORKDIR | 之後在哪個資料夾做（像 cd） | — |

> [!tip] 網站要先「做出來」才能放進去時（部落格的情況）→ 兩段式
> 第一段 `FROM node:22-slim AS build` 在「廚房」用 Quartz 把文章建成網頁；第二段 `FROM nginx:alpine` 換一個乾淨的小盒子，`COPY --from=build …/public …/html` 只搬成品。結果 1.53GB → 105MB。咖啡店網站是現成的 HTML，不用廚房，一段就夠。

| 容易搞混 | 差別 |
| --- | --- |
| COPY vs -v | COPY：build 時複製進 image（交給別人用）；-v：run 時借主機資料夾（自己開發用） |
| -t vs --name | -t 幫 image 取名（build）；--name 幫容器取名（run） |
| RUN vs CMD | 做菜時 vs 端上桌後 |

## 第六章｜交給別人：推上 Docker Hub（對應 4-1）

> [!note] 情境
> 分店的電腦上什麼都沒有。把 cafe-site 推上 Docker Hub，分店一行指令就能開。

```bash
docker logout                                     # 先登出 Codespace 預設帳號（codespacesdev）
docker login                                      # 用自己的帳號登入（開網址、輸入一次性代碼）
docker tag cafe-site:v1 melvinliii/cafe-site:v1   # 幫同一個 image 多取一個帶帳號的名字（收件地址）
docker push melvinliii/cafe-site:v1               # 推上去
docker logout                                     # 用完登出
```

**tag 拆解：**

```txt
docker tag   cafe-site:v1   melvinliii/cafe-site:v1
       動詞   原本的名字      新加的名字（多了帳號）——不是複製，ID 一樣
```

**分店只要打：**

```bash
docker run -d -p 8080:80 melvinliii/cafe-site:v1   # 本機沒有 → 自動從 Docker Hub 拉下來再跑
```

| 容易搞混 | 差別 |
| --- | --- |
| GitHub 帳號 vs Docker Hub 帳號 | Melvin-Liii（提示字元）vs melvinliii（image 名字開頭） |
| logout vs rmi | logout 影響能不能 push；rmi 影響本機有沒有 image |
| pull vs push | 拿下來 vs 推上去 |

## 第七章｜一次管多個：網站＋自動檢查（對應 4-2、5-3）

> [!note] 情境
> 老闆怕網站掛掉沒人發現，要一個「每 10 秒檢查一次」的小幫手。兩個容器一個一個 run 容易漏，改寫成一份 compose 檔。

在專案最上層新增 `compose.cafe.yaml`（**縮排用空白，縮排決定誰屬於誰**）：

```yaml
name: cafe                          # 專案名 → 網路叫 cafe_default
services:                           # 底下是要開的服務
  web:                              # 服務 1：網站
    build:                          # ＝ docker build
      context: .                    #   材料（＝最後的 .）
      dockerfile: Dockerfile.cafe   #   食譜（＝ -f）
    ports:
      - "8080:80"                   # ＝ -p 8080:80
  checker:                          # 服務 2：檢查小幫手
    image: curlimages/curl          # 用現成的 curl image（不用 build）
    command: sh -c 'while true; do curl -s -o /dev/null -w "%{http_code}\n" http://web/; sleep 10; done'
```

| compose 檔 | 等於 docker 指令的 |
| --- | --- |
| services 底下的名字（web、checker） | 服務名（logs、stop 後面接它） |
| container_name | --name（沒寫就自動取：專案名-服務名-1） |
| build: context／dockerfile | docker build 的 . 和 -f |
| image | run 最後那個 image |
| ports | -p |
| volumes | -v |
| command | 容器啟動後做的事（蓋掉原本的 CMD） |

```bash
docker compose -f compose.cafe.yaml up -d           # 一行開（第一次會先 build web）
docker compose -f compose.cafe.yaml ps              # 看這份檔開的容器
docker compose -f compose.cafe.yaml logs checker    # 每 10 秒一行 200 ＝網站活著；000 ＝連不上
docker compose -f compose.cafe.yaml down            # 一行收（容器＋網路）
```

**compose 指令拆解：**

```txt
docker compose   -f compose.cafe.yaml   up -d
       動詞(兩個字)  用哪份編排檔          做什麼（up／ps／logs 服務名／down）
                 （檔名剛好叫 compose.yaml 時 -f 可省）
```

> [!warning] localhost 陷阱
> checker 的網址寫 `http://web/`，不是 localhost:8080。在**容器裡**，localhost＝那個容器自己；8080 是主機的門，容器之間不走。同一份 compose 檔的服務接在同一個網路，**直接用服務名字**找對方，連的是對方自己的 80。

## 第八章｜整條路回顧

| 階段 | 做什麼 | 核心指令 | 講義 |
| --- | --- | --- | --- |
| 借現成的 | 拉 image、開容器、看網頁 | pull → run -d --name -p → ps → stop/start/rm | 1-1、1-2 |
| 放自己的網頁 | 主機資料夾接進去、查問題 | run … -v → logs → exec -it … sh | 2-1、2-2 |
| 打包 | 寫食譜、做自己的 image | Dockerfile → build -t -f . → run | 3-1、3-2、5-1 |
| 交付 | 推上 Docker Hub 給別人 | login → tag → push → （對方）run | 4-1 |
| 一次管多個 | 寫訂單、一行開收 | compose -f 檔 up -d／ps／logs／down | 4-2、5-3 |

## 第九章｜所有指令格式總表

| 格式 | 一句話 |
| --- | --- |
| `docker pull 名稱:標籤` | 拉 image |
| `docker images [名稱]` | 列 image |
| `docker run -d --name 容器名 -p 主機:容器 [-v 主機:容器] image` | 開容器（image 永遠最後） |
| `docker ps [-a]` | 列容器 |
| `docker stop／start 容器名` | 停／開回來 |
| `docker rm [-f] 容器名` | 刪容器 |
| `docker rmi image` | 刪 image（先刪容器） |
| `docker logs [-f] 容器名` | 看紀錄 |
| `docker exec -it 容器名 sh` | 走進容器；exit 出來 |
| `docker build -t 名稱:標籤 [-f 食譜] .` | 做 image |
| `docker login／logout` | 登入／登出 Docker Hub |
| `docker tag 舊名 帳號/名稱:標籤` | 多取一個名字 |
| `docker push 帳號/名稱:標籤` | 推上去 |
| `docker compose [-f 檔] up -d／ps／logs 服務名／down` | 照編排檔開、看、收 |

| Linux 小指令 | 一句話 |
| --- | --- |
| `pwd` ／ `ls 資料夾` ／ `cat 檔案` | 我在哪／裡面有什麼／印出內容 |
| `mkdir 資料夾` | 建資料夾 |
| `echo "文字" > 檔案` | 把文字寫進檔案（蓋掉） |
| `mv 來源 目的地` ／ `rm -rf 資料夾` | 移動／刪除（不能復原） |
| `curl 網址` | 在終端機連網址、印出內容 |

## 第十章｜練習：自己讀讀看（答案在下面）

用第二章的三步驟（動詞 → 最後一個字 → 中間選項），說出每一行在做什麼。

```bash
① docker run -d --name shop -p 9000:80 nginx:alpine
② docker build -t menu:v2 -f web/Dockerfile .
③ docker exec -it shop sh
④ docker run -d --name shop -p 9000:80 -v "$PWD/menu":/usr/share/nginx/html nginx:alpine
⑤ docker compose -f compose.shop.yaml logs checker
```

> [!success]- 答案（點開看）
> | # | 答案 |
> | --- | --- |
> | ① | 用 nginx:alpine 開一個叫 shop 的容器，在背景跑，主機 9000 接容器 80 |
> | ② | 照 web 資料夾裡的 Dockerfile，用目前資料夾當材料，做出一個叫 menu、版本 v2 的 image |
> | ③ | 走進正在跑的 shop 容器，開一個可以打字的終端機 |
> | ④ | 同 ①，再把主機的 menu 資料夾接到 nginx 放網頁的地方（網頁從主機借來看） |
> | ⑤ | 看 compose.shop.yaml 這份編排檔裡，服務 checker 的紀錄 |

> [!tip] 看到不認識的選項
> 打 `docker 動詞 --help`（例：`docker run --help`）會列出所有選項的說明。
