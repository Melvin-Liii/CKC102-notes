---
title: Wireshark過濾指令
aliases: [Wireshark, 顯示過濾, Display Filter, 封包擷取]
tags: [類型/實作, 課程/網路概論, 主題/工具]
source: https://app.notion.com/p/3f6ccd44162080e7a474e3b101ea9cf9
updated: 2026-12-14
description: 擷取過濾 vs 顯示過濾、語法、依層整理的過濾指令總表、常見錯誤、講義 HTTP 擷取與匯出圖片實作。
---

> [!important] 寫過濾指令的關鍵
> 先問「**我要找的資訊寫在哪一個表頭裡？**」指令開頭就是那個協定：MAC → `eth.`　IP、TTL → `ip.`　Port、SYN → `tcp.`／`udp.`　網址 → `dns.`

## 一、兩種過濾
| | 擷取過濾 | ★ 顯示過濾 |
|---|---|---|
| 時機 | 抓的同時 | 抓完之後 |
| 優點 | 只留需要的 | 寫錯可以重來 |
| 缺點 | 寫錯沒機會重來 | 吃 CPU、記憶體 |
| 範例 | `host 192.168.2.1`、`port 80` | `ip.addr == 192.168.2.1` |

輸入框**綠色**＝語法正確、**紅色**＝錯誤。

## 二、語法
`協定.欄位 比較符號 值 邏輯符號 ……`
- 比較：`==` `!=` `>` `<` `>=` `<=`；字串用 `contains`
- 邏輯：`&&`（and）、`||`（or）、`!`（not）
- 縮寫：src 來源、dst 目的、addr 兩邊都算、len 長度、proto 協定、qry 查詢

## 三、★ 過濾指令總表
| 層 | 指令 | 用途 |
|---|---|---|
| L2 | `eth.addr`／`eth.src`／`eth.dst` | MAC；`eth.dst == ff:ff:ff:ff:ff:ff` 廣播 |
| L2 | `eth.type` | 0x0800 IPv4、0x0806 ARP |
| L2 | `arp.opcode` | 1 詢問、2 回覆 |
| L3 | `ip.addr`／`ip.src`／`ip.dst` | IP；可寫網段 `192.168.2.0/24` |
| L3 | `ip.ttl`、`ip.proto` | TTL；1 ICMP、6 TCP、17 UDP |
| L3 | `icmp.type` | 8 請求、0 回覆、3 無法抵達、11 逾時 |
| L4 | `tcp.port`／`tcp.srcport`／`tcp.dstport` | Port |
| L4 | `tcp.flags.syn`／`.ack`／`.fin`／`.reset` | 旗標 |
| L4 | `tcp.len`、`tcp.window_size` | 資料長度、窗口 |
| L4 | `udp.port` | UDP Port |
| L7 | `dns.qry.name`、`dns.flags.response`、`dns.flags.rcode != 0` | 查詢網址、0 查詢 1 回應、查詢失敗 |
| L7 | `http.request.method == "POST"`、`http.response.code == 404` | HTTP 方法、狀態碼 |
| L7 | `dhcp`、`ftp`、`ssh`、`smtp`、`pop`、`tls` | 各協定 |
| 跨層 | `frame.number`、`frame.len` | 第幾個封包、封包長度 |

> [!tip] 規律
> `協定.欄位.細項`；**addr、port 沒有 src／dst ＝ 兩邊都算**。

## 四、用表判斷的例子
| 題目 | 指令 |
|---|---|
| TTL 小於 2 | `ip.ttl < 2` |
| 有人對我發起連線 | `tcp.flags.syn == 1 && tcp.flags.ack == 0 && ip.dst == 我的IP` |
| 只看 ARP 詢問 | `arp.opcode == 1` |

一個條件不夠 → 從不同層各拿一個欄位，用 `and` 接起來。

## 五、容易出錯
> [!warning] 排除某個 IP
> 要寫 `!(ip.addr == 192.168.2.1)`；`ip.addr != 192.168.2.1` 只要其中一邊不是就會符合。

> [!warning] port vs srcport／dstport
> `tcp.port` 兩邊都算；題目問「發出」「連到」通常要用 src 或 dst。

## 六、★ 講義實作：擷取 HTTP 並匯出圖片
環境：本機 192.168.0.86、Gateway 192.168.0.1、HTTP Server 185.176.43.98（taiwango.eu5.net）

```txt
STEP-00  ipconfig /flushdns          # 清 DNS 快取，才抓得到 DNS 查詢
STEP-01  開始 Wireshark 擷取
STEP-02  無痕模式開 taiwango.eu5.net  # 網址列顯示「不安全」= HTTP
         看到頁面後關掉分頁           # 才有完整的結束連線封包
STEP-03  停止擷取
STEP-04  ip.addr == 185.176.43.98    # 或 dns or http、http
```

| 順序 | 看到的封包 |
|---|---|
| ① DNS | 192.168.0.86 → 8.8.8.8 查 IP，回 185.176.43.98 |
| ② TCP 三向交握 | 連到 Port 80 |
| ③ HTTP | `GET /` → `200 OK`；圖片再 GET → `200 OK (PNG)` |
| ④ favicon | `GET /favicon.ico` → **404** |
| ⑤ 結束 | FIN,ACK → ACK → FIN,ACK → ACK |

PNG 被拆成 **7 段 TCP**、共 **9280 bytes**，Wireshark 顯示 `[7 Reassembled TCP Segments]`。

### 匯出圖片
- **方法一**：檔案 → 匯出物件 → HTTP → 選 `image/png` → Save（自動組回多段）
- **方法二**：在 `Portable Network Graphics` 那行按右鍵 → 匯出封包位元組 → 存檔類型選 **All Files**、檔名 `1.png`
- 確認：開頭是 `89 50 4E 47 0D 0A 1A 0A`（PNG Signature）

> [!danger] 為什麼抓得到圖片
> 因為是 **HTTP 明文**；換成 HTTPS，匯出物件清單會是空的。

### 課後練習
01. 一兩分鐘內按 F5：有沒有 DNS 查詢？是不是 **304**？有沒有重新三向交握？
02. 比較 GET／POST：GET 資料在**網址**、POST 在**訊息本體**，HTTP 下兩者都是明文
03. 用 `http://` 連 google.com：留意 **3XX** 轉址和 `Location`

## 相關
- [[Port與協定總表]]
- [[應用層協定]]
- [[TCP]]
