---
title: "OSPF"
date: 2026-12-30
tags: [學習筆記, Cisco Packet Tracer, Routing]
---

OSPF（Open Shortest Path First）：Link State 路由協定，AD 110，Metric = Cost。

## 總覽

```
OSPF
├─ ① 運作原理：Hello → LSA → LSDB → SPF → 路由表
├─ ② 鄰居：Hello、鄰居條件、Hello/Dead、FULL
├─ ③ Router ID：認身分
├─ ④ 地圖與計算：LSA、LSDB、SPF、Cost、ECMP
├─ ⑤ 網路類型與 DR/BDR
├─ ⑥ 多區域：Area 0、內部／ABR／ASBR、O／O IA／O*E2
├─ ⑦ 設定：主網段／子網段／全部比對＆不比對／端口啟動
├─ ⑧ 優化：passive-interface、Hello/Dead 改小
└─ ⑨ 檢查：show 指令與除錯順序
```

## ① 運作原理

每台路由器都有一張**整張地圖**，自己算最短路。

```
Hello 找鄰居 → 交換 LSA → 建 LSDB（地圖）→ 跑 SPF → 寫進路由表
```

| 名詞 | 全稱 | 意思 |
| --- | --- | --- |
| LSA | Link-State Advertisement（鏈路狀態通告） | 地圖的一小塊：每台路由器發出「我有哪些線、每條線多快（cost）」 |
| LSDB | Link-State Database（鏈路狀態資料庫） | 收集所有人的 LSA 組成的**整張地圖** |
| SPF | Shortest Path First（最短路徑優先） | 用 LSDB 算出到每個網段 cost 最低的路（Dijkstra 演算法） |

**LSA 是拼圖的一片 → LSDB 是拼好的地圖 → SPF 是看地圖規劃最短路。**

> [!tip]
> 同一個 Area 裡，每台的 **LSDB 一模一樣**；但每台站的位置不同，算出來的**路由表不一樣**。

## ② 鄰居

流程的第一步：從端口送 **Hello**，問「對面有沒有 OSPF 路由器？」

| 鄰居條件 | 要一樣 |
| --- | --- |
| Area ID | ✅ |
| 子網路（網段＋遮罩） | ✅ |
| Hello／Dead 時間 | ✅ |
| 認證、Stub、MTU | ✅ |
| Router ID | ❌ 要**不同** |
| Process ID | ❌ 只在本機有意義，不用一樣 |

### Hello／Dead 計時器

| 計時器 | 預設 | 意思 |
| --- | --- | --- |
| Hello | 10 秒 | 多久送一次「我還活著」 |
| Dead | 40 秒 | 多久沒收到 Hello 就判定鄰居掛了（慣例 = Hello × 4） |

```
R1(config)#interface s0/0/0
R1(config-if)#ip ospf hello-interval 1     # 端口下設定，同一條線兩端要一樣
R1(config-if)#ip ospf dead-interval 4
```

### 狀態

最後要到 **FULL** = 兩邊 LSDB 同步完成。

## ③ Router ID

OSPF 裡每台路由器的**身分證**，格式像 IP，整個 OSPF 網路不能重複。用來認鄰居、標示 LSA、選 DR。

選法（優先順序）：

1. `router-id` 指令
2. 最大的 Loopback IP
3. 最大的實體端口 IP（要 up）

```
R1(config)#router ospf 1
R1(config-router)#router-id 192.168.99.1    # 手動指定最保險
R1#clear ip ospf process                     # OSPF 已在跑才改的話，要重啟才生效
```

> [!tip]
> **Loopback** = 永遠 up 的虛擬介面，代表「這台路由器本身」。
> 拿來當 Router ID、網管 IP 最穩定。要宣告進 OSPF，別台才 ping 得到。

### Loopback 設定

```
R1(config)#interface loopback 0                             # 建立 Loopback 0（虛擬介面，編號自己取）
R1(config-if)#ip address 192.168.99.1 255.255.255.255       # /32：只有這一個 IP
R1(config-if)#exit                                          # 不用 no shutdown，建好就是 up

R1(config)#router ospf 1
R1(config-router)#network 192.168.99.1 0.0.0.0 area 0       # 宣告進 OSPF，別台才 ping 得到
```

用方法四的話，改在 Loopback 底下打：

```
R1(config)#interface loopback 0
R1(config-if)#ip ospf 1 area 0
```

檢查：

```
R1#show ip interface brief       # Loopback0 要是 192.168.99.1、up/up
R2#show ip route ospf            # 要看到 O 192.168.99.1/32（host route）
R2#ping 192.168.99.1             # Router ID 要 ping 得到
```

## ④ 地圖與計算

### Cost（OSPF 的 Metric）

```
Cost = 10⁸ ÷ Bandwidth（bps）      # 整條路：沿路出口端口的 cost 相加
```

| 端口 | 頻寬 | Cost |
| --- | --- | --- |
| Serial 預設 | 1544 K | 64 |
| Serial | 128 K | 781 |
| Serial | 64 K | 1562 |
| FastEthernet／GigabitEthernet | 100M／1000M | 1 |
- Serial 要用 `bandwidth` 指令（第 3 層，Kbps，兩端都設）才會算對
- `clock rate` 是第 1 層（bps，只設在 DCE），跟 cost 無關

```
# DCE 端（例：R2 S0/0/0）
R2(config)#interface s0/0/0
R2(config-if)#clock rate 128000      # 第 1 層：線路實際速度，單位 bps，只有 DCE 設
R2(config-if)#bandwidth 128          # 第 3 層：給 OSPF 算 cost，單位 Kbps

# DTE 端（例：R1 S0/0/0）
R1(config)#interface s0/0/0
R1(config-if)#bandwidth 128          # 兩端都要設 bandwidth，DTE 不用 clock rate

R1#show controllers s0/0/0           # 看這端是 DCE 還是 DTE
R1#show interfaces s0/0/0            # 看 BW 有沒有設對
```

| 指令 | 層 | 單位 | 設在哪 | 影響 |
| --- | --- | --- | --- | --- |
| clock rate | 第 1 層 | bps | 只有 DCE | 線路實際速度 |
| bandwidth | 第 3 層 | Kbps | 兩端都設 | OSPF cost |

### ECMP（Equal-cost load balancing）

Cost 一樣 → 兩條都放進路由表、都用，預設最多 **4 條**。

```
O IA  10.3.1.0 [110/1563] via 192.168.123.6    # 直走 R3：1562 + 1
               [110/1563] via 192.168.123.2    # 繞 R2：781 + 781 + 1
```

## ⑤ 網路類型與 DR／BDR

> [!tip] 多台路由器在同一個乙太網段時，選一個 DR 當班長統一交換 LSA，減少混亂；Serial 點對點只有兩台，不用選。

- **Point-to-Point（Serial）**：一條線只接兩台，直接互相交換 LSA → 不用選代表
- **Broadcast（乙太網路接交換器）**：同一網段可能有很多台，每台都互相交換會很亂（5 台要 10 組、10 台要 45 組）→ 選班長

| 角色 | 比喻 | 做什麼 |
| --- | --- | --- |
| DR（Designated Router） | 班長 | 大家只把 LSA 交給它，它再發給所有人 |
| BDR（Backup DR） | 副班長 | 待命，DR 掛了馬上接手 |
| DROTHER | 一般同學 | 只跟 DR、BDR 交換 |

選完不搶位：之後加入更強的路由器也不換人，要等 DR 掛掉才會輪替。

Lab 的三台路由器之間都是 Serial，所以鄰居顯示 `FULL/ -`（`-` = 沒有 DR）。

| 類型 | 線路 | DR／BDR | 鄰居狀態 |
| --- | --- | --- | --- |
| Point-to-Point | Serial | 不選 | FULL/ - |
| Broadcast | 乙太網路 | 要選 | FULL/DR、FULL/BDR… |

DR 選法：**Priority 高 → Router ID 大**；Priority 0 不參選；**選完不搶位**。

## ⑥ 多區域（Multi-Area）

- **Area 0 = 骨幹**，其他 Area 都要接到 Area 0
- 同一條線兩端的 Area 要一樣

| 角色 | 意思 | Lab |
| --- | --- | --- |
| 內部路由器 | 所有端口在同一個 Area | R1 |
| ABR（Area Border Router） | 跨兩個 Area | R2、R3 |
| ASBR（AS Boundary Router） | 把 OSPF 外部的路由帶進來 | R1 |

| 路由表代碼 | 意思 | 經過誰 |
| --- | --- | --- |
| O | 同 Area 學到的 | — |
| O IA | 別的 Area 學到的（Inter-Area） | ABR |
| O*E2 | 外部路由（External） | ASBR |

### ASBR：宣告預設路由

```
R1(config)#ip route 0.0.0.0 0.0.0.0 193.16.1.253       # 邊界先設靜態預設路由
R1(config)#router ospf 1
R1(config-router)#default-information originate        # 宣告進 OSPF，別台自動學到 O*E2
```

只設邊界一台就好，R2、R3 不用設會自動學（有開OSPF)；R1 自己要先有預設路由才會生效。

## ⑦ 設定

先 `router ospf X` 建立 process（X = Process ID，只在本機有意義），Router ID、passive 這些整台的設定打在這裡。

方法一～三都用 `network` 指令（在 `router ospf` 底下），差別只在**比對幾個 bit**；方法四直接在端口啟動。

network **不是宣告網段**，是「IP 符合的端口加入 OSPF」；宣告出去的網段看端口自己的 IP＋遮罩。

下面例子都用 R1 Fa0/0.2：**10.1.12.30/28**（VLAN 12）。

### 方法一：比主網段

用 **Class 預設遮罩**比對，不管實際切多小：Class A 比前 8 bit、B 16 bit、C 24 bit。

```
network 主網段 wildcard area X
```

```
R1(config)#router ospf 1                                   # 建立／進入 OSPF process 1
R1(config-router)#network 10.0.0.0 0.255.255.255 area 0    # 10 開頭 = Class A → 比前 8 bit，所有 10.x.x.x 的端口都加入
```

範圍太大：想排除某個端口（例：VLAN 14）或放不同 Area 時做不到。

### 方法二：比子網段

用**實際遮罩**比對（VLSM），**考試最常考**。

算法：

1. 區塊大小 = 256 − 遮罩最後一段：/28 → 256 − 240 = **16**
2. 網段位址 = 端口 IP 落在哪一塊的**開頭**：30 落在 16～31 → **10.1.12.16**
3. Wildcard = 255.255.255.255 − 遮罩：255 − 240 = **0.0.0.15**

```
network 子網段 wildcard area X
```

```
R1(config)#router ospf 1                                   # 建立／進入 OSPF process 1
R1(config-router)#network 10.1.12.16 0.0.0.15 area 0      # 比前 28 bit：10.1.12.16～31
```

常用 wildcard：/24 → 0.0.0.255、/27 → 0.0.0.31、/28 → 0.0.0.15、/29 → 0.0.0.7、/30 → 0.0.0.3

### 方法三：全部比對＆全部不比對

**全部比對**：直接寫端口 IP，wildcard 0.0.0.0 = 32 bit 全部要一樣。  
**業界最常用**，不用算、不受 VLSM 影響。

```
network 端口IP 0.0.0.0 area X
```

```
R1(config)#router ospf 1                                   # 建立／進入 OSPF process 1
R1(config-router)#network 10.1.12.30 0.0.0.0 area 0       # 只比對到 Fa0/0.2 這一個端口
```

**全部不比對**：wildcard 255.255.255.255 = 0 bit 都不比，所有端口都加入同一個 Area。不建議。

```
R1(config)#router ospf 1                                   # 建立／進入 OSPF process 1
R1(config-router)#network 0.0.0.0 255.255.255.255 area 0  # 一行，全部端口加入
```

### 方法四：IOS 直接在端口啟動 OSPF

不用 network 比對，直接進端口加入 OSPF。

```
ip ospf Process-ID area Area-ID       # 在端口底下打
```

```
R1(config)#router ospf 1                                   # 還是要先建立 process 1
R1(config-router)#router-id 192.168.99.1                   # 整台的設定打在這裡
R1(config-router)#exit
R1(config)#interface fa0/0.2                               # 進入端口
R1(config-subif)#ip ospf 1 area 0    # 這個端口加入 process 1、Area 0
```

不用算 wildcard；Process ID 要跟 `router ospf X` 一樣；Router ID、passive 還是要在 `router ospf` 底下打。

| 方法 | 比對什麼 |
| --- | --- |
| 一 | 主網段（Class 預設遮罩） |
| 二 | 子網段（實際遮罩） |
| 三 | 全部比對／全部不比對 |
| 四 | 不比對，直接在端口啟動 |

## ⑧ 優化

### passive-interface

接 PC／伺服器的端口（沒有鄰居）**不送 Hello**，但網段**照樣宣告**。

```
R1(config)#router ospf 1                            # passive 打在 router ospf 底下
R1(config-router)#passive-interface default         # 要關的端口多時：先全部關
R1(config-router)#no passive-interface s0/0/0       # 再打開有鄰居的
R1(config-router)#no passive-interface s0/0/1
R2(config)#router ospf 2
R2(config-router)#passive-interface fa0/0           # 只有一個要關：直接指定
```

沒加入 OSPF 的端口、Loopback 不用 passive。

### Hello／Dead 改小

改成 1／4 秒 → 斷線後 4 秒就改走別條路。兩端要一樣（見 ②）。

## ⑨ 檢查

照這個順序查問題：

```
show ip interface brief         # 端口 up 嗎？
show ip ospf interface brief    # 端口有加進 OSPF 嗎？Area 對嗎？
show ip ospf neighbor           # 鄰居 FULL 嗎？
show ip ospf database           # LSA 有收到嗎？
show ip route ospf              # 路由表學到了嗎？
```

其他：`show ip protocols`（Router ID、network、passive 端口）、`show ip ospf`（是不是 ABR）。
