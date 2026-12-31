---
title: Docker基本操作
aliases: [Container, 容器, Docker, docker run, docker exec, 容器生命週期]
tags: [類型/實作, 課程/Container, 主題/指令]
source: raw/Container.md；講義《從拉取到交付：容器指令講義》1-1～2-2
updated: 2026-12-17
description: 容器是什麼、容器的生命週期（拉 image → 開 container → 連進去 → 檢測 → 保存資料 → 收掉），以及 docker run、-p、-v 的指令結構。
---

## 一、Container 是什麼
- **image（映像檔）**：打包好的環境，只能讀、不會變，像一份**範本**（食譜）
- **container（容器）**：用 image 跑起來的一份**實體**（照食譜煮出來的菜）；同一個 image 可以開很多個 container
- **跟虛擬機（VM）的差別**：VM 裡有一整套作業系統；container 和主機**共用核心**，只打包應用需要的東西 → 比 VM 輕、開得快
- **Docker Hub**：公開的 image 倉庫；指令沒寫網址時，Docker 預設去這裡拉

> [!tip] 分辨現在在哪裡
> 提示字元 `$` ＝ 主機（Codespace）；`#` ＝ container 裡面（`docker exec` 進去之後）
> 左邊檔案總管只顯示**主機**上的檔案

## 二、Container 的生命週期

### 1. 拉取 container 的 image（映像檔）
```bash
docker version                    # 先確認 Docker 能用：Client、Server 兩段都有版本號
docker pull node:22-slim          # 從 Docker Hub 拉 image；冒號左邊名稱、右邊標籤（22-slim＝Node 22 精簡版）
docker pull nginx                 # 沒寫標籤＝latest（最新版）
docker images                     # 列出主機上的 image（IMAGE、ID、DISK USAGE…）
```
- 名稱格式：官方 image 直接寫名字（`nginx`）；個人上傳的寫 `作者帳號/image名稱`
- `run` 時主機上沒有這個 image，會**自動去拉**，所以 pull 可以省略

### 2. 用 image 開 container
```bash
docker run node:22-slim node -v   # 用 node:22-slim 開一個容器，容器裡執行 node -v（印完版本就結束）
docker run -d --name web -p 8080:80 nginx   # 開一個在背景一直跑的網站容器（結構見第三節）
docker ps                         # 列出正在跑的 container（STATUS：Up）
docker ps -a                      # 列出全部 container，包含已結束的（STATUS：Exited）
```
- container 裡的程式結束，container 就跟著結束：`node -v` 做完就 Exited；nginx 是網站伺服器，會一直 Up
- **每次 `run` 都開一個新的 container**
- `Exited (0)`：括號裡 0 ＝正常做完才結束，不是當掉

### 3. 連進 container
**使用者：從網路連進去（`-p` 開門）**
- Codespaces 下方「連接埠」分頁 → 找主機的 port（例：8080）→ 地球圖示「在瀏覽器中開啟」
- 網址是 Codespaces 的轉發網址，不是 localhost；**不要按「設為公用」**

**管理者：進到 container 裡面（`exec`）**
```bash
docker exec -it web sh            # 進到正在跑的 web 裡，開一個終端機（提示字元變 #）
ls /usr/share/nginx/html          # 在容器裡：列出 nginx 放網頁的資料夾
cat /usr/share/nginx/html/index.html   # 印出首頁內容
exit                              # 離開容器回到主機（# 變回 $），容器繼續跑
```
| 部分 | 意思 |
|---|---|
| `exec` | 在**已經在跑**的 container 裡開一個 process（停掉的進不去） |
| `-it` | 互動模式：可以打字、看到回應（`-i` 保持輸入、`-t` 給一個終端機畫面） |
| `web` | 要進哪個 container（名字或 ID 都可以） |
| `sh` | 在 container 裡要執行的程式：shell（終端機） |

- 只打 `ls` 會列出 container 的根目錄 `/`（`bin etc usr var…`），container 裡有自己的一套小型 Linux

### 4. 檢測 container
```bash
docker logs web                   # 看 web 的紀錄：每有一次網頁請求多一行 GET / … 200（200＝成功）
docker logs -f web                # -f：持續追蹤新紀錄，Ctrl+C 只是停止看，不會停掉容器
```
- 排查順序：先 `logs` 看請求**有沒有進來**（連線問題）→ 有進來再 `exec` 進去看**檔案對不對**（網站內容問題）

### 5. 保存資料（`-v` 掛載）
- 在 container 裡改的東西，container **刪掉就跟著消失**；再 `run` 會是 image 原本的樣子
- 重要的資料放在**主機**，用 `-v` 接進 container
```bash
mkdir site                                                  # 在主機（$）建資料夾
echo "<h1>Hello from site folder</h1>" > site/index.html    # 放網頁
docker rm -f web                                            # -v 只能在 run 時給，所以舊的要刪掉重開
docker run -d --name web -p 8080:80 -v "$PWD/site":/usr/share/nginx/html nginx
```
- 之後改主機的 `site/index.html`，網頁重新整理就變；container 刪掉重開（同樣加 `-v`），內容還在

### 6. 停止／重開／刪除
```bash
docker stop web                   # 停下來：container 和設定都還在（STATUS：Exited）
docker start web                  # 把原本那個開回來，-p、名字等設定不用重打
docker rm web                     # 刪 container（要先 stop）
docker rm -f web                  # 強制刪：正在跑也能直接刪
docker rmi nginx                  # 刪 image（還有 container 在用就刪不掉）
```
> [!warning] 刪除順序
> 先 `rm` 刪 container，再 `rmi` 刪 image。有 container（即使 Exited）在用 image 時，`rmi` 會出現 `conflict: unable to delete … container … is using its referenced image`

## 三、指令結構：docker run
```bash
docker run -d --name web -p 8080:80 -v "$PWD/site":/usr/share/nginx/html nginx
#  docker run    用 image 開一個新 container
#  -d            在背景跑（終端機馬上可以繼續打）
#  --name web    取名字（同一台主機不能重複）
#  -p 8080:80    主機 port : 容器 port
#  -v 主機:容器   主機資料夾 : 容器裡的資料夾
#  nginx         用哪個 image（寫在選項後面）
```

### -p：主機 port : 容器 port（門，讓人連進來）
- **右邊（容器 port）**：由 image 決定，要**查**：Docker Hub 說明頁，或
  ```bash
  docker image inspect nginx --format '{{.Config.ExposedPorts}}'   # 印出 map[80/tcp:{}]＝容器用 80
  ```
- **左邊（主機 port）**：**自己挑**沒人用的（8080、8081、3000…），挑之前 `docker ps` 看 PORTS 欄；1024 以下避開

### -v：主機資料夾 : 容器資料夾（窗，讓容器看到主機的檔案）
```text
-v  "$PWD/site"  :  /usr/share/nginx/html
    主機的資料夾        容器裡的資料夾（nginx 固定去這裡拿網頁）
```
- `$PWD` ＝ 目前所在資料夾（例：`/workspaces/docker-study-blog`）；`-v` 左邊要寫完整路徑
- `-p`、`-v`、`--name` **只能在 `run` 時給**，container 開好就不能再補

## 四、完整流程範例：用 Docker 玩 DOS 遊戲
```bash
# 0. 到 Docker Hub 找 image、讀說明：查 port（-p 右邊）、要不要保存資料（-v）
docker pull marcelomusza/mulzatech-doom       # 1. 拉 image（作者帳號/image名稱，沒寫標籤＝latest）
docker images                                 #    確認有拉到
docker image inspect marcelomusza/mulzatech-doom --format '{{.Config.ExposedPorts}}'   # 2. 確認容器 port
docker run -d --name doom -p 8082:80 marcelomusza/mulzatech-doom   # 3. 開容器（8080 被 web 佔走，主機挑 8082）
docker ps                                     #    doom 的 STATUS 是 Up
#                                               4. 連接埠分頁 → 8082 → 在瀏覽器中開啟
docker rm -f doom                             # 5. 玩完刪 container
docker rmi marcelomusza/mulzatech-doom        #    不玩了連 image 一起刪，省空間
```

## 五、容易搞混
| 指令 | 差別 |
|---|---|
| `run` vs `start` | run 用 image **開新的** container，參數全部要打；start 把**原本那個**停掉的開回來 |
| `run` vs `exec` | run 開新 container；exec 進到**已經在跑**的 container |
| `stop` vs `rm` | stop 只是停下，container 還在；rm 才是刪掉 |
| `rm` vs `rmi` | rm 刪 container；rmi 刪 image；順序先 rm 再 rmi |
| `-p` vs `-v` | -p 接 port；-v 接資料夾；都是**左主機、右容器** |
| `ps` vs `ps -a` | ps 只列正在跑的；-a 列全部 |
| 容器名 vs image | `web` 是 container 的名字；`nginx` 是 image |

## 相關
- [[02-Dockerfile與映像檔瘦身]]（3-1、3-2：自己做 image、瘦身）
- [[03-交付映像檔DockerHub]]（4-1：推上 Docker Hub）
- [[終端機常用指令]]（pwd、mkdir、echo、ls、cat）
