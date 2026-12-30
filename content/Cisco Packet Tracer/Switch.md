---
title: "Switch"
date: 2026-12-30
tags: [學習筆記, Cisco Packet Tracer]
---

## 1 網路設備與網域

| 設備 | 層級 | 碰撞網域 | 廣播網域 | 頻寬 |
| --- | --- | --- | --- | --- |
| Hub | L1 實體層 | 全部共用 1 個 | 全部共用 1 個 | 共享 |
| Bridge | L2 資料鏈結層 | 每個 port 各 1 個 | 全部共用 1 個 | 每 port 獨享 |
| Switch | L2 資料鏈結層 | 每個 port 各 1 個 | 全部共用 1 個 | 每 port 獨享 |
| Router | L3 網路層 | 每個 port 各 1 個 | **每個 port 各 1 個** | 每 port 獨享 |

> [!tip]
> 算網域的口訣：**Hub 什麼都不切；Switch／Bridge 切碰撞網域；Router 碰撞網域和廣播網域都切。**（考古題常拿一張圖要你數）

|  | Bridge | LAN Switch |
| --- | --- | --- |
| 轉送方式 | CPU＋韌體（軟體為主） | CPU＋ASIC（硬體轉送，快） |
| Spanning Tree | 每台 bridge 一個 | 每個 VLAN 一個（PVST+） |
| Port 數 | 通常最多 4 個 | 通常 24／48 個 |

## 2 乙太封包與 MAC 位址

- 乙太封包長度：**64～1518 bytes**
- **MTU**（最大傳輸單元）：port 一次能處理的最大封包，正常值 **1500 bytes**。MTU 太小會造成封包切碎／重組，CPU 飆高、轉送效能變差。

| EtherType | 代表 |
| --- | --- |
| `0x0800` | IPv4 |
| `0x0806` | ARP |
| `0x8100` | 802.1Q（VLAN 標籤） |
| `0x86DD` | IPv6 |

**MAC 位址**：48 位元，前 24 位元是 **OUI**（廠商代碼，例如 `00-00-0c`＝Cisco），後 24 位元由廠商自己編。

| 系統 | 寫法 |
| --- | --- |
| Cisco | `0000.0c43.2e08` |
| Linux | `00:00:0c:43:2e:08` |
| Windows | `00-00-0C-43-2E-08` |

廣播 MAC：`ffff.ffff.ffff`（給所有人）。

## 3 Switch 運作原理

每個乙太封包進入 switch 都分兩個階段：

1. **第一階段：生成 MAC table 的紀錄**——自動學習「來源 MAC」和「進入的 port」
2. **第二階段：比對 MAC table**——用「目的 MAC」查表：
    - 比對到 → forward 到那個 port
    - 比對不到 → flood 到其他所有 port
    - 例外：廣播封包不用比對，直接 flood

1. [[Cisco Packet Tracer/assets/switch-flow.html|🔗 開啟互動圖：switch-flow]]

| 目的 MAC | switch 的動作 |
| --- | --- |
| 已知單播（表裡有） | 只送到那個 port |
| 未知單播（表裡沒有） | 查了查不到 → flood |
| 廣播 `ffff.ffff.ffff` | 不查表 → 直接 flood |
- Flood 不會送回原本進來的 port。
- switch 剛開機時 MAC 表是空的；兩台電腦**一來一回各送一個封包**，雙方的 MAC 就會記進路徑上所有 switch 的表。
- switch 轉送時不改 MAC，對電腦是「透明」的。
- **Dedicated bandwidth**：switch 每個 port 獨享頻寬，不像 hub 大家共用。

**▸ ARP 與 switch 的關係（A 只知道 B 的 IP）**

1. A 廣播 ARP 問 B 的 MAC → switch 學到 A 的 port，並 flood
2. 其他電腦發現問的不是自己，丟掉
3. B 單播回覆 → switch 學到 B 的 port，只送到 A 那個 port
4. A 把 B 的 MAC 存進 ARP 快取
5. A 用 B 的 MAC 傳資料 → switch 精準轉送

|  | 記什麼 | 誰記 | 指令 |
| --- | --- | --- | --- |
| MAC 位址表 | MAC → port | switch（轉送用） | `show mac-address-table` |
| ARP 快取 | IP → MAC | 電腦、路由器、**有設 IP 的 switch** | PC：`arp -a`／Cisco：`show arp` |

L2 switch 轉送時只看 MAC、不用 ARP。只有幫 switch 設了管理 IP、它自己要通訊（例如在 switch 上 ping）時，才會用 ARP；沒設 IP 的話 `show arp` 是空的。

## 4 MAC 位址表

```
S1# show mac-address-table             ← 查看（新版寫法 show mac address-table）
S1# clear mac-address-table dynamic    ← 清除動態學到的
```

- **Dynamic**：自動學到，**300 秒**沒更新就刪除；**Static**：手動設定或 port security 鎖定，不會老化
- 2960 最多存 **8,192** 筆
- MAC 表放在 RAM，switch 重開機就清空
- 表裡會多出對方 switch 的 MAC：switch 之間會互傳 STP、CDP 等協定訊息，所以就算 PC 沒動作也會學到
- 從 S1 看，S2 那一側所有設備的 MAC 都記在**同一個 port**（連到 S2 的那個 port）
- 交換器自己也有 MAC：`show version` 的 Base MAC Address

## 5 Switch 基本設定

**▸ 2960 預設值**

| 項目 | 預設 |
| --- | --- |
| IP address | 0.0.0.0（沒有） |
| CDP | 開啟 |
| 10/100 port | 自動協商 speed／duplex |
| Spanning Tree | 開啟 |
| Console 密碼 | 無 |

**▸ 管理 IP 與 Default Gateway**

```
S1(config)# interface vlan 1
S1(config-if)# ip address 10.1.1.101 255.255.255.0
S1(config-if)# no shutdown                    ← 一定要打，VLAN 1 預設是關的
S1(config-if)# exit
S1(config)# ip default-gateway 10.1.1.254
S1# show ip interface vlan 1                  ← 確認
S1# show ip interface brief                   ← Vlan1 要 up / up
```

- 管理 IP 是設在 **VLAN 介面**，不是實體 port；L2 switch 只能在 1 個管理 VLAN 設 IP
- 用途：讓你能遠端（Telnet／SSH）管理 switch。它不影響 switch 轉送別人的封包
- **沒設 default gateway：封包過得去，但回不來**（跨網段的管理電腦連不到 switch）

**▸ Port 的 Speed／Duplex**

```
S1(config)# interface fa0/5
S1(config-if)# speed {auto | 10 | 100}        ← 先設 speed
S1(config-if)# duplex {auto | full | half}    ← 再設 duplex
S1# show interfaces fa0/5                     ← 看 Full-duplex, 100Mb/s 那一行
```

- 預設是自動偵測（auto）
- 實務上 router↔switch、switch↔switch 兩端建議**固定**速度和雙工，不然容易出現 `%CDP-4-DUPLEX_MISMATCH`（雙工不匹配）

## 6 Port Security（L2 資安）

限制某個 port 只能讓指定的 MAC 使用，別人接上來就處理掉。**只能設在 static access port。**

**▸ 手動指定 MAC**

```
S1(config)# interface fa0/21
S1(config-if)# shutdown
S1(config-if)# switchport mode access
S1(config-if)# switchport port-security
S1(config-if)# switchport port-security maximum 1               ← 預設 1
S1(config-if)# switchport port-security violation shutdown      ← 預設 shutdown
S1(config-if)# switchport port-security mac-address 00E0.B0A7.2673
S1(config-if)# no shutdown
```

**▸ 自動學習（sticky）**

```
S1(config-if)# switchport port-security mac-address sticky
```

把接上來的第一個 MAC 自動「黏」進 running-config（會出現 `switchport port-security mac-address sticky 0090.2B5C.D58C`）。記得存檔，不然重開機就沒了。設好後在 MAC 表裡 Type 會變成 **STATIC**。

**▸ 違規處理方式**

| 模式 | 丟棄封包 | 違規計數 +1 | 關閉 port |
| --- | --- | --- | --- |
| `protect` | ✓ | ✗ | ✗ |
| `restrict` | ✓ | ✓ | ✗ |
| `shutdown`（預設） | ✓ | ✓ | ✓（err-disabled） |

```
S1# show port-security                    ← 總覽
S1# show port-security interface fa0/11   ← 單一 port 詳細（Port status: Secure-shutdown）
S1# show interfaces fa0/11                ← down, line protocol is down (err-disabled)
```

> [!warning]
> **解除**：被 shutdown 的 port 要手動重開：`interface fa0/11` → `shutdown` → `no shutdown`

## 7 Packet Tracer 實作

Lab 過程移到 [[Cisco Packet Tracer/LAB實作/index|LAB實作]]（Lab 1：L2 Switch 基礎）。

---

完整版筆記：[CCNA Ch2 L2 Switch 筆記](https://claude.ai/artifact/GyLBhWTVdp3MSh6PJyLWmY)
