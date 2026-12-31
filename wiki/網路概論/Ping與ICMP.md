---
title: 封包傳遞、Ping與ICMP
aliases: [Ping, ICMP, RTT, tracert]
tags: [類型/概念, 課程/網路概論, 主題/L3, 主題/排錯]
source: https://app.notion.com/p/3f2ccd44162080e1b6e4c12296021c57
updated: 2026-12-14
description: Ping 與 ICMP 表頭、Type/Code、Identifier 與 Sequence、RTT 與 TTL 判讀、Windows ping 失敗訊息對照。
---

## 一、封包怎麼傳
資料切成很多封包，**每個封包可能走不同的路**，可能被分割、延遲、重傳、亂序 → 這就是「IP 不可靠」，所以需要 [[TCP]]。

## 二、Ping 是什麼
確認「**能不能連到對方主機**」的指令，同時量來回時間。

- 使用 **ICMP**，裝在 IP 裡送，IP 表頭 **Protocol = 1**
- ICMP 屬 **L3**，只回報網路狀態（TTL 逾時、需要分割等通知也是 ICMP）

> [!warning] ping 不通 ≠ 對方掛了
> 可能是防火牆擋掉 ICMP（不想回），或關機、斷線（沒辦法回）。

| | Ping | Port |
|---|---|---|
| 是什麼 | 工具（指令） | 編號 |
| 層 | L3（ICMP） | L4（TCP/UDP） |
| 用途 | 測**主機**在不在 | 區分交給哪個**程式** |

ICMP 沒有 Port，所以 **ping 得通但網頁打不開** → 可能是服務的 Port 沒開或被擋。

## 三、ICMP 表頭（8 byte）
| 欄位 | 大小 | 作用 |
|---|---|---|
| **Type** | 8 bit | 大分類 |
| **Code** | 8 bit | 細項原因 |
| Checksum | 16 bit | 檢查**整個 ICMP 訊息**（IP 的只檢查 IP 表頭） |
| Identifier | 16 bit | 哪一次 ping |
| Sequence Number | 16 bit | 同一次 ping 的第幾個 |

## 四、★ Type 與 Code
| Type | 意思 | 口訣 |
|---|---|---|
| **8** | Echo Request | **8 去** |
| **0** | Echo Reply | **0 回** |
| **3** | 目的地無法抵達 | **3 到不了** |
| **11** | TTL 逾時 | **11 逾時** |

| Type 3 的 Code | 意思 |
|---|---|
| **1** | **主機**無法抵達 |
| **3** | **連接埠**無法抵達 |

> [!note] 講義用詞
> 講義第 34 頁把 Type 3 Code 3 寫成「協定無法抵達」，以英文 port unreachable 為準，應為「**連接埠**無法抵達」。

## 五、Identifier 與 Sequence
對方回覆時原封不動抄回來。Sequence 用途：算每個封包的 RTT、**發現遺失**（`icmp_seq` 跳號）、發現亂序或重複。Linux 會顯示 `icmp_seq`，Windows 要用 Wireshark 看。

## 六、★ RTT 和 TTL
- **RTT**：來回時間，**不在任何表頭裡**，是電腦自己相減算出來的
- **TTL**：在外層 **IP 表頭**；用初始值相減推算經過幾台路由器
  - `TTL=117` → 最接近 128 → 128 − 117 = 約 **11 台**
- 用 TTL 猜作業系統：接近 **64 → Linux**、**128 → Windows**

## 七、Windows ping 結果對照
| 畫面顯示 | ICMP | 問題出在 |
|---|---|---|
| 回覆自 目標IP：時間=8ms TTL=117 | Type 0 | ✅ 成功 |
| 要求等候逾時 | 沒有回覆 | 對方沒回（關機、防火牆） |
| 回覆自 **別的IP**：目的地主機無法連線 | Type 3 Code 1 | 路上找不到對方 |
| 回覆自 別的IP：目的地連接埠無法連線 | Type 3 Code 3 | 主機在，Port 沒服務 |
| 回覆自 別的IP：TTL 在傳輸時到期 | Type 11 | TTL 用完（路由繞圈） |
| Ping 要求找不到主機 | — | **DNS** |

> [!warning] 「目的地主機無法連線」統計顯示 0% 遺失
> 因為確實收到了回覆，只是內容是錯誤訊息 → **不能只看遺失率，要看回覆內容**。

## 八、實際用途
- **排錯**：由內往外 ping（127.0.0.1 → 閘道 → 8.8.8.8 → google.com），見 [[網路問題排除]]
- **測封包大小**：`-f -l 1472`，見 [[IPv4表頭與分片]]
- **資安**：Ping Sweep 偵察整個網段

```txt
ping -t        # 一直 ping 到 Ctrl+C
ping -n 10     # 送 10 次
ping -l 1472   # 資料大小（搭配 -f 設 DF）
ping -i 3      # 設定 TTL
```

`tracert` 原理：TTL 從 1 開始一個一個加，就知道經過哪些路由器。

## 考試重點
- ICMP 裝在 IP 裡，**Protocol = 1**；沒有 Port
- Type **8 請求、0 回覆、3 無法抵達、11 逾時**；Type 3 Code **1 主機、3 連接埠**
- TTL 初始值 **Linux 64、Windows 128**

## 相關
- [[IPv4表頭與分片]]
- [[網路問題排除]]
- [[Wireshark過濾指令]]
