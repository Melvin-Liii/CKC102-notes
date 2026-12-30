---
title: "VLAN"
date: 2026-12-30
tags: [學習筆記, Cisco Packet Tracer]
---

VLAN（Virtual LAN）：把一台交換器切成好幾個**廣播區域**。

## 總覽

```
VLAN
├─ ① VLAN 是什麼、為什麼要用
├─ ② 建立 VLAN：編號範圍、預設 VLAN 1、vlan.dat
├─ ③ 端口模式：Access vs Trunk
├─ ④ 802.1Q 標籤
├─ ⑤ Trunk 設定：Native VLAN、Allowed VLAN
├─ ⑥ DTP：自動協商
├─ ⑦ Inter-VLAN Routing：三種做法
├─ ⑧ 網管 VLAN（SVI）
├─ ⑨ Voice VLAN
├─ ⑩ 資安：VLAN hopping 與防範
└─ ⑪ 檢查指令
```

## ① VLAN 是什麼、為什麼要用

> [!tip]
> **不同 VLAN = 不同網段 = 不同廣播區域，彼此不通**；要互通一定要經過第 3 層設備（路由器／L3 交換器）。

| 好處 | 說明 |
| --- | --- |
| 縮小廣播範圍 | 廣播只在同一個 VLAN 裡傳，不會吵到整台交換器 |
| 資安隔離 | 例：RD、Sales、訪客分開，彼此碰不到 |
| 管理方便 | 依部門分組，不用照實體位置拉線 |

Lab：VLAN 12（RD）、13（Sales）、14（IT）、99（網管）。

## ② 建立 VLAN

```
S1(config)#vlan 12              # 建立 VLAN 12
S1(config-vlan)#name RD         # 取名字（可省略）
```

| 範圍 | 說明 |
| --- | --- |
| VLAN 1 | 預設 VLAN，出廠所有端口都在這裡，**不能刪** |
| 1～1005 | 一般範圍，存在 **vlan.dat**（不在 running-config 裡） |
| 1002～1005 | 保留給舊技術，不能刪 |
| 1006～4094 | 延伸範圍 |

## ③ 端口模式：Access vs Trunk

|  | Access | Trunk |
| --- | --- | --- |
| 接什麼 | PC、伺服器、印表機 | 交換器、路由器（Router-on-a-stick） |
| 走幾個 VLAN | **1 個** | **很多個** |
| 加不加標籤 | 不加 | 加 802.1Q 標籤 |
| Lab | Fa0/11～21 | S1↔S2 的 Fa0/23-24、S1 Fa0/5 |

```
S1(config)#interface range fa0/11-14
S1(config-if-range)#switchport mode access          # 設成 access（明確設，不讓它自動變 trunk）
S1(config-if-range)#switchport access vlan 12       # 分給 VLAN 12
```

## ④ 802.1Q 標籤

Trunk 上一條線同時跑很多 VLAN，靠**標籤（tag）**分辨每個 frame 屬於哪個 VLAN。

- 在 Ethernet frame 裡插入 **4 byte** 的 tag
- VLAN ID 佔 **12 bit** → 2¹² = 4096，扣掉 0 和 4095 → 最多 **4094** 個可用 VLAN
- Access 端口送給 PC 前會把 tag 拿掉（PC 不認得 tag）

## ⑤ Trunk 設定

```
S1(config)#interface range fa0/23-24
S1(config-if-range)#switchport mode trunk                        # 設成 trunk
S1(config-if-range)#switchport trunk native vlan 99              # native VLAN 改 99（兩端要一樣）
S1(config-if-range)#switchport trunk allowed vlan 12,13,14,99    # 只讓這些 VLAN 通過
```

### Native VLAN

- Trunk 上**不加標籤**的那個 VLAN，預設 VLAN 1
- 兩端要一樣，不一樣會出現 **native VLAN mismatch**
- 路由器子介面要加 `native`：`encapsulation dot1q 99 native`
- 最佳做法：改成**一個沒人用的 VLAN**（Lab 為了簡化用網管 VLAN 99）

### Allowed VLAN

```
S1(config-if)#switchport trunk allowed vlan add 15      # 在原本清單「加上」15
S1(config-if)#switchport trunk allowed vlan remove 15   # 只拿掉 15
```

> [!warning]
> 漏打 `add`：`switchport trunk allowed vlan 15` 會把整個清單換成只剩 15，其他 VLAN 全斷。

L3 交換器（如 3560）要先打 `switchport trunk encapsulation dot1q` 才能設 trunk；2960 不用。

## ⑥ DTP（Dynamic Trunking Protocol）

端口自動協商要不要變 trunk。2960 端口預設是 **dynamic auto**。

| 模式 | 意思 |
| --- | --- |
| access | 固定 access |
| trunk | 固定 trunk |
| dynamic desirable | 主動要求對方變 trunk |
| dynamic auto | 對方要求才變 trunk（兩邊都 auto → 不會變 trunk） |

```
S1(config-if)#switchport nonegotiate     # 關掉 DTP（trunk 端口用，資安）
```

## ⑦ Inter-VLAN Routing

| 做法 | 說明 | 優缺點 |
| --- | --- | --- |
| ① 每個 VLAN 一條線 | 每個 VLAN 各接一條實體線到路由器 | 簡單，但端口不夠用 |
| ② Router-on-a-stick | 一條 trunk 接路由器，用**子介面**分 VLAN | 省端口，Lab 用這個；那條線可能塞車 |
| ③ L3 交換器 SVI | 交換器自己用 `interface vlan X` 當 gateway | 最快、業界最常用 |

### Router-on-a-stick 設定

```
R1(config)#interface fa0/0
R1(config-if)#no ip address                               # 實體口不放 IP
R1(config-if)#no shutdown                                 # 一定要開，不然子介面全部不能用
R1(config-if)#interface fa0/0.2                           # 子介面（編號自己取）
R1(config-subif)#encapsulation dot1q 12                   # 處理 tag = 12 的封包（要在設 IP 前打）
R1(config-subif)#ip address 10.1.12.30 255.255.255.240    # 這個 IP 就是 VLAN 12 的 gateway
R1(config-subif)#interface fa0/0.99
R1(config-subif)#encapsulation dot1q 99 native            # 處理沒有 tag 的封包
R1(config-subif)#ip address 10.1.99.254 255.255.255.0

S1(config)#interface fa0/5                                # 接 R1 的端口
S1(config-if)#switchport mode trunk
```

測試：不同 VLAN 的 PC 互 ping，**TTL = 127**（128 − 1，經過一台路由器）。

## ⑧ 網管 VLAN（SVI）

交換器是 L2，實體端口不能設 IP；要給交換器一個網管 IP，設在**虛擬介面 SVI**。

```
S1(config)#interface vlan 99                         # SVI：虛擬介面
S1(config-if)#ip address 10.1.99.101 255.255.255.0  # 網管 IP（S2 是 .102）
S1(config-if)#no shutdown
S1(config-if)#exit
S1(config)#ip default-gateway 10.1.99.254            # 全域：整台只有一個出口
```

- 只有**交換器自己需要 IP 的 VLAN** 才建 SVI；VLAN 12、13 的 gateway 在 R1，不用建
- 不要用 VLAN 1 當網管 VLAN（所有端口預設都在 VLAN 1，不安全）
- SVI 要 up，VLAN 99 必須存在、且有端口（access 或 trunk）在用

## ⑨ Voice VLAN

IP 電話和 PC 接同一個端口（PC 接在電話後面）：PC 走 data VLAN、電話走 voice VLAN。

```
S1(config)#interface fa0/10
S1(config-if)#switchport mode access
S1(config-if)#switchport access vlan 12      # PC 的資料走 VLAN 12
S1(config-if)#switchport voice vlan 150      # 電話的語音走 VLAN 150
```

## ⑩ 資安

| 風險／做法 | 說明 |
| --- | --- |
| VLAN hopping | 攻擊者利用 DTP 騙出 trunk，或利用 native VLAN 雙重標籤，偷渡到別的 VLAN |
| 接 PC 的口 | 明確設 `switchport mode access` |
| Trunk 口 | `switchport nonegotiate` 關掉 DTP |
| Native VLAN | 不用 VLAN 1，改成沒人用的 VLAN |
| 沒用的端口 | 放進沒用的 VLAN，再 `shutdown` |

## ⑪ 檢查指令

```
show vlan brief                     # 有哪些 VLAN、每個端口在哪個 VLAN
show interfaces trunk               # trunk 端口、native、allowed VLAN
show interfaces fa0/1 switchport    # 單一端口的模式和 VLAN
show ip interface brief             # SVI（Vlan99）有沒有 up/up
```

測試順序：同 VLAN 跨交換器互 ping（測 trunk）→ 網管 IP 互 ping → 不同 VLAN 互 ping（測 Inter-VLAN routing）。
