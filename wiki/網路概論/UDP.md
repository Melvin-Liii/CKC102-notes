---
title: UDP
aliases: [User Datagram Protocol, UDP表頭]
tags: [類型/概念, 課程/網路概論, 主題/L4]
source: https://app.notion.com/p/3f2ccd4416208064b4acefa6a2056390
updated: 2026-12-14
description: UDP 特性、8 byte 表頭欄位、適用場景。
---

**UDP**：不可靠但快，**快快送出才是主要目的**。不建立連線、不確認、不重送、不排順序。比較見 [[TCP與UDP]]。

## ★ UDP 表頭（8 byte）
```txt
+--------+--------+--------+--------+
|   Source Port   | Destination Port|
+--------+--------+--------+--------+
|     Length      |    Checksum     |
+--------+--------+--------+--------+
```

| 欄位 | 作用 |
|---|---|
| Source／Destination Port | 寄件、收件的程式 |
| **Length** | **UDP 表頭 + 資料**，最小 8；資料長度 = Length − 8 |
| Checksum | 有錯就**直接丟掉**，不通知、不重送 |

封裝：`[ 乙太網路 | [ IP（Protocol = 17）| [ UDP | Data ] ] | FCS ]`

例：DNS 查詢資料約 30 byte → Length = 8 + 30 = **38**

## 適用場景
| 類型 | 例子 | 原因 |
|---|---|---|
| 即時性 | 視訊、直播、遊戲、VoIP | 晚到的資料重送沒意義 |
| 小資料、一問一答 | DNS、DHCP、NTP、SNMP、TFTP、Syslog | 沒收到再問一次，比建 TCP 連線快 |

UDP 又想可靠 → 程式自己做檢查與重送（例 HTTP/3 的 QUIC）。DNS、DHCP 細節見 [[應用層協定]]。

## 考試重點
- 表頭 **8 byte**；**Protocol = 17（0x11）**
- 適合即時服務與小資料

## 相關
- [[TCP與UDP]]
- [[TCP]]
