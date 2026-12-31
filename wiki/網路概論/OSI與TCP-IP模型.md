---
title: OSI與TCP-IP模型
aliases: [OSI, OSI七層, TCP/IP模型, 封裝]
tags: [類型/概念, 課程/網路概論, 主題/網路基礎]
source: https://app.notion.com/p/3edccd4416208028b373fec40cfaca60
updated: 2026-12-14
description: OSI 七層、TCP/IP 四層、PDU 與設備、封裝與解封裝、Type→Protocol→Port 如何指出下一層。
---

OSI（ISO 1984）把通訊拆成七層；實際用的是 **TCP/IP 模型**，OSI 是學習和**分層除錯**的共同語言。

## 一、為什麼要分層
每層獨立、可以替換（有線換 Wi‑Fi 上層照用）、開放標準。**協定**＝兩端共同遵守的規則。

## 二、★ 七層總覽

| 層 | 名稱 | 功能 | 常見協定 | PDU | 設備 | 詳細 |
|---|---|---|---|---|---|---|
| 7 | 應用層 | App 用的網路服務 | HTTP、DNS、DHCP、FTP、SMTP、SSH | Data | — | [[應用層協定]] |
| 6 | 表現層 | 格式轉換、**加密**、壓縮 | SSL/TLS、JPEG、UTF-8 | Data | — | 見第五節 |
| 5 | 會議層 | 建立、維持、結束**對話** | NetBIOS、RPC | Data | — | 見第五節 |
| 4 | 傳輸層 | 用 **Port** 送到對的程式 | TCP、UDP | **Segment** | —（防火牆擋 Port） | [[TCP與UDP]] |
| 3 | 網路層 | 用 **IP** 定址、選路 | IP、ICMP、OSPF、RIP、IPsec | **Packet** | **路由器**、L3 交換器、防火牆 | [[IP封包與路由]] |
| 2 | 資料鏈結層 | 用 **MAC** 在同一區網交付 | Ethernet、Wi‑Fi、ARP、802.1Q、STP | **Frame** | **交換器**、橋接器、網卡、AP | [[乙太網路與無線網路]] |
| 1 | 實體層 | 轉成電、光、電波 | RJ45、光纖 | **Bits** | **集線器**、中繼器、線材 | 同上 |

> [!tip] 口訣
> 由上往下：**A**ll **P**eople **S**eem **T**o **N**eed **D**ata **P**rocessing
> PDU 由下往上：Bits → Frame → Packet → Segment → Data

## 三、★ TCP/IP 四層

| TCP/IP | 對應 OSI | 代表協定 |
|---|---|---|
| 應用層 | 5、6、7 | HTTP、DNS、DHCP、FTP、SMTP、SSH、TLS |
| 傳輸層 | 4 | TCP、UDP |
| 網際網路層 | 3 | IP、ICMP |
| 網路存取層 | 1、2 | Ethernet、Wi‑Fi、ARP |

有些教材把網路存取層拆成兩層 → **五層模型**。

## 四、★ 封裝與解封裝
- 寄件端**由上往下加表頭**；收件端**由下往上拆**
- **路由器只拆到 L3**（看 IP、換 MAC）；**交換器只看到 L2**（看 MAC）
- L4 把資料切成很多 Segment，每塊各自加 IP、MAC 送出

### 講義的框架封裝寫法
`FRAME { IP ( TCP < HTTP > ) }`：`{ }` 是 Frame 的 Data、`( )` 是 IP 的 Data、`< >` 是 TCP/UDP 的 Data。由外往內＝L2 → L7，跟 Wireshark 中間窗格、過濾寫法 `eth.` → `ip.` → `tcp.` → `http.` 順序一樣。

| 情境 | 封裝 | Ethernet Type | IP Protocol | Port |
|---|---|---|---|---|
| ① Ping | `FRAME { IP ( ICMP ) }` | 0x0800 | **1** | 無 |
| ② ARP | `FRAME { ARP }`（沒有 IP 層） | **0x0806** | 無 | 無 |
| ③ DNS | `FRAME { IP ( UDP < DNS > ) }` | 0x0800 | **17**（0x11） | UDP 53 |
| ④ FTP | `FRAME { IP ( TCP < FTP > ) }` | 0x0800 | **6** | TCP 21／20 |
| ⑤ HTTP | `FRAME { IP ( TCP < HTTP > ) }` | 0x0800 | **6** | TCP 80 |

> [!important] 每層表頭都有欄位指出「Data 裡裝的是誰」
> Ethernet 看 **Type** → IP 看 **Protocol** → TCP/UDP 看 **Port**。完整編號見 [[Port與協定總表]]。

- ARP 沒有 IP 層，所以 `ip.addr` 抓不到 ARP（見 [[Wireshark過濾指令]]）
- 最小表頭 14 + 20 + 20 = **54 byte**；**FCS 屬 L2 卻在最後**（要整個訊框送完才算得出）

> [!note] 講義筆誤
> 講義封裝圖最後一格寫成 **CFS**，正確是 **FCS**（Frame Check Sequence）。

## 五、第 5、6 層
- **會議層**：管理對話（建立→維持→結束）；單工／半雙工／全雙工；檢查點續傳。實務多由 App 處理（Session Timeout、Cookie／Token）
- **表現層**：格式轉換（ASCII、UTF-8、JPEG）、加解密（SSL／TLS）、壓縮

## 六、容易混淆
- IP 找哪台電腦，Port 找電腦裡哪個程式
- TLS、ARP 的層級各教材不同，**考試以講義為準**
- 防火牆：講義列在**第 3 層**；次世代防火牆能看到第 7 層

## 七、實例：從零建小公司網路（由下往上蓋）

| 層 | 要做的事 |
|---|---|
| 1 | 拉光纖、佈網路線、裝 AP |
| 2 | 接交換器，切員工／訪客／監視器 VLAN |
| 3 | 每個 VLAN 規劃網段，路由器當 Gateway、做 NAT |
| 4 | 防火牆只開需要的 Port（443；SSH 22 只限 IT） |
| 5～7 | 閒置登出、HTTPS 憑證、DNS、公司信箱、VPN |

出問題時一樣**由下往上查** → [[網路問題排除]]

## 考試重點
- 七層名稱、PDU、代表設備（Hub L1、**Switch L2**、**Router L3**）
- TCP/IP 四層對應；協定歸層：HTTP/DNS/DHCP（7）、TLS（6）、TCP/UDP（4）、IP/ICMP（3）、Ethernet/ARP（2）
- Type → Protocol → Port

## 相關
- [[網路組成與分類]]
- [[Port與協定總表]]
- [[網路問題排除]]
