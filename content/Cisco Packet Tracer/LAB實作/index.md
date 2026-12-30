---
title: "LAB實作"
date: 2026-12-30
tags: [學習筆記, Cisco Packet Tracer, LAB實作]
---

## 完整拓樸

1. [[Cisco Packet Tracer/assets/lab-topology-full.html|🔗 開啟互動圖：lab-topology-full]]

## Lab 1：L2 Switch 基礎（Ch2）

2. [[Cisco Packet Tracer/assets/switch-topology.html|🔗 開啟互動圖：switch-topology]]

全部在同一個網段 `10.1.1.0/24`。S1 的 Fa0/24 接 S2 的 Fa0/23。

**▸ 接線**

| 線 | 線材 | 用在 |
| --- | --- | --- |
| 實線 | 直通線（Straight-through） | **不同組**設備互接：PC↔Switch、Router↔Switch |
| 虛線 | 跳線（Crossover） | **同組**設備互接：Switch↔Switch、PC↔PC、PC↔Router |

分組：A 組＝Switch、Hub；B 組＝PC、Server、Router。不確定時用閃電圖示（自動選線）。線兩端紅色三角形＝不通，綠色＝通。現在的實機大多支援 Auto-MDIX，接哪種都通，但考試要會這個規則。

**▸ 設定 PC 的 IP**

1. 點 PC → **Desktop** → **IP Configuration** → 填 IP 和 Subnet Mask（`/24`＝`255.255.255.0`）
2. 點 PC → **Desktop** → **Command Prompt** → `ipconfig` 確認有設好（滑鼠停在 PC 上也會顯示 IP）

`/24` 代表前 24 位元是網路部分。前三段一樣（`10.1.1`）就是同一個網路，可以直接傳；不同網路要經過 default gateway。

**▸ 測試連線**

```
C:\> ping 10.1.1.123        ← 送 4 個就結束
C:\> ping -t 10.1.1.123     ← 一直 ping，按 Ctrl+C 停止
C:\> arp -a                 ← 看 ARP 快取
C:\> arp -d                 ← 清掉 ARP 快取
```

跨交換器互 ping：PC1 ping PC3、PC2 ping PC4，再到 S1、S2 分別 `show mac-address-table`。第一次 ping 前一兩個可能 timeout，那是在做 ARP。`ping -t` 可以讓流量持續，MAC 表就不會因為 300 秒老化被清掉。

**▸ Place Note（把 MAC 標在圖上）**

點 PC → **Config** → **FastEthernet0** → 複製 MAC Address → 主畫面左上角 **Place Note** → 貼上。（也可以在 Command Prompt 打 `ipconfig /all` 看 Physical Address）

**▸ Simulation 模式（追蹤封包路徑）**

1. 右下角切到 **Simulation**（碼錶圖示）
2. **Edit Filters** 選要看的協定，例如 ARP、ICMP
3. 從 PC1 ping PC3
4. 一直按 Play／下一步，就能看到封包一站一站走，Event List 會列出每一步
- 在 Simulation 模式下封包不會自己跑，要按 Play 才會往前；回到 Realtime（時鐘圖示）才會自動跑
- 看不到 ARP？代表 PC 已經知道對方的 MAC 了。先在 PC 上 `arp -d` 清掉快取，按 **Reset Simulation** 再 ping 一次
- 明明是單播卻被 flood？代表 switch 的 MAC 表已經老化清空，但 PC 的 ARP 快取還在（未知單播 flooding）

**▸ 常見狀況**

| 狀況 | 原因 |
| --- | --- |
| switch 的 MAC 表是空的或少了 | 超過 300 秒沒流量被老化，或 switch 重開過（RAM 清空） |
| `show arp` 是空的 | switch 沒設管理 IP，或還沒跟任何人用 IP 通訊 |
| `ping -t` 停不下來 | 它本來就會一直跑，按 Ctrl+C |
| 畫面停住不動 | 可能在 Simulation 模式，要按 Play 或切回 Realtime |

## Lab 2：完整建置流程（附件 9-6＋9-7）

照實際做的順序記。每個階段：**要做什麼 → 為什麼 → 指令 → 測試**。拓樸、IP 都看最上面的完整拓樸圖。

```
階段 0 拉線
階段 1 Switch 基本設定（hostname、密碼、網管 IP）
階段 2 PC／Server 填 IP
階段 3 建 VLAN
階段 4 指派 VLAN 給端口（access）
階段 5 Switch 之間做 trunk（native 99）        → 測試 1：同 VLAN 互通
階段 6 R1 Router-on-a-stick＋S1 Fa0/5 trunk      → 測試 2：不同 VLAN 互通
階段 7 路由器端口、Serial、Loopback             → 測試 3：相鄰設備互通
階段 8 浮動靜態路由                             → 測試 4：主線斷了走備援
階段 9 Multi-Area OSPF＋passive＋Hello/Dead     → 測試 5：全部網段互通
階段 10 連 Internet：預設路由＋NAT              → 測試 6：VLAN 12、13 上網
階段 11 R6 預設路由＋PAT                     → 測試 7：R6-PC5 上網
階段 12 R2-DMZ Static NAT                      → 測試 8：Internet 連進 DMZ
階段 13 R2 Fa0/0 Extended ACL                  → 測試 9：伺服器存取控制
階段 14 IPsec VPN（R1 ↔ R6）                  → 測試 10：R6-PC6 ↔ R3-PC1
```

> [!tip]
> **解題總邏輯：由下往上蓋。**第 2 層（Switch、VLAN、trunk）先通 → 第 3 層（Gateway、路由）再通 → 最後才連外（NAT）。每蓋完一層就測，出問題才知道是哪一層壞。

### 階段 0：拉線

| 連接 | 線 |
| --- | --- |
| PC／Server／Router ↔ Switch | 直通線（實線） |
| Switch ↔ Switch（S1–S2 的 Fa0/23、Fa0/24） | 交叉線（虛線） |
| Router ↔ Router | Serial（先點的那台是 DCE） |

路由器沒有 Serial 孔：Physical → 關電源 → 拖 **HWIC-2T** 進插槽 → 開電源。

### 階段 1：Switch 基本設定（S1、S2 都做）

為什麼：先讓交換器可以被辨識（hostname）、被保護（密碼）、被遠端管理（網管 IP）。

**① 設主機名稱**

```
Switch>enable
Switch#configure terminal
Switch(config)#hostname S1                        # 改名，S2 就打 S2
S1(config)#no ip domain-lookup                    # 打錯指令不會卡住查 DNS
```

**② 設密碼**

```
S1(config)#enable secret class                    # 進 # 的密碼（密碼依題目）
S1(config)#line console 0
S1(config-line)#password cisco                    # console 密碼
S1(config-line)#login                             # 啟用密碼檢查（沒打密碼不生效）
S1(config-line)#exit
```

**③ 設網管 IP 與 Default Gateway**

```
S1(config)#interface vlan 99                      # 網管 IP 放在 VLAN 99 的虛擬介面（SVI）
S1(config-if)#ip address 10.1.99.101 255.255.255.0   # S2 是 .102
S1(config-if)#no shutdown
S1(config-if)#exit
S1(config)#ip default-gateway 10.1.99.254         # 全域：整台只有一個出口 = R1 Fa0/0.99
```

- 交換器是 L2，實體端口不能設 IP → 網管 IP 只能設在 SVI
- 不用 VLAN 1 當網管 VLAN（所有端口預設都在 VLAN 1，不安全）
- Vlan99 要等階段 3 建好 VLAN 99、有端口在用，才會 up

### 階段 2：PC／Server 填 IP

點設備 → Desktop → IP Configuration → Static。Packet Tracer 預設帶 255.255.255.0，要改成正確遮罩。

| 設備 | IP | 遮罩 | Gateway |
| --- | --- | --- | --- |
| VLAN12-RD1／RD2 | 10.1.12.17／.18 | 255.255.255.240 | 10.1.12.30 |
| VLAN13-Sales1／Sales2 | 10.1.13.25／.26 | 255.255.255.248 | 10.1.13.30 |
| VLAN14-IT | 10.1.14.65 | 255.255.255.224 | 10.1.14.94 |
| Mgmt Server | 10.1.99.100 | 255.255.255.0 | 10.1.99.254 |

怎麼算：/28 區塊 16 → 10.1.12.16～31，網段 .16、廣播 .31、可用 .17～.30  
Gateway 慣例用**最後一個可用**（.30），PC 從第一個（.17）開始排

### 階段 3：建 VLAN（S1、S2 都要建全部 4 個）

為什麼：VLAN 要先存在，端口才能分進去。封包會經過的交換器都要有這個 VLAN（S1 沒接 IT 的 PC，但 VLAN 14 要經過 S1 才到 R1）。

```
S1(config)#vlan 12
S1(config-vlan)#name RD                           # 取名
S1(config-vlan)#vlan 13
S1(config-vlan)#name Sales
S1(config-vlan)#vlan 14
S1(config-vlan)#name IT
S1(config-vlan)#vlan 99
S1(config-vlan)#name Mgmt
S1(config-vlan)#exit
```

### 階段 4：指派 VLAN 給端口（access）

| 端口 | S1 | S2 |
| --- | --- | --- |
| Fa0/11-14 | VLAN 12（RD1） | VLAN 12（RD2） |
| Fa0/15-18 | VLAN 13（Sales1） | VLAN 13（Sales2） |
| Fa0/19-20 | — | VLAN 14（IT） |
| Fa0/21 | VLAN 99（Mgmt Server） | — |

```
S1(config)#interface range fa0/11-14
S1(config-if-range)#switchport mode access        # 接終端設備，只走一個 VLAN
S1(config-if-range)#switchport access vlan 12     # 分給 VLAN 12
S1(config-if-range)#interface range fa0/15-18
S1(config-if-range)#switchport mode access
S1(config-if-range)#switchport access vlan 13
S1(config-if-range)#interface fa0/21
S1(config-if)#switchport mode access
S1(config-if)#switchport access vlan 99           # 只有 S1

S2(config)#interface range fa0/19-20
S2(config-if-range)#switchport mode access
S2(config-if-range)#switchport access vlan 14     # 只有 S2
```

PC 一定要接在對的範圍：RD 的 PC 接到 Fa0/15 就會跑進 VLAN 13。

### 階段 5：Switch 之間做 trunk（S1、S2 的 Fa0/23-24）

為什麼：一條線要同時走 12、13、14、99，只有 trunk 能帶多個 VLAN（靠 802.1Q 標籤分）。

```
S1(config)#interface range fa0/23-24
S1(config-if-range)#switchport mode trunk                        # 設成 trunk
S1(config-if-range)#switchport trunk native vlan 99              # 沒標籤的流量算 VLAN 99（兩端要一樣）
S1(config-if-range)#switchport trunk allowed vlan 12,13,14,99    # 只讓這 4 個 VLAN 過
```

- S2 打一模一樣的；只設好一邊時會跳 native VLAN mismatch，兩邊都設完就好
- 之後要加 VLAN 用 `switchport trunk allowed vlan add X`，沒加 `add` 會整個覆蓋
- 兩條線一定有一條橘燈：STP 擋掉備援線避免迴圈，正常

**▸ 測試 1：同 VLAN 跨交換器**

| 測試 | 結果 |
| --- | --- |
| RD1 ping RD2、Sales1 ping Sales2 | ✅ 通（經過 trunk） |
| S1#ping 10.1.99.102、Mgmt Server ping .101／.102 | ✅ 通（都在 VLAN 99） |
| RD1 ping Sales1、Mgmt ping RD1 | ❌ 不通是正常的：不同 VLAN 要經過路由器 |

```
S1#show vlan brief           # VLAN 有沒有建、端口分對沒（trunk 端口不會出現在這）
S1#show interfaces trunk     # Fa0/23-24 trunking、native 99、allowed 12-14,99
S1#show ip interface brief   # Vlan99 up/up
```

### 階段 6：R1 Router-on-a-stick（讓不同 VLAN 互通）

為什麼：不同 VLAN = 不同網段，一定要第 3 層設備轉送。R1 只用一條線接 S1，所以把 Fa0/0 切成好幾個**子介面**，每個子介面負責一個 VLAN。

**① S1 接 R1 的 Fa0/5 設 trunk**（R1 要收到所有 VLAN 的封包）

```
S1(config)#interface fa0/5
S1(config-if)#switchport mode trunk
S1(config-if)#switchport trunk native vlan 99
S1(config-if)#switchport trunk allowed vlan 12,13,14,99
```

**② R1 切子介面**

```
R1(config)#interface fa0/0
R1(config-if)#no ip address                               # 實體口不放 IP
R1(config-if)#no shutdown                                 # 一定要開，不然子介面全部不能用
R1(config-if)#interface fa0/0.2                           # 子介面（編號自己取）
R1(config-subif)#encapsulation dot1q 12                   # 收 tag = 12 的封包（要在設 IP 前打）
R1(config-subif)#ip address 10.1.12.30 255.255.255.240    # VLAN 12 的 gateway
R1(config-subif)#interface fa0/0.3
R1(config-subif)#encapsulation dot1q 13
R1(config-subif)#ip address 10.1.13.30 255.255.255.248    # VLAN 13 的 gateway
R1(config-subif)#interface fa0/0.4
R1(config-subif)#encapsulation dot1q 14
R1(config-subif)#ip address 10.1.14.94 255.255.255.224    # VLAN 14 的 gateway
R1(config-subif)#interface fa0/0.99
R1(config-subif)#encapsulation dot1q 99 native            # native：處理沒有 tag 的封包
R1(config-subif)#ip address 10.1.99.254 255.255.255.0     # VLAN 99 的 gateway
```

> [!note] 為什麼子介面要填各 VLAN 的 gateway？
> Gateway 的定義就是「路由器在這個網段裡的 IP」。PC 要去別的網段，只能先交給**同網段**的路由器，所以 R1 必須在每個 VLAN 裡都有一個 IP：子介面伸進那個 VLAN，它的 IP 就成為那個 VLAN 的 gateway，PC 再把它填進 Gateway 欄位。兩邊要一致，不然 PC 找不到出口。

- `encapsulation dot1q 12` = 這個子介面認 VLAN 12 的標籤；子介面編號只是名字
- **dot1q** = **IEEE 802.1Q** 的念法：「.」念 dot，所以 802**.1Q** → **dot1Q**。它是 VLAN 標籤的國際標準，在封包裡插 4 byte 的 tag 寫明屬於哪個 VLAN；`encapsulation` 就是「用這種格式包封包」
- `.99` 加 `native`：S1 的 trunk native 是 99，VLAN 99 的封包沒有標籤，R1 要知道沒標籤的算 99

**▸ 測試 2：不同 VLAN 互通**

| 測試 | 結果 |
| --- | --- |
| RD1 ping Sales1、RD2 ping IT | ✅ 通，**TTL 127**（128 − 1，經過一台路由器） |
| RD2 ping Mgmt Server | ✅ 通 |
| R1#ping 10.1.99.101 | ✅ 通（R1 到 S1 網管） |

不通時一段一段 ping：PC ping 自己的 gateway → R1 ping 目的地。曾經踩過：Mgmt Server 接的 Fa0/21 沒分進 VLAN 99。

### 階段 7：路由器端口、Serial、Loopback

為什麼：每台路由器先把自己的線接通，相鄰設備才能互相溝通，後面的路由才有基礎。

> [!note] DCE、DTE、時脈是什麼？
> Serial 線傳資料時，兩端要照同一個節拍送和收 0、1，不然會讀錯。這個節拍就是**時脈（clock）**，決定每秒送幾個 bit，也就是線路速度。
> - **DCE**（Data Communications Equipment）：**提供時脈**的那端，打拍子的人。現實中是電信業者的設備（數據機），所以要設 `clock rate`
> - **DTE**（Data Terminal Equipment）：**跟著時脈**的那端，跟著拍子的人。現實中是客戶的路由器，不用設
> Lab 裡兩台路由器直接用線接，中間沒有電信設備，所以要讓其中一台路由器假裝成 DCE 來打拍子。哪一端是 DCE 由**線頭**決定（Packet Tracer：先點的那台），不是自己選的。DCE 沒設 `clock rate`，兩端對不上節拍，端口會是 up／down。

| 線路 | 兩端 IP | DCE | 速度 |
| --- | --- | --- | --- |
| R1 ↔ R2 | R1 S0/0/0 .1 ↔ R2 S0/0/0 .2（192.168.123.0/30） | R2 | 128K |
| R1 ↔ R3 | R1 S0/0/1 .5 ↔ R3 S0/0/0 .6（192.168.123.4/30） | R1 | 64K |
| R2 ↔ R3 | R2 S0/0/1 .9 ↔ R3 S0/0/1 .10（192.168.123.8/30） | R2 | 128K |
| R1 ↔ Internet | R1 S0/1/1 .254 ↔ Internet S0/0/0 .253（193.16.1.252/30） | Internet | 64K |
| Internet ↔ R6 | Internet S0/0/1 .253 ↔ R6 S0/0/0 .254（193.16.6.252/30） | Internet | 64K |

```
# DCE 端（例：R2 S0/0/0）
R2(config)#interface s0/0/0
R2(config-if)#ip address 192.168.123.2 255.255.255.252
R2(config-if)#clock rate 128000          # 第 1 層：線路速度，bps，只有 DCE 設
R2(config-if)#bandwidth 128              # 第 3 層：給 OSPF 算 cost，Kbps，兩端都設
R2(config-if)#no shutdown

# DTE 端（例：R1 S0/0/0）
R1(config)#interface s0/0/0
R1(config-if)#ip address 192.168.123.1 255.255.255.252
R1(config-if)#bandwidth 128              # 不用 clock rate
R1(config-if)#no shutdown

# Loopback（R1、R2、R3、R6；Internet 不用）
R1(config)#interface loopback 0
R1(config-if)#ip address 192.168.99.1 255.255.255.255   # /32，Router ID＝網管 IP

# 一般 LAN 端口（例：R2 接 Server、R3 接 PC）
R2(config)#interface fa0/0
R2(config-if)#ip address 172.16.100.254 255.255.255.0   # Server 的 gateway
R2(config-if)#no shutdown                               # 路由器端口預設關著
```

- 誰是 DCE 看線怎麼接，用 `show controllers s0/0/0` 確認
- 各台完整端口照拓樸圖打；Internet 的 Fa0/0、Fa0/1 是 WWW、User 的 gateway

**▸ 測試 3**

```
R1#show ip interface brief       # 每個端口 IP 對、up/up
R1#show controllers s0/0/1       # DCE／DTE、clock rate
R1#show cdp neighbors detail     # 對面接的是誰、哪個端口、IP（查接錯線）
R1#ping 192.168.123.2            # 相鄰路由器互通
```

此時只有**相鄰**設備通；跨路由器還不通（例：R3-PC ping 不到 Server1），因為路由表只有直連網段。

### 階段 8：浮動靜態路由

**題目**：VLAN 14（10.1.14.64/27）到 R3-PC2（10.3.2.0/24），主要走 R1–R3（AD 1），備援走 R1–R2–R3（AD 2）。

**思路**：

1. 目的地寫**網段**，不是電腦 IP
2. 沿路一台一台問：「去那個網段，下一步交給誰？」→ 下一站寫**對面那台**同一條線上的 IP
3. 跟目的地直連的路由器不用設
4. 去程設完，回程反過來再走一次
5. 同一台對同一目的地有兩條路（分岔點 R1、R3），備援那條才加 AD 2

```
# 主要
R1(config)#ip route 10.3.2.0 255.255.255.0 192.168.123.6          # 去：交給 R3
R3(config)#ip route 10.1.14.64 255.255.255.224 192.168.123.5      # 回：交給 R1
# 備援（經 R2）
R1(config)#ip route 10.3.2.0 255.255.255.0 192.168.123.2 2        # 去：交給 R2，AD 2
R2(config)#ip route 10.3.2.0 255.255.255.0 192.168.123.10         # R2 只有一條路，不用 AD
R3(config)#ip route 10.1.14.64 255.255.255.224 192.168.123.9 2    # 回：交給 R2，AD 2
R2(config)#ip route 10.1.14.64 255.255.255.224 192.168.123.1
```

**▸ 測試 4**

```
R1#show run | include ip route        # 備援那行有沒有打進去（路由表看不到）
R1#show ip route static               # 正常：[1/0] via .6
VLAN14-IT：C:\>tracert 10.3.2.10       # 第 2 跳 192.168.123.6 = 走主線
R1(config)#interface s0/0/1
R1(config-if)#shutdown                # 模擬主線斷
R1#show ip route static               # 變成 [2/0] via .2
VLAN14-IT：C:\>tracert 10.3.2.10       # 第 2 跳 192.168.123.2 = 改走 R2
R1(config-if)#no shutdown             # 測完開回來
```

這兩個網段在階段 9 被排除在 OSPF 外，所以靜態路由要留著，不會跟 OSPF 衝突。

### 階段 9：Multi-Area OSPF

**題目**：

1. R1／R2／R3 的 Router ID＝192.168.99.1／.2／.3，而且要 ping 得到
2. 依拓樸 Area 啟動所有直連端口和 Loopback；排除 R1 S0/1/1、R1 VLAN 14、R3 Fa0/1。R1 用方法二（子網段）、R2 用方法三（端口 IP）、R3 用端口啟動
3. 用 passive-interface 以最少行數優化

**思路**：先劃 Area（R1 全部 Area 0；R2、R3 的 serial 在 Area 0、LAN 和 Lo0 在 Area 2／3 → 它們是 ABR）→ 先讓 OSPF 通 → 再優化。Process ID 各台不同（1／2／3），只在本機有意義。

```
# R1：方法二（網段＋wildcard），全部 Area 0
R1(config)#router ospf 1
R1(config-router)#router-id 192.168.99.1                  # Router ID
R1(config-router)#network 192.168.123.0 0.0.0.3 area 0    # R1–R2
R1(config-router)#network 192.168.123.4 0.0.0.3 area 0    # R1–R3
R1(config-router)#network 10.1.12.16 0.0.0.15 area 0      # VLAN 12
R1(config-router)#network 10.1.13.24 0.0.0.7 area 0       # VLAN 13
R1(config-router)#network 10.1.99.0 0.0.0.255 area 0      # VLAN 99
R1(config-router)#network 192.168.99.1 0.0.0.0 area 0     # Lo0（宣告出去才 ping 得到 RID）

# R2：方法三（端口 IP＋0.0.0.0）
R2(config)#router ospf 2
R2(config-router)#router-id 192.168.99.2
R2(config-router)#network 192.168.123.2 0.0.0.0 area 0    # S0/0/0
R2(config-router)#network 192.168.123.9 0.0.0.0 area 0    # S0/0/1
R2(config-router)#network 172.16.100.254 0.0.0.0 area 2   # Fa0/0
R2(config-router)#network 192.168.99.2 0.0.0.0 area 2     # Lo0

# R3：端口啟動
R3(config)#router ospf 3
R3(config-router)#router-id 192.168.99.3
R3(config-router)#exit
R3(config)#interface s0/0/0
R3(config-if)#ip ospf 3 area 0
R3(config-if)#interface s0/0/1
R3(config-if)#ip ospf 3 area 0
R3(config-if)#interface fa0/0
R3(config-if)#ip ospf 3 area 3
R3(config-if)#interface loopback 0
R3(config-if)#ip ospf 3 area 3                            # Fa0/1 不設（排除）
```

**▸ 測試 5-1：OSPF 有沒有通**

```
R1#show ip ospf neighbor          # 兩個鄰居 FULL/ -（Serial 不選 DR）
R1#show ip ospf interface brief   # 端口和 Area 對嗎？沒有 Fa0/0.4、S0/1/1
R1#show ip route                  # O = 同 Area、O IA = 別的 Area
R1#ping 192.168.99.2              # 第 1 題：Router ID ping 得到
```

R1 路由表要看到：O IA 172.16.100.0（782）、O IA 10.3.1.0（1563 ×2 條 = ECMP）。

**第 3 題：passive-interface（OSPF 通了再做）**

接 PC／Server、沒有鄰居的端口不送 Hello，網段照樣宣告。

```
R1(config)#router ospf 1
R1(config-router)#passive-interface default          # R1 要關的多：先全關
R1(config-router)#no passive-interface s0/0/0        # 再開有鄰居的
R1(config-router)#no passive-interface s0/0/1
R2(config)#router ospf 2
R2(config-router)#passive-interface fa0/0            # 只有一個：直接指定
R3(config)#router ospf 3
R3(config-router)#passive-interface fa0/0            # Fa0/1 沒加入 OSPF，不用 passive
```

**Hello／Dead 改 1／4 秒**（更快發現斷線，同一條線兩端要一樣）

```
R1(config)#interface s0/0/0
R1(config-if)#ip ospf hello-interval 1
R1(config-if)#ip ospf dead-interval 4
R2(config)#interface s0/0/0              # 對面也要改
R2(config-if)#ip ospf hello-interval 1
R2(config-if)#ip ospf dead-interval 4
```

**▸ 測試 5-2**：VLAN 12、13 的 PC ping 172.16.100.254（Area 2）、10.3.1.254（Area 3）都通；鄰居還是 FULL。

| 踩過的錯 | 原因 | 處理 |
| --- | --- | --- |
| R1 學不到 172.16.100.0 | R2 打成 `network 192.168.123.254` | `no` 掉，改 172.16.100.254 |
| R1、R2 學不到 Area 3 | R3 沒產生 Area 3 的 Router LSA（PT bug） | 存檔後 reload R3 |

### 階段 10：連 Internet（預設路由＋NAT）

**題目**：VLAN 12 要上網（ping 200.200.200.200）；R1 不能跟 Internet 跑 OSPF（Internet 是 ISP，動態路由有資安風險）。之後老師改成：VLAN 13 用動態 NAT，pool 171.69.233.210～222/28。

**思路**：

1. **去程**：R1 不知道 Internet 在哪 → 預設路由
2. **回程**：私有 IP 在 Internet 上不能路由 → NAT 換成公有 IP
3. R1 對外只有一個 IP → VLAN 12 用 **PAT**（大家共用、靠 port 分）
4. R2、R3 也要知道上網往 R1 送 → `default-information originate`

**① 預設路由＋宣告給 OSPF**

```
R1(config)#ip route 0.0.0.0 0.0.0.0 193.16.1.253     # 不認識的全部交給 Internet
R1(config)#router ospf 1
R1(config-router)#default-information originate      # R2、R3 自動學到 O*E2 0.0.0.0/0（R1 = ASBR）
```

**② NAT：標內外 → 名單 → 綁定**

```
R1(config)#interface fa0/0.2
R1(config-subif)#ip nat inside                       # VLAN 12 是內網
R1(config-subif)#interface fa0/0.3
R1(config-subif)#ip nat inside                       # VLAN 13 是內網
R1(config-subif)#interface s0/1/1
R1(config-if)#ip nat outside                         # 往 Internet 是外網
R1(config-if)#exit

R1(config)#access-list 1 permit 10.1.12.16 0.0.0.15  # 名單 1：VLAN 12（PAT 用）
R1(config)#ip nat inside source list 1 interface s0/1/1 overload
                                                     # PAT：全部換成 S0/1/1 的 IP，用 port 分

R1(config)#access-list 2 permit 10.1.13.24 0.0.0.7   # 名單 2：VLAN 13（動態 NAT 用）
R1(config)#ip nat pool NET171 171.69.233.210 171.69.233.222 netmask 255.255.255.240
R1(config)#ip nat inside source list 2 pool NET171   # 動態 NAT：一台借一個 pool 裡的 IP

Internet(config)#ip route 171.69.233.208 255.255.255.240 193.16.1.254
                                                     # pool 不是 Internet 直連的網段，回程要指回 R1
```

- 轉址方式不同 → 名單分兩份（一種用途一份 ACL）
- PAT 不用在 Internet 加路由：換成 193.16.1.254 是 Internet 直連的網段；動態 NAT 的 pool 不是，所以要加
- 編號式 ACL 不能只刪一行（會整份刪），要刪單行：`ip access-list standard 1` → `no 序號`

**▸ 測試 6**

```
VLAN12／13 的 PC：C:\>ping 200.200.200.200    # 要通（第一次可能掉幾個：ARP）
R1#show ip nat translations                  # 12.x → 193.16.1.254:port；13.x → 171.69.233.210
R1#show ip nat statistics                    # inside／outside 端口有沒有標對
R1#show access-lists                         # matches 有沒有增加
R2#show ip route                             # 有 O*E2 0.0.0.0/0
```

| 踩過的錯 | 原因 | 處理 |
| --- | --- | --- |
| R1 自己 ping 得到 Internet，PC 不行 | 預設路由後補的，前一次 ping 在補之前 | 再 ping 一次；ICMP 的 NAT 記錄約 60 秒就消失，ping 完馬上看 |
| ACL 打錯編號、網段 | VLAN 13 寫到別份、網段寫成 .0 | 整份 `no access-list` 重打 |
| 預設路由打成 192.16.1.253 | 下一站不存在，不會進路由表 | `no ip route ...` 刪掉 |

### 階段 11：大陸端上網（R6 預設路由＋PAT）

**題目**（題目五第 1 小題）：R6 的 fa0/1 內網用戶（R6-PC5，10.5.0.0/24）用 PAT 上網，轉成 R6 S0/0/0 的公有 IP；不需要在 Internet 加路由。

**思路**：

1. **去程**：R6 路由表只有直連網段 → 預設路由交給 Internet（193.16.6.253）
2. **回程**：私有 IP 回不來 → PAT 換成 S0/0/0 的 193.16.6.254
3. 193.16.6.254 是 Internet **直連**的網段 → Internet 不用加回程路由
4. ACL 只挑 PC5 那段（10.5.0.0）；PC6（10.6.0.0）留給階段 14 的 VPN，**不能被 NAT**

```
R6(config)#ip route 0.0.0.0 0.0.0.0 193.16.6.253        # 預設路由：不認識的全部交給 Internet
R6(config)#access-list 1 permit 10.5.0.0 0.0.0.255      # 名單：只有 PC5 那段要轉
R6(config)#ip nat inside source list 1 interface serial 0/0/0 overload
                                                        # PAT：轉成 S0/0/0 的 IP，用 port 分辨
R6(config)#interface fa0/1
R6(config-if)#ip nat inside                             # PC5 那邊是內網
R6(config-if)#interface serial 0/0/0
R6(config-if)#ip nat outside                            # 往 Internet 是外網
R6(config-if)#end
```

**▸ 測試 7**

```
R6-PC5：C:\>ping 200.200.200.200       # 要通；Web Browser 開 http://200.200.200.200 也要通
R6#show ip nat translations           # 10.5.0.10 → 193.16.6.254:port
```

NAT table 原本是空的，要先有封包經過才看得到轉址紀錄；沒看到紀錄，題目不予計分。

### 階段 12：讓 Internet 連進 R2-DMZ（Static NAT）

**題目**（題目五第 3 小題）：R2-DMZ（172.16.100.102）固定對應公有 IP **171.69.233.209**。Internet 用戶連公有 IP 要 OK、連私有 IP 要 Not OK。（「只開 ping／WWW」的限制在階段 13 用 ACL 做）

**思路**：

1. 伺服器要讓外面**主動連進來** → 固定 1 對 1 → Static NAT
2. 設在哪台？公司對外的出口是 R1 → **設在 R1**，不是 R2
3. R2-DMZ 的封包從 R1 的 **S0/0/0**（接 R2）進來 → 這個端口要標 inside；S0/0/1（接 R3）也一起標，走 R3 繞過來時也能轉
4. 回程：171.69.233.209 屬於 171.69.233.208/28，階段 10 已經在 Internet 加過這筆路由 → 不用再加
5. Internet 路由表沒有往私有網段的路由 → 直接連 172.16.100.102 自然 Not OK

```
R1(config)#ip nat inside source static 172.16.100.102 171.69.233.209
                                                        # 固定對應：私有 IP（內）↔ 公有 IP（外），不用 ACL、不用 pool
R1(config)#interface serial 0/0/0
R1(config-if)#ip nat inside                             # 從 R2 進來的封包
R1(config-if)#interface serial 0/0/1
R1(config-if)#ip nat inside                             # 從 R3 進來的封包（備用路徑）
R1(config-if)#end
```

**▸ 測試 8**

```
R1#show ip nat translations           # 設好立刻看到：--- 171.69.233.209  172.16.100.102（不用等封包）
Internet User：C:\>ping 171.69.233.209     # OK；Web Browser 開 http://171.69.233.209 也要 OK
Internet User：C:\>ping 172.16.100.102     # 要 Not OK（通的話不予計分）
```

FTP 連 171.69.233.209 這時候還會通，階段 13 的 ACL 做完才會擋掉。

### 階段 13：R2 伺服器區的存取控制（Extended ACL）

**題目**（題目一）：在 R2 的 Fa0/0 建 Extended ACL。

- **資安要求 1**：R2-Private（172.16.100.101）只允許 VLAN 12 用 **FTP** 訪問；VLAN 12 用其他服務、總公司其他 VLAN 用任何方式訪問，全部禁止
- **資安要求 2**：R2-DMZ（172.16.100.102）允許總公司所有內部用戶和 Internet 用戶（經 Static NAT），**只能用 http／ping**
- 總公司所有內部用戶 ＝ VLAN 12、VLAN 13、R3 內網

**思路**：

1. 題目指定放在 R2 Fa0/0（Extended ACL 原則上放靠近來源，但題目指定就照題目）
2. 方向：封包從 R2 往伺服器**送出去** → **out**
3. ACL 由上往下比對、比到就停 → 先寫**允許**（VLAN 12 的 FTP），再寫**禁止**
4. FTP 用兩個 port：**21**（控制）、**20**（資料）
5. 「總公司其他 VLAN」都是 10 開頭 → 用 **10.0.0.0/8** 一行涵蓋
6. Internet 用戶連 DMZ 時，封包到 R2 前已被 R1 轉回 172.16.100.102 → 目的地寫私有 IP；來源用 any 涵蓋所有人

```
R2(config)#access-list 100 permit tcp 10.1.12.16 0.0.0.15 172.16.100.101 0.0.0.0 eq 21
                                                        # VLAN 12 → Private：FTP 控制
R2(config)#access-list 100 permit tcp 10.1.12.16 0.0.0.15 172.16.100.101 0.0.0.0 eq 20
                                                        # VLAN 12 → Private：FTP 資料
R2(config)#access-list 100 deny ip 10.1.12.16 0.0.0.15 172.16.100.101 0.0.0.0
                                                        # VLAN 12 用其他服務 → 禁止（最少行數版可省略）
R2(config)#access-list 100 deny ip 10.0.0.0 0.255.255.255 172.16.100.101 0.0.0.0
                                                        # 總公司其他 VLAN（10.x.x.x）→ Private：全部禁止
R2(config)#access-list 100 permit tcp any 172.16.100.102 0.0.0.0 eq 80
                                                        # 所有人 → DMZ：http
R2(config)#access-list 100 permit icmp any 172.16.100.102 0.0.0.0
                                                        # 所有人 → DMZ：ping
R2(config)#access-list 100 deny ip any 172.16.100.102 0.0.0.0
                                                        # 所有人 → DMZ：其他服務禁止
                                                        # （最後還有看不見的 deny ip any any）
R2(config)#interface fa0/0
R2(config-if)#ip access-group 100 out                   # 套到 Fa0/0，往伺服器送出去時檢查
R2(config-if)#end
```

> [!note]
> **最少行數版**：第 3 行（deny VLAN 12 → Private）可以省略，因為第 4 行的 10.0.0.0/8 已經涵蓋 VLAN 12，而且 FTP 在前兩行已經放行。

**▸ 測試 9**

| 測試 | 結果 |
| --- | --- |
| VLAN12-PC ftp R2-Private | ✅ OK |
| VLAN12-PC ping／http R2-Private | ❌ Not OK |
| VLAN13-PC、R3-PC ping／http／ftp R2-Private | ❌ Not OK |
| Any-PC http R2-DMZ | ✅ OK |
| Any-PC ping R2-DMZ | ✅ OK |
| Any-PC ftp R2-DMZ | ❌ Not OK |

Any-PC ＝ VLAN 12、VLAN 13、R3 內網、Internet 用戶（Internet 用戶連的是公有 IP 171.69.233.209）。

```
PC：C:\>ftp 172.16.100.101            # PT 預設帳密 cisco／cisco，出現 ftp> 就是連上了
PC：Desktop → Web Browser             # 測 http
R2#clear access-list counters 100     # 先歸零
R2#show access-lists                  # 每一行的 matches 有沒有照預期增加
R2#show ip interface fa0/0            # Outgoing access list is 100
```

- 伺服器的 FTP、HTTP 服務要開著：點伺服器 → Services
- 最後的隱含 deny 會把 DMZ-Server3（.103）等其他伺服器也一起擋掉
- out 方向不會擋 R2 自己送出的封包

### 階段 14：IPsec VPN（R1 ↔ R6）

**題目**（題目六）：在 R1 與 R6 的外部端口之間建 IPsec Tunnel，讓 R6 f0/0 的內部用戶（R6-PC6）經 Internet 跟 R3 f0/0 的內部用戶（R3-PC1）互相通訊。

| 階段 | 參數 |
| --- | --- |
| IKE Phase 1 | PSK 認證、密碼 SeCrEt；加密 3DES；Hash SHA；DH Group 2 |
| IKE Phase 2 | ESP；加密 AES-128；Hash MD5 |

**設定前檢查**

```
R1#show version                       # image 要是 advipservicesk9（不能是 ipbase），才支援 IPsec
R1#ping 193.16.6.254                  # R1 ↔ R6 對外端口互通（Internet 路由沒問題）
R6#ping 193.16.1.254
R3-PC1：C:\>ping 193.16.1.254          # R3 的 O*E2 預設路由沒問題
R6-PC6：C:\>ping 193.16.6.254          # R6 的預設路由沒問題
```

**思路**：

1. tunnel 要建在**有公有 IP、直接接 Internet** 的邊界路由器（R1、R6）。R3 只有私有 IP，Internet 找不到它
2. R3-PC1 的封包先靠 OSPF 的 O*E2 走到 R1，再由 R1 加密送出 → **R1 的 crypto ACL 寫 R3 的網段 10.3.1.0**
3. 兩端 crypto ACL 要**鏡像**（來源、目的對調）
4. 兩端 Phase 1、Phase 2 參數要**完全一樣**
5. 不用加 `ip route`：R1、R6 的預設路由本來就從對外端口出去，crypto map 就套在那裡
6. 不能被 NAT：R1 的 NAT 名單只有 VLAN 12、13；R6 的 PAT 只有 10.5.0.0 → 10.3.1.0、10.6.0.0 都不會被轉

**設定順序**：Phase 1 policy → PSK → transform set → crypto ACL → crypto map → 套到對外端口

```
# R1
R1(config)#crypto isakmp policy 10                      # ① Phase 1：協商參數
R1(config-isakmp)#encryption 3des                       # 加密：3DES
R1(config-isakmp)#hash sha                              # Hash：SHA（預設值）
R1(config-isakmp)#authentication pre-share              # 認證：PSK
R1(config-isakmp)#group 2                               # DH group 2
R1(config-isakmp)#lifetime 86400                        # 預設值，可不打
R1(config-isakmp)#exit
R1(config)#crypto isakmp key SeCrEt address 193.16.6.254
                                                        # ② PSK 密碼＋對方（R6）對外 IP
R1(config)#crypto ipsec transform-set ts16 esp-aes 128 esp-md5-hmac
                                                        # ③ Phase 2：ESP、AES-128、MD5
R1(config)#access-list 110 permit ip 10.3.1.0 0.0.0.255 10.6.0.0 0.0.0.255
                                                        # ④ crypto ACL：R3 內網 → R6 內網 ＝ interesting traffic
R1(config)#crypto map map16 10 ipsec-isakmp             # ⑤ crypto map：把上面綁在一起
R1(config-crypto-map)#match address 110
R1(config-crypto-map)#set peer 193.16.6.254
R1(config-crypto-map)#set transform-set ts16
R1(config-crypto-map)#exit
R1(config)#interface serial 0/1/1                       # ⑥ 套到對外端口才生效
R1(config-if)#crypto map map16                          # 不用寫 in／out：出去加密、進來解密
R1(config-if)#end

# R6：對方 IP、crypto ACL 方向對調，其他一樣
R6(config)#crypto isakmp policy 10
R6(config-isakmp)#encryption 3des
R6(config-isakmp)#hash sha
R6(config-isakmp)#authentication pre-share
R6(config-isakmp)#group 2
R6(config-isakmp)#lifetime 86400
R6(config-isakmp)#exit
R6(config)#crypto isakmp key SeCrEt address 193.16.1.254
R6(config)#crypto ipsec transform-set ts61 esp-aes 128 esp-md5-hmac
R6(config)#access-list 110 permit ip 10.6.0.0 0.0.0.255 10.3.1.0 0.0.0.255
                                                        # 鏡像：R6 內網 → R3 內網
R6(config)#crypto map map61 10 ipsec-isakmp
R6(config-crypto-map)#set peer 193.16.1.254
R6(config-crypto-map)#set transform-set ts61
R6(config-crypto-map)#match address 110
R6(config-crypto-map)#exit
R6(config)#interface serial 0/0/0
R6(config-if)#crypto map map61
R6(config-if)#end
```

**▸ 測試 10**

```
R6-PC6：C:\>ping 10.3.1.10             # 要通（第一次可能掉 1、2 個：在建 tunnel）；http 也要通
R6#show crypto isakmp policy          # Phase 1 參數：3DES、SHA、Pre-Shared Key、group 2
R6#show crypto isakmp sa              # state QM_IDLE、status ACTIVE ＝ Phase 1 成功
R6#show crypto ipsec sa               # #pkts encaps、#pkts decaps 有增加 ＝ 封包真的有被打亂與還原
R1#show crypto isakmp sa
R1#show crypto ipsec sa
```

PT 的 `#pkts digest`、`#pkts verify` 會顯示 0，題目範例也是，不用管。

| 狀況 | 原因 |
| --- | --- |
| `show crypto isakmp sa` 是空的 | 還沒有 interesting traffic，或兩端對外 IP 不通 |
| state 是 MM_NO_STATE | 兩端 Phase 1 參數或 PSK 密碼不一樣 |
| encaps、decaps 都是 0 | 封包沒走 VPN：在路由器上 ping（來源不是內網）、或 crypto ACL 網段寫錯 |
| encaps 有、decaps 是 0 | 對面沒回：對面 crypto ACL 沒鏡像，或 crypto map 沒套到端口 |

### 收尾：存檔

```
R1#copy running-config startup-config      # 每台都要
```

Packet Tracer 左上角 File → Save 存 .pkt 檔。

3. [[Cisco Packet Tracer/LAB實作/所有的show|所有的show]]
