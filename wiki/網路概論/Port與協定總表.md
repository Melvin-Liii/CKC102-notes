---
title: Port與協定總表
aliases: [Port號, 常用Port, EtherType, IP Protocol編號]
tags: [類型/總覽, 課程/網路概論, 主題/L4, 主題/L7]
source: https://app.notion.com/p/3feccd44162081469594f3d314d56863
updated: 2026-12-14
description: Port 與協定編號的唯一總表：常用 Port、Port 範圍、EtherType、IP Protocol。
---

> [!info] 這是 Port 和協定編號的唯一一份總表，其他頁需要時都連到這裡。

## 一、★ 常用 Port
| Port | TCP／UDP | 協定 | 用途 | 加密版 | Wireshark |
|---|---|---|---|---|---|
| **20／21** | TCP | **FTP** | 傳檔（21 指令、20 資料） | SFTP 22、FTPS 990 | `ftp`、`ftp-data` |
| **22** | TCP | **SSH** | 加密遠端登入 | — | `ssh` |
| **23** | TCP | **Telnet** | 遠端登入（**明文**） | 改用 SSH | `telnet` |
| **25** | TCP | **SMTP** | 寄信 | 465／587 | `smtp` |
| **53** | **UDP**（大資料 TCP） | **DNS** | 網址查 IP | — | `dns` |
| **67／68** | UDP | **DHCP** | 自動分配 IP（Server 67、Client 68） | — | `dhcp` |
| 69 | UDP | TFTP | 簡易傳檔 | — | `tftp` |
| **80** | TCP | **HTTP** | 網頁（**明文**） | 443 | `http` |
| **110** | TCP | **POP3** | 收信（下載） | 995 | `pop` |
| **123** | UDP | **NTP** | 校時 | — | `ntp` |
| 137–139 | UDP／TCP | NetBIOS | 舊版網路芳鄰 | — | `nbns` |
| **143** | TCP | **IMAP** | 收信（同步） | 993 | `imap` |
| **161／162** | UDP | **SNMP** | 監控設備（162 = Trap） | SNMPv3 | `snmp` |
| **389** | TCP | **LDAP** | 目錄服務（AD） | 636 | `ldap` |
| **443** | TCP | **HTTPS** | 加密網頁 | — | `tls` |
| **445** | TCP | **SMB** | Windows 檔案分享 | SMB 3 | `smb2` |
| 514 | UDP | Syslog | 集中紀錄 | — | `syslog` |
| 1900 | UDP | SSDP（UPnP） | 區網自動發現 | — | `ssdp` |
| **3389** | TCP | **RDP** | 遠端桌面 | — | `rdp` |

> [!tip] 記憶規律
> - 加密版換一個**比較大**的號碼：80 → 443、110 → 995、143 → 993、389 → 636
> - 明文危險三兄弟：**FTP 21、Telnet 23、HTTP 80**
> - 走 UDP 的多半是小資料、一問一答：DNS、DHCP、TFTP、NTP、SNMP、Syslog

## 二、Port 範圍
| 範圍 | 名稱 | 用途 |
|---|---|---|
| **0～1023** | 知名埠 | 常見服務，Server 用 |
| 1024～49151 | 註冊埠 | 例 RDP 3389 |
| 49152～65535 | 動態埠 | Client 臨時隨機用 |

**ICMP（ping）和 ARP 沒有 Port**（Port 是 L4 才有）。

## 三、協定編號
| EtherType | 內容 | Wireshark |
|---|---|---|
| **0x0800** | IPv4 | `eth.type == 0x0800` |
| **0x0806** | ARP | `eth.type == 0x0806` |
| 0x86DD | IPv6 | `eth.type == 0x86dd` |
| 0x8100 | 802.1Q VLAN | `vlan` |

| IP Protocol | 十六進位 | 內容 |
|---|---|---|
| **1** | 0x01 | ICMP |
| **6** | 0x06 | TCP |
| **17** | 0x11 | UDP |
| 50／51 | 0x32／0x33 | ESP／AH（IPsec） |
| 89 | 0x59 | OSPF |

> [!warning] UDP 是 17，工具顯示十六進位 **11**

**串起來**：Ethernet 看 **Type** → IP 看 **Protocol** → TCP/UDP 看 **Port**。封裝圖見 [[OSI與TCP-IP模型]]。

## 相關
- [[應用層協定]]
- [[TCP與UDP]]
- [[Wireshark過濾指令]]
