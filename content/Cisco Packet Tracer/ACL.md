---
title: "ACL"
date: 2026-12-30
tags: [學習筆記, Cisco Packet Tracer]
---

> [!tip]
> **ACL（Access Control List）是一份比對名單**：在全域寫好規則，由上往下比對、第一條符合就照做、最後有隱藏的 deny any，再看拿去哪裡用，套在端口上就是擋或放封包，給 NAT 用就是挑出誰要轉址。

講義範例共用的拓樸（P1-18～24）：

1. [[Cisco Packet Tracer/assets/acl-topology.html|🔗 開啟互動圖：acl-topology]]

## 標準型 ACL（Standard）

- 命名方式：名字或編號 **1-99、1300-1999**
（用編號命名沒有行號功能，刪除一行就會刪除整份）
- 比對 **1 個條件、1 個欄位**：只看**來源 IP**
- 擋封包時比較少用（只能看來源，太粗），但 **NAT 挑轉址名單、VTY 限制誰能遠端登入**都用標準型
- 位置：**靠近目的地**（只看來源，放太前面會連其他正常流量一起擋掉）

指令結構：

```
Router(config)#access-list <號碼> <permit | deny> <來源IP> <wildcard mask>   # 全域：建立 ACL
Router(config)#access-list <號碼> permit any                                # 補 permit any（不然其他全被擋）
                                                                          # 隱藏的最後一行：deny any
Router(config)#interface <端口>
Router(config-if)#ip access-group <號碼> <in | out>                          # 端口：套用 ACL
```

- 一串 ACL 裡一定要有至少一個 permit，不然全部被隱藏的 deny any 擋掉
- in／out 以 router 為出發點：**in = 封包進入 router、out = 封包離開 router**
- 標準型沒寫 wildcard 時預設 0.0.0.0（單一主機）

### 範例

**題目**：只不允許主機 172.16.4.13 訪問伺服器 A（172.16.3.0/24），其他主機都允許。

**思路**：只擋一台 → 標準型；伺服器 A 在 E0 那邊，封包要從 E0「離開」router 才到伺服器 → 套在 **E0 out**（靠近目的地）。

```
Router>enable
Router#configure terminal
Router(config)#access-list 2 deny 172.16.4.13 0.0.0.0     # 擋這一台（= deny host 172.16.4.13）
Router(config)#access-list 2 permit any                   # 其他全部放行
                                                          # 隱藏：access-list 2 deny any
Router(config)#interface e0                               # 進入伺服器 A 那側的端口
Router(config-if)#ip access-group 2 out                   # 封包離開 E0 時檢查
Router(config-if)#end
```

講義討論：如果改套在 E1 in，172.16.4.13 連往 S0 那邊的其他網路也會被擋，所以標準型要靠近目的地。

## 擴充型 ACL（Extended）

- 命名方式：名字或編號 **100-199、2000-2699**（用編號命名沒有行號功能，刪除一行就會刪除整份）
- 比對 **3 個條件、4 個欄位**：**協定**、**來源 IP**、**目的 IP**、**port（服務）**
- 位置：**靠近來源**（條件很精準，越早擋越不浪費頻寬）

指令結構：

```
Router(config)#access-list <號碼> <permit | deny> <協定> <來源IP＋wildcard> <目的IP＋wildcard> [eq <port>]
Router(config)#access-list <號碼> permit ip any any        # 補 permit ip any any
                                                          # 隱藏的最後一行：deny ip any any
Router(config)#interface <端口>
Router(config-if)#ip access-group <號碼> <in | out>
```

| 協定欄位 | 意思 | 後面能接 |
| --- | --- | --- |
| `ip` | 所有 IP 流量 | 不接 port |
| `tcp`／`udp` | TCP／UDP | `eq 23` 這類 port |
| `icmp` | ping 等 | `echo`、`echo-reply` 這類 type |

常用 port：FTP 20、21／SSH 22／Telnet 23／HTTP 80／DNS 53／HTTPS 443。

### 範例

**題目**：只擋 172.16.4.0/24 用 Telnet 出 E0，其他流量都放行。

**思路**：要看協定和 port → 擴充型；靠近來源比較好，但講義範例套在 E0 out。

```
Router>enable
Router#configure terminal
Router(config)#access-list 102 deny tcp 172.16.4.0 0.0.0.255 any eq 23   # 擋這個網段的 Telnet
Router(config)#access-list 102 permit ip any any                         # 其他全部放行
                                                                         # 隱藏：deny ip any any
Router(config)#interface e0
Router(config-if)#ip access-group 102 out
Router(config-if)#end
```

FTP 要擋兩個 port：

```
Router(config)#access-list 101 deny tcp 172.16.4.0 0.0.0.255 172.16.3.0 0.0.0.255 eq 21   # FTP 控制
Router(config)#access-list 101 deny tcp 172.16.4.0 0.0.0.255 172.16.3.0 0.0.0.255 eq 20   # FTP 資料
Router(config)#access-list 101 permit ip any any
```

擋 ping（ICMP）：

```
Router(config)#access-list 110 deny icmp 172.16.4.0 0.0.0.255 any echo   # 擋這個網段發出的 ping
Router(config)#access-list 110 permit ip any any
```

## Named IP ACL（命名式）

用名字取代編號，**有行號（序號）**：可以插入、刪除單一行。

**Named Standard**（講義 P1-33）：只擋 172.16.4.13

```
Router>enable
Router#configure terminal
Router(config)#ip access-list standard TROUBLEMAKER        # 建立命名式標準 ACL，進入子模式
Router(config-std-nacl)#deny host 172.16.4.13              # 序號自動給 10
Router(config-std-nacl)#permit 172.16.4.0 0.0.0.255        # 序號 20
Router(config-std-nacl)#exit
Router(config)#interface e0
Router(config-if)#ip access-group TROUBLEMAKER out         # 套用時寫名字
```

**Named Extended**（講義 P1-34）：擋某網段的 Telnet

```
Router(config)#ip access-list extended BADGROUP
Router(config-ext-nacl)#deny tcp 172.16.4.0 0.0.0.255 any eq 23
Router(config-ext-nacl)#permit ip any any
Router(config-ext-nacl)#exit
Router(config)#interface e0
Router(config-if)#ip access-group BADGROUP out
```

**插入、刪除單一行**（講義 P1-35）

```
Router(config)#ip access-list standard TROUBLEMAKER        # 進入既有的 ACL
Router(config-std-nacl)#15 deny host 172.16.4.14           # 指定序號 15 → 插在 10 和 20 中間
Router(config-std-nacl)#no 20                              # 只刪掉序號 20 那行
```

- 序號沒寫時自動從 10 開始、每次 +10，所以中間有空可以插
- 較新的 IOS 也能用這招改編號式 ACL：`ip access-list standard 1` → `no 20`（PT 舊版可能不支援）

**註解（remark）**（講義 P1-36）

```
Router(config-ext-nacl)#remark Do not allow Jones subnet through          # 命名式
Router(config)#access-list 101 remark Permitting_John to Telnet to Server  # 編號式
```

## 檢視 ACL

```
Router#show access-lists               # 所有 ACL、每行序號、matches 次數
Router#show ip interface e0            # 這個端口套了什麼：Outgoing／Inbound access list is …
```

## 補充（講義重點）

**Wildcard 縮寫**（P1-14）

| 寫法 | 等於 | 意思 |
| --- | --- | --- |
| `host 172.16.4.13` | 172.16.4.13 0.0.0.0 | 一台主機 |
| `any` | 0.0.0.0 255.255.255.255 | 所有 IP |

Wildcard 也能一次比對多個連續網段：`172.30.16.0 0.0.15.255` = 172.30.16.0～172.30.31.0（P1-15）。

**設定要領**

1. 每個端口的 in、out 方向**各只能套 1 個** ACL
2. 由上往下比對，**越精準的規則放越上面**
3. 編號式不能調順序、刪一行 = 刪整份（`no access-list 號碼`）；命名式可以
4. 最後有隱藏的 deny any → 至少要有一個 permit
5. 先建 ACL 再套用到端口
6. ACL 只過濾**經過** router 的封包，router **自己發出**的不管（所以在 router 上 ping 測不出 ACL 效果，要用 PC 測）

**位置口訣**（P1-29）：**擴充型靠近來源、標準型靠近目的地。**

## ACL 的其他用途

**限制誰能遠端登入（VTY）**（P1-42）：只讓 IT 部門（VLAN 14）Telnet 進來

```
Router(config)#access-list 12 permit 10.1.14.64 0.0.0.31   # VLAN 14 網段
Router(config)#line vty 0 4
Router(config-line)#password cisco
Router(config-line)#login
Router(config-line)#access-class 12 in                     # VTY 用 access-class，不是 access-group
```

**只允許 SSH、不允許 Telnet**（P1-43）

```
Switch(config)#username xyz password abc123                 # 帳號密碼
Switch(config)#ip domain-name xyz.com                       # 產生金鑰前要先設網域名稱
Switch(config)#crypto key generate rsa                      # 產生 RSA 金鑰（SSHv2 要 1024 bit 以上）
Switch(config)#ip ssh version 2
Switch(config)#line vty 0 15
Switch(config-line)#login local                             # 用本機帳號登入
Switch(config-line)#transport input ssh                     # 只允許 SSH
```

**NAT 挑誰要轉址**：`access-list 1 permit 10.1.12.16 0.0.0.15` → `ip nat inside source list 1 …`（不套在端口上，見 LAB實作 階段 10）。

| 用途 | 套用指令 | 在哪打 |
| --- | --- | --- |
| 擋／放經過端口的封包 | `ip access-group` | 端口 |
| 限制遠端登入 | `access-class` | line vty |
| NAT 挑轉址名單 | `ip nat inside source list` | 全域 |
