---
title: "Routing"
date: 2026-12-30
tags: [學習筆記, Cisco Packet Tracer, Routing]
---

路由（Routing）：路由器查「路由表」決定封包往哪送。路由器只查路由表，不管路線是怎麼來的。

## 總覽

```
路由（Routing）
│
├─ 路由表的來源
│   ├─ C  直連（AD 0）
│   ├─ S  靜態路由（AD 1）
│   │    ├─ 寫法：next hop／exit interface
│   │    ├─ 浮動靜態路由：AD 調大當備援
│   │    └─ 預設路由：0.0.0.0/0（S*）
│   └─ 動態路由 = Routing Protocol
│        ├─ IGP：組織內部
│        │    ├─ Distance Vector → RIP ─── AD 120｜Hop 數
│        │    ├─ Link State ───── → OSPF ── AD 110｜Cost  ← 重點
│        │    └─ 進階距離向量 ─── → EIGRP ─ AD 90 ｜頻寬＋延遲
│        └─ EGP：組織／ISP 之間
│             └─ Path Vector ──── → BGP ─── AD 20（外部）
│
└─ 選路規則
    ├─ ① 最長前綴
    ├─ ② AD
    └─ ③ Metric → 一樣小就 ECMP
```

## 一、路由表的來源

每筆路由最前面的代碼 = 這筆的來源。

| 代碼 | 來源 | 怎麼進到路由表 | AD |
| --- | --- | --- | --- |
| C／L | 直連 | 端口設 IP、up 起來，自動加入 | 0 |
| S | 靜態路由 | 手動打 `ip route` | 1 |
| S* | 預設路由 | 手動打 `ip route 0.0.0.0 0.0.0.0 …` | 1 |
| O／O IA／O*E2 | OSPF | 路由器之間交換、自己算 | 110 |

## 二、靜態路由

```
ip route 目的網段 遮罩 下一站IP或出口端口 [AD]
```

- 目的地要寫**網段位址**（該網段的第一筆，主機位元全 0），不是電腦 IP
- 下一站要寫**對面那台**的 IP，不是自己的

### 怎麼判斷 next hop 還是 exit interface

看遮罩後面那個參數：

| 參數 | 類型 | 路由表顯示 |
| --- | --- | --- |
| IP 位址 | Next hop | `via 192.168.123.6` |
| 端口名稱 | Exit interface | `is directly connected, Serial0` |

乙太網路用 next hop；Serial 點對點兩種都行。最後單獨的數字是 AD。

### 浮動靜態路由（Floating Static Route）

同一個目的地設兩條，備援那條 AD 調大。主線正常時備援躲著（路由表看不到），主線斷了才浮上來。

```
R1(config)#ip route 10.3.2.0 255.255.255.0 192.168.123.6          # 主要（AD 1）
R1(config)#ip route 10.3.2.0 255.255.255.0 192.168.123.2 2        # 備援（AD 2）
```

- 主要和備援的**目的地＋遮罩要一模一樣**
- 去程、回程都要設；中間經過的路由器也要設
- AD 2 只加在「分岔點」（有兩條路的那台）

### 預設路由（Default Route）

路由表找不到目的地時的最後備胎，不認識的全部往這送。

```
R1(config)#ip route 0.0.0.0 0.0.0.0 193.16.1.253                  # 不認識的全部交給 ISP
```

- 0.0.0.0/0 遮罩最短，其他路由都對不上才用它
- 路由表顯示 `S* 0.0.0.0/0`，又叫 Gateway of last resort
- **只設在邊界路由器**，內部路由器透過 OSPF 學（`default-information originate`，見 OSPF 頁）

## 三、動態路由（Routing Protocol）

| 協定 | IGP／EGP | 類型 | 怎麼學路由（比喻） | AD | Metric |
| --- | --- | --- | --- | --- | --- |
| RIP | IGP | Distance Vector | 只聽鄰居說距離和方向（問路人） | 120 | Hop 數 |
| **OSPF** | IGP | **Link State** | 每台有整張地圖，以自己為出法點算SPF（自己有 Google 地圖） | 110 | Cost |
| EIGRP | IGP | 進階距離向量 | 聽鄰居說，但加了速度和備用路（問到很詳細的路人） | 90 | 頻寬＋延遲 |
| BGP | **EGP** | Path Vector | 知道要經過哪些組織 AS（國際包裹轉運清單） | 20（外部） | — |

IGP（Interior Gateway Protocol）= 一個組織內  
EGP（Exterior Gateway Protocol）= 組織／ISP 之間

1. [[Cisco Packet Tracer/Routing/OSPF|OSPF]]

## 四、選路規則

同一個目的地有好幾條路時，照順序比：

1. **最長前綴**：遮罩越長越優先
    
    ```
    S    10.1.0.0/16      via 192.168.1.2    # 10.1 開頭
    S    10.1.12.16/28    via 192.168.1.3    # 10.1.12.16～31
    S*   0.0.0.0/0        via 192.168.1.4    # 全部
    ```
    
    送 10.1.12.17 → 三條都符合，選最長的 **/28**。送 8.8.8.8 → 只有 /0 符合，走預設路由。
    
2. **AD（Administrative Distance）**：不同來源比，越小越可信
3. **Metric**：同一協定比，越小越好

AD 背法：**C 0 → S 1 → BGP 20 → EIGRP 90 → OSPF 110 → RIP 120**

> [!tip] Metric 是同一個協定裡比好壞；AD 是不同來源之間比誰可信。
> Metric 一樣小 → **Equal-cost load balancing（ECMP）**：兩條都用，OSPF 預設最多 4 條。
