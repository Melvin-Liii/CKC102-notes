---
title: "NAT"
date: 2026-12-30
tags: [學習筆記, Cisco Packet Tracer]
---

# NAT（Network Address Translation）

**讓私有網段 IP 可以在公有網路上上網**：路由器把封包的**私有 IP 換成公有 IP** 送出去，回來時再換回來。

**三個私有網段**（RFC 1918，Internet 上不能用）

- 10.0.0.0 ～ 10.255.255.255（10.X.X.X）
- 172.16.0.0 ～ 172.31.255.255（172.16～31.X.X）
- 192.168.0.0 ～ 192.168.255.255（192.168.X.X）

**NAT 種類總覽**

| 種類 | 對應方式 | 用在 | 實用度 |
| --- | --- | --- | --- |
| Dynamic NAT | 自動的**多對多**（一個私有 IP 佔一個公有 IP） | 用戶端上網 | 不實用（公有 IP 要很多個） |
| Static NAT | 固定的 **1 對 1** | 伺服器端（讓外面連進來） | 實用 |
| **PAT** | 自動的**多對 1**（靠 port 分辨） | 用戶端上網 | **最實用** |
| Port Forwarding | 固定的「公有 IP:port → 私有 IP:port」 | 伺服器端 | 業界最實用的伺服器轉址 |

**NAT 四種位址名稱**：inside／outside 看「主機在內網還是外網」，local／global 看「轉換前還是轉換後」

| 名稱 | 意思 | 例子 |
| --- | --- | --- |
| **Inside Local** | 內網主機**轉換前**的 IP（私有 IP） | PC 192.168.10.10 |
| **Inside Global** | 內網主機**轉換後**的 IP（公有 IP） | 209.165.200.226 |
| Outside Local | 外網主機在內網看起來的 IP | Web Server 209.165.201.1 |
| Outside Global | 外網主機真正的 IP | 209.165.201.1（一般跟 Outside Local 一樣） |

**所有 NAT 共通的一步：端口標示內外**（在端口模式設定）

```
RouterX(config)#interface fa0/0
RouterX(config-if)#ip nat inside          # 接內網的端口：從這裡進來的封包，來源 IP 要被轉
RouterX(config-if)#exit
RouterX(config)#interface s0/0/0
RouterX(config-if)#ip nat outside         # 接 Internet 的端口
RouterX(config-if)#exit
```

> [!warning]
> 只是**標示位置，不套用規則**；規則在全域那行。沒標示的話，全域設定好了也不會轉。

## Dynamic NAT（自動的多對多）

**一個私有 IP 佔一個公有 IP，IP 池裡面的 IP 用完，後面的人就不能上網了。**

### 詳細機制流程

1. 內網 PC 10.1.1.1 送出封包：SA 10.1.1.1 → DA Web
2. 路由器比對 ACL 符合 → 從 IP 池借一個公有 IP（209.165.200.225），寫進 **NAT Table**
3. 把 SA 換成 209.165.200.225 送上 Internet
4. Web 回覆：DA 209.165.200.225
5. 路由器查 NAT Table → 把 DA 換回 10.1.1.1 送給 PC

### 指令設定步驟

**格式**（①②③ 在全域，④ 在端口）

```
① ip nat pool <IP池名稱> <起始IP> <結束IP> netmask <子網路遮罩>
                                          # 定義公有 IP 池範圍（這裡用一般遮罩，不是 wildcard）
② access-list <編號> permit <私有網段> <wildcard mask>
                                          # 寫 ACL，決定哪些私有 IP 要轉址（ACL 用 wildcard mask）
③ ip nat inside source list <ACL編號> pool <IP池名稱>
                                          # 把 ①② 綁在一起：內網中符合 ACL 的，從 IP 池撈 IP 轉址
④ 端口標示 ip nat inside／outside
```

**例子**

```
RouterX(config)#ip nat pool NET209 209.165.200.225 209.165.200.238 netmask 255.255.255.240
RouterX(config)#access-list 1 permit 192.168.1.0 0.0.0.255
RouterX(config)#ip nat inside source list 1 pool NET209
RouterX(config)#interface fa0/0
RouterX(config-if)#ip nat inside
RouterX(config-if)#exit
RouterX(config)#interface s0/0/0
RouterX(config-if)#ip nat outside
RouterX(config-if)#exit
```

> [!note]
> **回程路由**：IP 池如果不是對外端口的網段，**Internet Router 要加一筆指回 IP 池的路由**，封包才回得來（lab 題目五）：
> `Internet(config)#ip route 171.69.233.208 255.255.255.240 193.16.1.254`

## Static NAT（固定的 1 對 1）

**一個私有 IP 固定對應一個公有 IP**，用在**伺服器**：外面的人可以主動連進來。

### 詳細機制流程

1. 先寫死對應：Web Server 10.1.1.2 ↔ 209.165.200.225
2. Internet 用戶連 `http://209.165.200.225` → 路由器把 DA 換成 10.1.1.2 → ✅ 連得到
3. Internet 用戶連 `http://10.1.1.2`（私有 IP）→ ❌ 連不到
4. 伺服器回覆時，SA 10.1.1.2 換成 209.165.200.225 送出去

### 指令設定步驟

**格式**（不用 IP 池、不用 ACL）

```
① ip nat inside source static <內網IP> <公網IP>
                                          # 直接指定內網 IP 要用哪個公網 IP（要寫主機 IP，不是網段）
② 端口標示 ip nat inside／outside
```

**例子**

```
RouterX(config)#ip nat inside source static 10.1.1.2 209.165.200.225
RouterX(config)#interface e0
RouterX(config-if)#ip nat inside
RouterX(config-if)#exit
RouterX(config)#interface s0
RouterX(config-if)#ip nat outside
RouterX(config-if)#exit
```

- 設好**馬上就出現在 NAT Table**，不用等封包經過（Dynamic NAT、PAT 要等有封包才會產生紀錄）
- 公網 IP 不是對外端口網段的話，一樣要在 Internet Router 加回程路由

### Port Forwarding（Static NAT ＋ 指定 port）

一個公有 IP 給**多台伺服器**共用，用 **port** 分開：

```
RouterX(config)#ip nat inside source static tcp 10.1.2.10 80 193.16.1.254 80
                                          # 外面連 193.16.1.254:80 → 送到網頁伺服器 10.1.2.10:80
RouterX(config)#ip nat inside source static tcp 10.1.2.20 21 193.16.1.254 21
                                          # 外面連 193.16.1.254:21 → 送到 FTP 伺服器 10.1.2.20:21
```

## PAT（Port Address Translation／NAT Overloading，自動的多對 1）

**讓私有網段 IP 可以在公有網路上上網。多個私有 IP 佔一個公有 IP。如何做到？靠轉 port 號。**  
PAT 也算 NAT 的一種，所以又叫 NAT Overload。

### 詳細機制流程

1. 內網兩台 PC 同時上網：10.1.1.2:1723、10.1.1.1:1024
2. 路由器把 SA 都換成**同一個公有 IP**，port 盡量保留原本的
3. 第三個連線 10.1.1.1:1723 跟第一個 port **撞號** → 改成 1724
4. 回程封包回來，路由器看 **port** 就知道要還給哪一台

| Inside Local（IP:port） | Inside Global（IP:port） |
| --- | --- |
| 10.1.1.2:1723 | 209.165.200.225:**1723** |
| 10.1.1.1:1024 | 209.165.200.225:**1024** |
| 10.1.1.1:1723 | 209.165.200.225:**1724**（撞號才改） |

### 指令設定步驟

**格式**（不用 IP 池，直接借對外端口的 IP）

```
① access-list <編號> permit <私有網段> <wildcard mask>
                                          # 寫 ACL，決定哪些私有 IP 要轉址
② ip nat inside source list <ACL編號> interface <對外端口> overload
                                          # 內網中符合 ACL 的，轉成對外端口的 IP
                                          # overload：共用同一個 IP，用不同 port 分辨
③ 端口標示 ip nat inside／outside
```

**例子**

```
RouterX(config)#access-list 1 permit 192.168.3.0 0.0.0.255
RouterX(config)#ip nat inside source list 1 interface serial0/0/0 overload
                                          # 寫端口名稱，路由器自動用它的 IP
RouterX(config)#interface fa0/0
RouterX(config-if)#ip nat inside
RouterX(config-if)#exit
RouterX(config)#interface serial0/0/0
RouterX(config-if)#ip nat outside
RouterX(config-if)#exit
```

- 用的是對外端口的 IP，Internet Router 本來就有路由，**不用加回程路由**

## 三種 NAT 指令比較

|  | Dynamic NAT | Static NAT | PAT |
| --- | --- | --- | --- |
| IP 池 | ✅ | ❌ | ❌（用對外端口 IP） |
| ACL | ✅ | ❌ | ✅ |
| 綁定那行結尾 | `list 1 pool 名稱` | `static 內網IP 公網IP` | `list 1 interface 端口 overload` |
| 端口 inside／outside | ✅ | ✅ | ✅ |
| NAT Table 何時出現 | 有封包經過才有 | **設好就有** | 有封包經過才有 |

## 檢查與除錯

```
RouterX#show ip nat translations          # NAT Table：誰被轉成什麼（PAT 會帶 port）
RouterX#show ip nat statistics            # inside／outside 端口、轉了幾筆、hits／misses
RouterX#debug ip nat                      # 即時顯示每個被轉址的封包（看完記得 undebug all）
RouterX#clear ip nat translation *        # 清空所有「動態」轉址紀錄（Static 的不會被清）
```
