---
title: "Kali Linux"
date: 2026-12-30
tags: [學習筆記, Kali Linux]
---

Kali Linux 是基於 Debian、由 Offensive Security 開發，以安全為主要目的的作業系統，內建數百種安全評估、數位鑑識與滲透測試工具。

## 資訊蒐集總覽（1-1 ~ 1-2）

資訊蒐集分兩種，差別在「有沒有直接接觸目標」。

**被動蒐集**：不直接接觸目標，透過第三方取得資訊。優點是不易被目標發現，缺點是資訊較舊、依賴他方。

- 域名／主機查詢：`nslookup`、`dig`、`host`（查 DNS 紀錄：A、AAAA、PTR、CNAME、MX、NS）
- `whois`：查網域／IP 的註冊資訊（註冊人、IP 範圍、聯絡窗口）
- Google 搜尋技巧（Google Dorking）：`site:`、`filetype:`、`intitle:`、`inurl:` 等

**主動蒐集**：直接對目標發封包取得資訊。優點是資訊最確實，缺點是流量大、容易被目標記錄、發現真實身分。

- `ping`：測單一主機存不存在（`fping` 是加強版，可一次掃整個網段）
- `arping`：查目標的 MAC 位址（只能用在同一網段）
- `netdiscover`：掃描區域網路有哪些主機
- `nmap`：掃目標開了哪些 port、服務版本、作業系統（port 狀態：open／closed／filtered）

1. [[Kali Linux/Scapy 封包製作、查看、修改、發送|Scapy 封包製作、查看、修改、發送]]
2. [[Kali Linux/內部、外部網段主機偵測|內部、外部網段主機偵測]]
3. [[Kali Linux/TCP、防火牆、UDP偵測|TCP,防火牆,UDP偵測]]
4. [[Kali Linux/殭屍掃描TCP|殭屍掃描TCP]]
5. [[Kali Linux/網路攻擊模式/index|網路攻擊模式]]
6. [[Kali Linux/後門與漏洞/index|後門&漏洞]]
7. [[Kali Linux/中間人攻擊/index|中間人攻擊]]
8. [[Kali Linux/帳號密碼安全、破解/index|帳號密碼安全、破解]]
