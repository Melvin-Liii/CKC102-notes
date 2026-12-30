---
title: "DNS Server : Bind9"
date: 2026-12-30
tags: [學習筆記, Linux Server]
---

> [!important]
> 本章重點：架設一台 DNS Server（bind9），它有兩張網卡，一張對外（ens33）、一張對內（ens37），在上面建立 [tibame.com](http://tibame.com) 的**正解區域**和 192.168.42.x 的**反解區域**；再讓 dhcp-server 把這台 DNS 發給 client。

![[Linux Server/assets/dns_lab.svg]]

LAB 架構

dns-server 同時接著 WAN 和 LAN，但它**不是路由器**，不會幫兩邊轉送封包（那是 pfSense 的工作）；它只負責**回答 DNS 查詢**：外面的人從 ens33 來問、內網 client 從 ens37 來問，自己查不到的再往外問。

## DNS 正解與反解

|  | 正解（Forward） | 反解（Reverse） |
| --- | --- | --- |
| 回答的問題 | 這個名字的 IP 是多少？ | 這個 IP 是誰？ |
| 例子 | [www.tibame.com](http://www.tibame.com) → 192.168.42.200 | 192.168.42.200 → [www.tibame.com](http://www.tibame.com) |
| 區域名稱 | 網域名稱：`tibame.com`（可自己取，例如 [hahaha.com](http://hahaha.com)） | IP 網段倒過來 + `in-addr.arpa`：`42.168.192.in-addr.arpa`（不能自己取） |
| 主要紀錄 | A | PTR |

![[Linux Server/assets/dns_tree.svg]]

DNS 的樹狀結構與結尾的點

## DNS 的組態檔

| 檔案 | 角色 | 比喻 |
| --- | --- | --- |
| `/etc/hosts` | 對應用組態檔：手動寫名稱 ↔ IP，只對本機有效，通常最先查 | 自己的通訊錄 |
| `/etc/resolv.conf` | 系統用組態檔：這台主機要去問哪台 DNS。Ubuntu 由 systemd-resolved 代管，固定顯示 127.0.0.53；真正的 DNS 用 `resolvectl status` 看 | 查號台的電話 |
| `/etc/bind/` | bind9 的服務組態目錄（Ubuntu） | 查號台本身 |
| `/etc/bind/named.conf` | **主組態檔**，bind9 第一個讀，用 include 引入其他檔案 | 查號台的總目錄 |
| `/var/named/` | CentOS 放 zone 檔的位置（Ubuntu 用不到） | — |

**named 是什麼？**bind9 是 DNS Server 軟體的名稱，實際在背景執行的程式叫 **named**（name daemon，名稱服務程式），所以設定檔、`ss`、`journalctl -u named` 看到的都是 named。

![[Linux Server/assets/dns_files.svg]]

設定檔之間的關係

## 第一步：DNS 主機基本設定

VMware 先幫 dns-server 加第二張網卡：第一張 **VMnet8（NAT）**、第二張 **Host-only**。第二張網卡的名稱用 `ip a` 確認（這台是 ens37）。

```bash
hostnamectl set-hostname dns-server
exit                            # 重新登入
vim /etc/netplan/*.yaml
netplan apply
ip a s                          # 兩張網卡都要有 IP
ip route                        # default via 192.168.42.2 dev ens33
ping -c 1 192.168.100.254       # 內網通
ping -c 1 www.google.com        # 外網通
```

```yaml
network:
  version: 2
  ethernets:
    ens33:
      dhcp4: false
      dhcp6: false
      addresses:
        - 192.168.42.100/24       # dns-server 對外的 IP
      routes:
        - to: default
          via: 192.168.42.2       # 對外網卡的閘道：VMware NAT
      nameservers:
        addresses:
          - 192.168.100.21        # 先問自己（填 .100 或 127.0.0.1 也可以）
          - 168.95.1.1
          - 8.8.8.8
    ens37:
      dhcp4: false
      dhcp6: false
      addresses:
        - 192.168.100.21/24       # dns-server 對內的 IP
```

| 重點 | 說明 |
| --- | --- |
| ens33 的閘道是 192.168.42.2 | ens33 本身就在 WAN（192.168.42.x），直接交給 VMware NAT 上網，不經過 pfSense。閘道一定要跟網卡在同一個網段 |
| ens37 **要設 IP，但不設 routes** | IP 一定要有（內網 client 用 192.168.100.21 來問 DNS）；不設 routes 是因為一台主機只能有一個預設閘道，而且同網段不需要閘道 |
| nameservers 填自己 | dns-server 自己就是 DNS，只有它知道 [tibame.com](http://tibame.com)，所以先問自己 |

> [!warning]
> YAML：縮排只能用空白、同一層要對齊；冒號後面要空白（`dhcp4: false`）；`- to: default` 的 `-` 後面要空白、`via` 不加 `-` 且對齊 `to`；nameservers 底下的 `addresses` 不加 `-`。母機留下的 `match`／`set-name` 要刪掉。

## 第二步：安裝 DNS 服務（bind9）

```bash
apt install bind9
```

## 第三步：定義正反解區域

```bash
vim /etc/bind/named.conf.tibame.com
```

```
zone "tibame.com" {
  type master;                          // 我這台 DNS 是主要（Master）DNS，資料以我為準
  file "/etc/bind/db.tibame.com";       // 正解資料放在這個檔案
};

zone "42.168.192.in-addr.arpa" {
  type master;
  file "/etc/bind/db.42.168.192";       // 反解資料放在這個檔案
};
```

- `zone "tibame.com"`：就是在這裡**定義網域名稱**，之後 zone 檔裡沒寫完整的名字都會自動補上它
- `42.168.192.in-addr.arpa`：192.168.42.x 的反解區域。`arpa` 是給網路基礎設施用的頂級網域，`in-addr`（Internet Address）是 arpa 底下專門放 IPv4 反解的區域；IP 要倒過來寫
- 檔名（[db.tibame.com](http://db.tibame.com)、db.42.168.192）可以自己取，只要和實際建立的檔名一致
- 引號裡的路徑**開頭不能有空白**，每個區塊結尾 `};` 的分號不能漏
- 這個檔案的註解用 `//`，而且要用半形符號

## 第四步：建立正解檔

```bash
vim /etc/bind/db.tibame.com
```

```
$TTL 600
@      IN  SOA  dns.tibame.com.  service.tibame.com.  (
                1          ; Serial
                86400      ; Refresh
                3600       ; Retry
                2419200    ; Expire
                86400 )    ; Minimum
@      IN  A    192.168.42.150      ; tibame.com 本身的 IP
@      IN  NS   dns.tibame.com.     ; 這個網域由哪台 DNS 負責
dns    IN  A    192.168.42.100      ; dns.tibame.com 的 IP
www    IN  A    192.168.42.200      ; 空殼紀錄
email  IN  A    192.168.42.203      ; 空殼紀錄（自己加的）
```

> [!warning]
> zone 檔的註解用**分號 `;`**，不是 `#`。`$TTL` 後面是空白不是等號。`@` 和主機名稱一定要**頂格**寫，前面有空白（含全形空白）會出現 `no owner`。

**每筆紀錄的格式：**

```
名字    IN    類型    值
誰？          什麼？  答案
```

- 名字：登記**網域本身**用 `@`；登記網域底下的主機直接寫名字（`dns`、`www`、`email`，名字可自取，慣例 www 是網站、mail 是郵件）
- IN：Internet，固定寫法

**結尾的「.」：**代表名字已經寫完整。沒加點的名字，bind 會自動補上 zone 宣告的網域（在 [named.conf.tibame.com](http://named.conf.tibame.com) 定義的 `tibame.com.`）：`www` → `www.tibame.com.`。完整網址忘了加點，`dns.tibame.com` 會變成 `dns.tibame.com.tibame.com.`。

**$TTL 600：**別人查到答案後可以快取 600 秒（10 分鐘），這段時間內不用再來問。

**SOA（授權起始紀錄）：**宣告這個網域歸誰管，每個 zone 檔都要有一筆、放最前面。

| 部分 | 意思 |
| --- | --- |
| `@` | 本網域：[tibame.com](http://tibame.com) |
| `dns.tibame.com.` | 主要 DNS Server 是誰 |
| `service.tibame.com.` | 管理員信箱 [service@tibame.com](mailto:service@tibame.com)（@ 在 zone 檔有特殊意義，改寫成 .） |
| Serial（1） | 資料的**版本號**。起始值隨意，**每次修改都要調大**，備援 DNS 才知道要同步。常用日期寫法：2026112501 |
| Refresh（86400） | 備援 DNS 每 1 天來檢查一次有沒有新版本 |
| Retry（3600） | 檢查失敗，1 小時後再試 |
| Expire（2419200） | 28 天都聯絡不到主要 DNS，備援 DNS 就把資料作廢 |
| Minimum（86400） | 「查無此紀錄」的結果可以快取多久 |

後面四個數字是給備援 DNS（Slave）用的，這個 LAB 只有一台 DNS，照抄即可。

**常見紀錄類型：**

| 紀錄 | 全名 | 對應 | 例子 |
| --- | --- | --- | --- |
| A | Address | 名字 → IPv4 | `www IN A 192.168.42.200` |
| AAAA | IPv6 Address | 名字 → IPv6 | — |
| PTR | Pointer | IP → 名字（反解檔用） | `200 IN PTR www.tibame.com.` |
| NS | Name Server | 網域 → 負責的 DNS 名字 | `@ IN NS dns.tibame.com.` |
| CNAME | Canonical Name | 名字 → 另一個名字（別名） | `web IN CNAME www.tibame.com.` |
| MX | Mail Exchanger | 網域 → 郵件伺服器名字 | `@ IN MX 10 email.tibame.com.` |
| SOA | Start of Authority | 網域的授權資訊 | 每個 zone 檔一筆 |

**dns 為什麼要特別寫？**每個 zone 一定要有 NS 紀錄（說明由哪台 DNS 負責），而 NS 只能寫名字，所以要再用一筆 A 紀錄告訴大家 [dns.tibame.com](http://dns.tibame.com) 的 IP，兩行要搭配、名字要一致。

**空殼紀錄：**DNS 只負責照表回答，不會檢查那個 IP 有沒有機器。這個 LAB 裡 www（.200）和 email（.203）沒有實體主機，所以 `nslookup` 查得到、`ping` 不通。[tibame.com](http://tibame.com) 則是幫 pfSense 的 WAN IP（.150）取的名字。這些名字都對應到外網 IP，因為它們是給外面的人用的對外服務。

## 第五步：建立反解檔

```bash
vim /etc/bind/db.42.168.192
```

```
$TTL 600
@      IN  SOA  dns.tibame.com.  service.tibame.com.  (
                1
                86400
                3600
                2419200
                86400 )
@      IN  NS   dns.tibame.com.        ; 反解區域也一定要有 NS
150    IN  PTR  tibame.com.            ; 192.168.42.150 → tibame.com
100    IN  PTR  dns.tibame.com.        ; 192.168.42.100 → dns.tibame.com
200    IN  PTR  www.tibame.com.        ; 192.168.42.200 → www.tibame.com
203    IN  PTR  email.tibame.com.      ; 192.168.42.203 → email.tibame.com
```

- 這裡的 `@` 代表 `42.168.192.in-addr.arpa.`（不是 [tibame.com](http://tibame.com)）
- `150` 會被自動補成 `150.42.168.192.in-addr.arpa.`
- PTR 的值是完整網址，結尾一定要加點
- 正解、反解的 Serial 各自獨立，改了哪個檔就調大哪個

## 第六步：在主組態檔引入正反解區域

```bash
vim /etc/bind/named.conf
```

在最後面加一行：

```
include "/etc/bind/named.conf.tibame.com";
```

## 第七步：檢查並重新載入 DNS 服務

```bash
named-checkconf                                                    # 沒有輸出就是 OK
named-checkzone tibame.com /etc/bind/db.tibame.com                 # 要看到 OK
named-checkzone 42.168.192.in-addr.arpa /etc/bind/db.42.168.192    # 要看到 OK
systemctl reload bind9      # 重新讀設定，服務不中斷（DHCP 用 restart，DNS 隨時有人在查所以用 reload）
systemctl status bind9      # active (running)
journalctl -u named -n 20   # 要看到 zone tibame.com/IN: loaded serial 1
ss -anulp | grep named      # 確認 named 在各 IP 的 :53 監聽
```

| 日誌訊息 | 意思 |
| --- | --- |
| `loading ... failed: no owner` | zone 檔有一行開頭是空白（例如 SOA 前面），沒有載入 |
| `zone serial (1) unchanged` | 改了檔案但沒調 Serial（只有一台 DNS 時不影響） |
| `network unreachable resolving ... 2001:500:...` | 連不到根 DNS 的 IPv6，可忽略；或在 `/etc/default/named` 設 `OPTIONS="-u bind -4"` |

## 第八步：在 client 測試（指定問自己的 DNS）

```bash
# 格式：nslookup  要查什麼  要問哪台DNS
nslookup tibame.com      192.168.100.21
nslookup www.tibame.com  192.168.100.21
nslookup 192.168.42.150  192.168.100.21     # 反解
```

- 最後那個 IP 是「**問誰**」，不是答案。問 pfSense（.150）或 8.8.8.8 會查到網路上真正的 [tibame.com](http://tibame.com)（3.169.121.x）
- 沒有 `Non-authoritative answer` = 問到負責這個網域的 DNS（權威回答）

## 第九步：讓 dhcp-server 把這台 DNS 發給 client

```bash
vim /etc/dhcp/dhcpd.conf       # 在 dhcp-server 上改
```

subnet 區塊內：

```
  option domain-name-servers 192.168.100.21, 8.8.4.4, 8.8.8.8;   # 修改：第一順位改成 dns-server 對內的 IP
  option domain-name "tibame.com";                                # 新增：預設網域，只打 www 會自動補成 www.tibame.com
```

client 都在內網，所以填 dns-server **對內**的 IP（192.168.100.21）。只要改 dhcp-server 這一個地方，所有 DHCP client 重新取得 IP 就會自動拿到；固定 IP 的主機則要自己改 netplan。

```bash
systemctl restart isc-dhcp-server
systemctl status isc-dhcp-server
```

## 第十步：檢測（client1，不用指定 DNS）

![[Linux Server/assets/dns_query.svg]]

client 的 DNS 查詢路徑

```bash
netplan apply                 # 沒拿到新設定的話：ip addr flush dev ens33 && networkctl reconfigure ens33
resolvectl status ens33       # DNS Servers 第一個是 192.168.100.21
nslookup tibame.com
nslookup dns.tibame.com
nslookup www.tibame.com
nslookup email.tibame.com
nslookup 192.168.42.100
nslookup 192.168.42.150
nslookup 192.168.42.200
```

Ubuntu 的 nslookup 顯示 `Server: 127.0.0.53`，那是 systemd-resolved（本機代理），它會從 DNS 清單挑一台去問；前面的沒回應才換下一台，而且切換後可能一直用那台。偶爾查到官網代表它挑了 8.8.x.x，不是設定錯；要確定就在後面加上 192.168.100.21。

## 除錯紀錄

| 症狀 | 原因 | 解法 |
| --- | --- | --- |
| vim `E212`，檔名變成 `?etc/...` | 中文輸入法打出全形「／」 | 切英文半形；`:w 正確路徑` 另存 |
| `no owner` | SOA 那行開頭有空白或全形空白 | `@` 頂格；`cat -A` 檢查隱藏字元 |
| `has no NS records` | zone 檔（常見是反解）少了 NS | 加 `@ IN NS dns.tibame.com.` |
| `has no address records` | NS 指定的名字沒有 A 紀錄（例如 NS 寫 dns、A 寫 dnsserver） | 名字前後統一 |
| nslookup 查到 3.169.121.x | 問到外部 DNS 或問錯 server（pfSense） | 指定 `192.168.100.21` |
| `192.168.42.150: command not found` | 忘了打 nslookup | `nslookup 192.168.42.150 192.168.100.21` |
