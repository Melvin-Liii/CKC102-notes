---
title: 交付映像檔DockerHub
aliases: [Docker Hub, docker push, docker tag, docker login, 交付映像檔]
tags: [類型/實作, 課程/Container, 主題/指令]
source: raw/Container.md（4-1）；講義《從拉取到交付：容器指令講義》4-1
updated: 2026-12-17
description: 把自己做的 image 推上 Docker Hub（login → tag → push），讓別人一行 docker run 就能跑起來。
---

## 目標
v2 只在自己的 Codespace 裡，同事拿不到。推上 **Docker Hub**（大家都拿得到的 image 倉庫），同事**什麼都不用裝，一行指令就能跑**。
- 1-1 是 **pull 別人的** image；4-1 是 **push 自己的** image 讓別人 pull

## 步驟
| 比喻 | 步驟 |
|---|---|
| 申請帳號 | hub.docker.com → Sign up，記下 Username（一律小寫，例：melvinliii） |
| 證明身分 | `docker login` |
| 貼收件地址 | `docker tag` |
| 寄出 | `docker push` |
| 對方收貨 | `docker run` |
| 鎖門 | `docker logout` |

```bash
docker logout                                       # Codespace 預設存著 codespacesdev 帳號，先登出
docker login                                        # 用自己的帳號登入：開網址、輸入一次性代碼 → Login Succeeded
docker tag study-blog:v2 melvinliii/study-blog:v2   # 幫 v2 加上帳號（貼收件地址）
docker images                                       # 多一列 melvinliii/study-blog:v2，ID 跟 study-blog:v2 一樣
docker push melvinliii/study-blog:v2                # 推上 Docker Hub
docker run -d -p 8080:80 melvinliii/study-blog:v2   # 同事打這行：本機沒有就自動從 Docker Hub 拉下來再跑
docker logout                                       # 練習完登出
```
- 推完到 hub.docker.com → My Hub → study-blog：Tags 有 v2、可見度 Public
- 自己測試時本機已有這個 image，run 不會真的去拉；先 `docker rmi melvinliii/study-blog:v2` 拿掉名字再 run，才會看到 `Unable to find image locally` → 從 Hub 拉
- 8080 被 blog 佔著時，主機 port 改用 8082 之類沒人用的

## image 名字的結構
```text
melvinliii / study-blog : v2
   帳號       倉庫名稱    版本標籤
```
| 部分 | 用途 |
|---|---|
| `melvinliii/` | **誰的**：push 時推到哪個帳號（跟 GitHub 的 `Melvin-Liii/docker-study-blog` 一樣） |
| `study-blog` | **哪個倉庫** |
| `:v2` | **哪個版本**：同一個倉庫可放 v1、v2、v3…；pull／run 時指定要哪版 |
- 不寫版本標籤＝預設 `:latest`；倉庫裡沒有 latest 就會找不到

## docker tag 在做什麼
- `docker push` 只接一個名字，沒有地方另外填帳號 → Docker **只能從名字開頭**判斷推到哪裡
- `study-blog:v2` 沒有帳號，推不上去；`docker tag` 幫它**多取一個帶帳號的名字**
- **不是複製**：兩個名字 ID 一樣、大小一樣，不多佔空間
- 也可以在 build 時直接取好：`docker build -f Dockerfile.site -t melvinliii/study-blog:v2 .`

> [!tip] tag 這個字有兩個意思
> **版本標籤（名詞）**＝冒號後面的 `v2`；**`docker tag`（指令）**＝幫 image 取一個新的完整名字（帳號、倉庫、版本都能改）

## 查登入狀態
```bash
cat ~/.docker/config.json   # "auths" 裡有 https://index.docker.io/v1/ ＝已登入 Docker Hub；空的＝沒登入
```
- 提示字元不會顯示 Docker 登入狀態
- 登入資料存在 Codespace 裡沒加密 → 用完要 `docker logout`；用存取權杖登入的話，權杖外流要馬上到 Docker Hub 刪掉重建

## 容易搞混
| | 差別 |
|---|---|
| `pull` vs `push` | 從 Hub 拉下來／推上去 |
| `build -t` vs `tag` | build -t 是做 image 時取名；tag 是幫已有的 image 再加一個名字 |
| `rmi 名字` | image 有多個名字時只拿掉這個名字（Untagged）；最後一個名字被拿掉才真的刪 |

## 相關
- [[01-Docker基本操作]]
- [[02-Dockerfile與映像檔瘦身]]
