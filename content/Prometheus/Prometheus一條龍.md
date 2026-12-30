---
title: "Prometheus 一條龍：用「Melvin Cafe 網站」看懂整門監控課"
date: 2026-12-18
tags: [學習筆記, Prometheus, 監控]
description: 開店 → 開後門帳本 → 請翻譯 → 總部定時抄 → 看帳 → 出事自己叫。
---

整理日期：2026-12-18 ｜ 範圍：服務監控的主流路線-Prometheus 1-1～3-2（動作 01～29） ｜ 一個例子從頭走到尾：開店 → 開後門帳本 → 請翻譯 → 總部定時抄 → 看帳 → 出事自己叫

> [!tip] 怎麼讀這份
> Docker 課時，Melvin Cafe 已經把網站做好、裝進容器。這門課接著往下走：**店開了，老闆不可能一直盯著，要讓系統幫忙顧店。**
>
> 先看第一章的大地圖，知道有哪 5 樣東西；再看第二章，學會讀懂三種寫法（compose 指令、YAML 設定檔、查詢）。後面每一章都是同一家店往前走一步。
>
> **對照講義**：這份把名字換成咖啡店的，講義的 `cxcxc-web`＝這裡的 `cafe-web`，`CxcxcWebDown`＝`CafeWebDown`，以此類推。名字自己取，格式完全一樣。換名字還看得懂，就代表你真的懂了。

## 第一章｜大地圖：只有 5 樣東西

把一台機器想成一棟商場，每個程式住一間店面，**「埠」就是店面的門牌號碼**。整門課出現的 4 個數字都是門牌：

![[Prometheus/assets/prometheus-大地圖.png]]

| 東西 | 比喻 | 寫在哪個檔 |
| --- | --- | --- |
| ① 網站 cafe-web | 店面 | compose.yaml（開店）＋ web/default.conf（店規） |
| ② 狀態頁 /stub_status | 後門的帳本 | web/default.conf 的第二個 server |
| ③ exporter | 翻譯 | compose.yaml（SCRAPE_URI 告訴它帳本在哪） |
| ④ Prometheus | 總部 | compose.yaml（搬進來）＋ prometheus.yml（工作單） |
| ⑤ 告警規則 | 總部的警報條件 | alert-rules.yml |

## 第二章｜三種寫法，學會就讀得懂整門課

### 寫法一：compose 指令（只有一種句型）

```txt
docker compose   動詞      [服務名]
                 做什麼    對誰做（不寫＝整份 compose 全部）
```

| 動詞 | 意思 | 什麼時候用 |
| --- | --- | --- |
| up -d | 照 compose.yaml 開；只開新加的、只重建有改的。-d＝背景跑（detach） | 第一次開、加了服務、**改了 ports** |
| ps | 列出這份 compose 的容器狀態（process status） | 每次開完都要確認 |
| restart 服務名 | 重啟一個服務 | 只改了掛進去的設定檔 |
| stop／start 服務名 | 停掉／開回一個服務，容器還在 | 模擬故障、救回來 |
| down | 移除全部容器和網路，設定檔留著 | 收工 |

### 寫法二：YAML 設定檔（三條規則）

```yaml
名稱: 值          # 規則 1：冒號左邊是欄位，右邊是值（冒號後要空一格）
上層:
  下層: 值        # 規則 2：往右縮排＝屬於上面那一項；只能用空格，要對齊
  - 項目一        # 規則 3：- 開頭＝清單裡的一項
  - 項目二
```

> [!tip] 左邊的欄位名稱固定、一個字都不能改；右邊的值才是自己決定。
> 縮排錯一格，意思就變了（例如 summary 沒縮在 annotations 底下，整個規則檔都讀不進去）。

### 寫法三：查詢（PromQL，在 Query 頁打）

```txt
名稱                    # 句型 1：直接打名稱 ＝ 這個數字現在多少
rate(名稱[時間])         # 句型 2：累計數換成「這段時間平均每秒多少」；時間：s 秒、m 分、h 時
查詢 比較符號 數字        # 句型 3：== 等於、!= 不等於、> 大於、< 小於；只列出符合的，沒有就是空白
```

答案的格式永遠是：`名稱{標籤="…", 標籤="…"} 數值`。大括號裡的標籤是總部抄回來時自動貼的：`job`＝工作單上的工作名稱，`instance`＝從哪個門牌抄的。

## 第三章｜開店：Melvin Cafe 網站上線（講義 1-1）

> [!note] 問題
> 要監控網站，先得有網站在跑，而且知道它從哪個門對外。

```yaml
name: melvin-cafe                    # 這棟商場叫 melvin-cafe，容器名字都會帶它
services:                            # 以下是店面名單
  cafe-web:                          # 第一間：網站（之後別人用這個名字找它）
    image: nginx:1.30.9-alpine       # 它是誰：nginx，鎖定版本
    ports:
      - "8080:80"                    # 左＝商場外的門牌 8080，右＝店裡的門 80（nginx 預設）
    volumes:
      - ./web/default.conf:/etc/nginx/conf.d/default.conf:ro   # 把店規放進去，:ro 唯讀
      - ./web/html:/usr/share/nginx/html:ro                    # 把菜單網頁放進去
```

```bash
docker compose up -d     # 開店
docker compose ps        # STATUS 是 Up、PORTS 有 8080->80 → 開好了
```

然後從「連接埠」分頁打開 8080，站在客人的位置看一次：網頁出來了才算真的開店。

## 第四章｜開後門帳本（講義 1-2，動作 05～06）

> [!note] 問題
> 網站不會主動告訴你「我還活著、今天來了幾個客人」。nginx 其實自己有在記，但帳本**不能放在大門給客人看** → 另開一個後門 8081，只給自己人。

**web/default.conf**（店規：每個 `server { }` 就是一個門的規矩）

```nginx
server {                          # 大門的規矩
    listen 80;                    # 守 80 號門（商場外看到的是 8080）
    root /usr/share/nginx/html;   # 客人進來給看菜單網頁
    index index.html;
}
server {                          # 後門的規矩
    listen 8081;                  # 守 8081 號門
    location /stub_status {       # 有人走到 /stub_status
        stub_status;              # 就把帳本給他看
    }
}
```

**compose.yaml**：cafe-web 的 ports 多開一個門 `- "8081:8081"`，然後 `docker compose up -d`（改了門一定要 up -d，restart 不會開新門）。

```txt
Active connections: 2             # 現在店裡 2 個人
server accepts handled requests
 3 3 4                            # 第三個數字＝開店到現在來過 4 次 ← 最重要
Reading: 0 Writing: 1 Waiting: 1
```

## 第五章｜請翻譯（講義 1-2，動作 07～10）

> [!note] 問題
> 帳本是 nginx 自己的寫法（3 3 4），總部 Prometheus **看不懂** → 請 nginx 官方做好的翻譯 exporter，告訴它帳本在哪就好。

```yaml
  cafe-exporter:                                      # 第二間：翻譯
    image: nginx/nginx-prometheus-exporter:1.5.1
    environment:                                      # 交代它的工作
      SCRAPE_URI: http://cafe-web:8081/stub_status    # 去「cafe-web 的後門 8081」讀帳本；用名字就找得到
    ports:
      - "9113:9113"                                   # 它的門牌；翻好的放在 9113/metrics
    depends_on:
      - cafe-web                                      # 網站先開，它才開（沒店就沒帳可讀）
```

```txt
# 9113/metrics 上，翻好的長這樣：# HELP＝說明，# TYPE＝種類，下一行＝名稱 數字
nginx_up 1                       # 翻譯每次「即時」去後門讀：讀得到寫 1、讀不到寫 0（不是預設值）
nginx_http_requests_total 17     # 累計來客數，只會往上加（counter）
# 開頭一大堆 go_… 是翻譯自己的狀態，跟店無關
```

## 第六章｜總部每 5 秒來抄（講義 2-1）

> [!note] 問題
> 翻譯只知道「這一秒」，不記歷史。沒有歷史就不能畫圖、不能告警 → 請總部 Prometheus 搬進來，給它一張工作單。

**prometheus/prometheus.yml**（工作單）

```yaml
global:
  scrape_interval: 5s                      # 每 5 秒去抄一次（實務常見 15 秒）
  evaluation_interval: 5s                  # 每 5 秒檢查一次警報條件
rule_files:
  - alert-rules.yml                        # 警報條件寫在哪（第八章才加）
scrape_configs:
  - job_name: cafe-web                     # 工作名稱 → 抄回來的數字都貼上 job="cafe-web"
    static_configs:
      - targets: ["cafe-exporter:9113"]    # 去翻譯的 9113 抄；只寫到門牌，/metrics 它自己補
```

**compose.yaml**：總部搬進來

```yaml
  cafe-prometheus:                         # 第三間：總部
    image: prom/prometheus:v3.5.0
    ports:
      - "9090:9090"                        # 總部的網頁
    volumes:
      - ./prometheus:/etc/prometheus:ro    # 工作單放到它啟動時固定會去找的位置
```

`docker compose up -d` → 開 9090 → **Status → Target health**：`cafe-web 1/1 up`、State **UP**、Last scrape 不超過 5 秒 → 總部真的在抄。DOWN＝工作單縮排或 targets 打錯，或翻譯沒開。

## 第七章｜看帳：店現在活著嗎、多忙（講義 2-2）

> [!note] 問題
> 帳記下來了，老闆想問兩件事：店還開著嗎？現在客人多不多？

```txt
nginx_up                                # 店開著嗎 → 1
nginx_http_requests_total               # 開店到現在來過幾次 → 39；只會變大，看不出「現在」忙不忙
rate(nginx_http_requests_total[1m])     # 最近 1 分鐘平均每秒幾個客人 →「現在多忙」
                                        # ＝ (1 分鐘最後的總數 − 最前的總數) ÷ 60
```

> [!tip] 為什麼沒客人也有 0.2
> 總部每 5 秒抄一次，翻譯每次都去後門讀帳，這也算一次來客 → 1 分鐘 12 次 ÷ 60 秒 ＝ 0.2。
>
> **Graph 怎麼看**：X 軸＝時間（UTC，台灣要 +8 小時）；Y 軸＝你查的那個數字（每秒幾個客人），刻度會自動調整，先看左邊數字再看線的高低。
>
> 自己狂按重新整理 → 線跳一下；約 1 分鐘後降回 0.2（rate 看的是 1 分鐘平均）。

## 第八章｜出事自己叫（講義 3-1、3-2）

> [!note] 問題
> 這是整門課的目的：**店出事時，不用等客人來罵，總部自己先叫。** Melvin Cafe 怕兩件事：店突然關了、客人突然爆量。

**prometheus/alert-rules.yml**（警報條件；左邊欄位固定、右邊自己填）

```yaml
groups:                                              # 固定：規則群組清單
  - name: cafe-web                                   # 群組名，自己取
    rules:                                           # 固定：規則清單
      - alert: CafeWebDown                           # 警報一：店關了
        expr: nginx_up == 0                          # 「nginx_up 是 0 的站出來」
        for: 30s                                     # 持續 30 秒才叫，避免一閃就叫
        annotations:
          summary: Melvin Cafe 網站沒有回應           # 叫的時候附的一句話
      - alert: CafeRushHour                          # 警報二：客人爆量，- 要跟上一條對齊
        expr: rate(nginx_http_requests_total[1m]) > 5   # 每秒超過 5 個客人；平常 0.2，不會誤觸
        for: 30s
        annotations:
          summary: Melvin Cafe 每秒客人超過 5
```

> [!tip] 「查出來有東西＝條件成立」
> 像老師喊「沒來的人舉手」。`nginx_up == 0` 就是「是 0 的站出來」：店開著（1）→ 沒人站出來 → 空白 → 不叫；店關了（0）→ 站出來一行 → 開始倒數 for。
>
> 規則寫好還要在工作單加 `rule_files`，再 `docker compose restart cafe-prometheus`（只改設定檔 → restart 就夠）。

```bash
docker compose stop cafe-web      # 演練：把店關掉 → nginx_up 變 0
docker compose start cafe-web     # 救回來 → nginx_up 回 1，警報自己收掉
while true; do curl -s -o /dev/null localhost:8080; done
                                  # 演練：一直重複「當一次客人」→ 每秒約 119 個客人；Ctrl+C 停
```

| 狀態 | 意思 | 店關掉演練時 |
| --- | --- | --- |
| **Inactive**（綠） | 規則在，目前沒事 | 關店前、救回來約 10 秒後 |
| **Pending**（黃） | 條件成立了，正在等滿 for | 關店後約 15 秒 |
| **Firing**（紅） | 等滿了還成立，正式叫出來 | 關店後約 40 秒 |

## 第九章｜回顧：換一家店也照做

**被監控的東西 → 吐出數字 → 翻譯（exporter）→ Prometheus 定時抄、存 → 查詢／畫圖／規則 → 告警**

Melvin Cafe 哪天不用 nginx，改用 Apache，路線完全不變，只換中間的翻譯，改三個地方：

| 要改的地方 | nginx（現在） | Apache | 不管哪種伺服器 |
| --- | --- | --- | --- |
| compose 的翻譯 | nginx-prometheus-exporter | apache_exporter | blackbox_exporter（扮成客人直接去逛） |
| prometheus.yml targets | cafe-exporter:9113 | 改成新翻譯的門牌 | 改成新翻譯的門牌 |
| 規則 expr | nginx_up == 0 | apache_up == 0 | probe_success == 0 |

> [!note]
> Prometheus 內建的 `up` 檢查的是「翻譯有沒有開」，不是店：店關了翻譯還開著，up 仍是 1 → 所以判斷店有沒有開要用 `nginx_up`。
>
> AWS 課第 7、8 章的 CloudWatch 警報，做的是同一件事，只是換成雲端的工具。

## 第十章｜總表：要記的就這些

| 東西 | 一句話 |
| --- | --- |
| 8080／8081／9113／9090 | 大門／後門帳本／翻譯／總部（9090 是 Prometheus 預設，要記） |
| `docker compose up -d` | 開；改了 ports 一定用它 |
| `docker compose ps` | 確認 Up、PORTS |
| `docker compose restart 服務名` | 只改了設定檔 |
| `docker compose stop／start 服務名` | 關掉／開回一個服務 |
| `docker compose down` | 收工，設定檔留著 |
| prometheus.yml | global（多久抄）、rule_files（規則在哪）、scrape_configs（去哪抄） |
| alert-rules.yml | alert（名字）、expr（條件）、for（持續多久）、annotations/summary（說明） |
| 名稱／rate(名稱[1m])／比較 | 現在多少／每秒多少／只列出符合的 |
| Target health | UP＝抄得到；查數字前先看這裡 |
| Inactive → Pending → Firing | 沒事 → 成立等 for → 正式告警 |

> [!tip] 不用背
> 映像檔版本號、stub_status 的設定細節、curl 迴圈的確切寫法、Codespaces 的點擊步驟。要用的時候查講義就好。

## 第十一章｜自己讀讀看（5 題）

**Q1.** 這條規則在說什麼？

```yaml
      - alert: CafeSlowDay
        expr: rate(nginx_http_requests_total[10m]) < 0.5
        for: 5m
```

**Q2.** Melvin 在 compose.yaml 的 cafe-web 多開了一個 `- "8082:8082"`，然後打 `docker compose restart cafe-web`，結果 8082 沒出現。為什麼？該打什麼？

**Q3.** Target health 顯示 cafe-web 是 **DOWN**，列出兩個最可能的原因。

**Q4.** 老闆想問「最近 5 分鐘平均每秒幾個客人」，查詢要怎麼打？

**Q5.** Melvin 把店關掉，10 秒後就把它開回來。Alerts 頁會看到 Firing 嗎？為什麼？

> [!success]- 答案（點開看）
> **A1.** 「最近 10 分鐘平均每秒客人少於 0.5 個，而且持續 5 分鐘」就發出 CafeSlowDay 警報：**店太冷清**。用 < 因為這個數字是越小越危險。
>
> **A2.** 改了 ports（開新門）要讓 Docker 重建容器，`restart` 只是重開原本的容器，不會開新門 → 要打 `docker compose up -d`。
>
> **A3.** ① prometheus.yml 的 targets 打錯（名字或門牌），或縮排錯；② 翻譯 cafe-exporter 沒開（用 `docker compose ps` 檢查）。
>
> **A4.** `rate(nginx_http_requests_total[5m])`：只把 [1m] 改成 [5m]。
>
> **A5.** 看不到。條件成立後會先變 Pending，要**持續滿 for: 30s** 才會變 Firing；10 秒就恢復了，所以直接回到 Inactive。這就是 for 的用意：一閃而過的不叫。
