---
title: Layer 4 TCP與UDP
aliases: [Layer 4, 傳輸層, Port, TCP vs UDP]
tags: [類型/概念, 課程/網路概論, 主題/L4]
source: https://app.notion.com/p/3f2ccd4416208083879ddbefc8368c3f
updated: 2026-12-14
description: 傳輸層總覽：Port 交給對的程式、TCP 與 UDP 比較與選擇原則。
---

L3 的 IP 只把封包送到對的**電腦**，而且不保證送到。**L4 傳輸層**接手：用 **Port** 交給對的**程式**（Process to Process），並決定要不要可靠。PDU = **Segment**。

## 一、★ Port
**IP 是大樓地址，Port 是房間號碼。** Port 16 bit（0～65,535）。

**實例：Chrome 看 YouTube**
1. 目的 Port **443**（HTTPS）、來源 Port **52314**（系統隨機分給這個分頁）
2. YouTube 回傳到 `192.168.1.25:52314` → 靠 Port 交給 Chrome，不會誤送到 LINE

`IP:Port` + 協定 → 唯一識別一條連線（Socket）。各服務 Port 見 [[Port與協定總表]]。

## 二、★ TCP vs UDP
| | TCP | UDP |
|---|---|---|
| 比喻 | 掛號信 | 平信、發傳單 |
| 連線 | **三向交握** | 想送就送 |
| 保證送達 | ✅ ACK、重送 | ❌ |
| 順序 | ✅ 序號 | ❌ |
| 流量控制 | ✅ 滑動窗口 | ❌ |
| 表頭 | **20 byte** 起 | **8 byte** |
| IP Protocol | **6** | **17**（0x11） |
| 適用 | 網頁、Email、FTP、SSH、RDP | DNS、DHCP、NTP、SNMP、TFTP、視訊、遊戲、VoIP |

> [!tip] 選擇原則
> 資料**一個都不能錯** → TCP；**講求即時、掉一點沒關係**或**資料很小、一問一答** → UDP。視訊掉一格重送也沒意義，那一秒已經過去了。

- 同一個 App 可能兩種都用：遊戲登入用 TCP、角色移動用 UDP；DNS 平常 UDP、資料太大改 TCP

## 細節頁
- [[TCP]]
- [[UDP]]

## 相關
- [[OSI與TCP-IP模型]]
- [[Port與協定總表]]
