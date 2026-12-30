---
title: "所有的show"
date: 2026-12-30
tags: [學習筆記, Cisco Packet Tracer, LAB實作]
---

選指令的規則：**一個指令看得到的，就不再列另一個只看得到同樣東西的指令**；除非它能看到別的指令看不到的東西才列。精簡版（brief）寫在同一格，不另外算一個。

> [!tip]
> 在設定模式要加 do：`do show ip interface brief`。輸出太長時在指令後面接過濾：include 關鍵字（只看含這字的行）、section 關鍵字（只看那一段）、begin 關鍵字（從那行開始），例如 `show run \| include ip route`。Packet Tracer 部分指令不支援過濾。

## 1 整台設備

| 指令 | 看什麼 |
| --- | --- |
| `show running-config` | 目前生效的**所有設定**（全域＋每個端口＋routing＋ACL＋NAT）；沒縮排的是全域、有縮排的是端口／router 底下 |
| `show startup-config` | 已存檔、下次開機會載入的設定；跟 running 不一樣 = 有改沒存 |
| `show version` | IOS 版本、開機多久、記憶體、端口數量、Config register（0x2102） |
| `show flash` | Flash 裡的 IOS 檔名和剩餘空間 |
| `show clock` | 設備時間 |
| `show history` | 最近打過的指令 |

## 2 端口

| 指令 | 看什麼 |
| --- | --- |
| `show ip interface brief` | **所有端口一覽**：IP、Status（第 1 層）、Protocol（第 2 層）；交換器的 SVI（Vlan99）也在這 |
| `show interfaces [端口]` | 單一端口詳細：**BW**、duplex、speed、MTU、MAC、錯誤計數、封裝 |
| `show controllers serial 0/0/0` | 這端是 **DCE 還是 DTE**、clock rate（PT 不能接 include 過濾） |
| `show ip interface [端口]` | 這個端口**套了哪個 ACL**（Inbound／Outgoing access list）等第 3 層細節 |

| Status／Protocol | 意思 |
| --- | --- |
| up／up | 正常 |
| administratively down／down | 沒 `no shutdown` |
| down／down | 沒接線、對面關著 |
| up／down | 線通但兩端對不上（DCE 沒 clock rate、封裝不同） |

## 3 鄰居設備

| 指令 | 看什麼 |
| --- | --- |
| `show cdp neighbors detail` | 直連的 Cisco 鄰居：名稱、型號、我方端口、對方端口、**對方 IP**、IOS 版本（查線有沒有接錯） |
| `show arp` | IP → MAC 對照 |

## 4 交換器（L2）

| 指令 | 看什麼 |
| --- | --- |
| `show vlan brief` | 有哪些 VLAN、名字、**哪些 access 端口**在哪個 VLAN（trunk 端口不會出現） |
| `show interfaces trunk` | 哪些端口是 trunk、**native VLAN**、**allowed VLAN**、實際在轉送哪些 VLAN |
| `show interfaces fa0/1 switchport` | 單一端口的模式（含 DTP：dynamic auto／desirable）、access VLAN、voice VLAN |
| `show mac address-table` | MAC → 端口對照、Dynamic／Static |
| `show port-security` | 所有啟用 port security 的端口：最大數、目前數、違規次數、處理方式 |
| `show port-security interface fa0/11` | 單一端口：Secure-up／Secure-shutdown、最後一個 MAC、sticky |

## 5 路由

| 指令 | 看什麼 |
| --- | --- |
| `show ip route` | **整張路由表**：C／L／S／S*／O／O IA／O*E2、[AD/metric]、via 下一站、Gateway of last resort（只看某種：後面加 ospf 或 static） |
| `show ip protocols` | 跑哪些路由協定、Router ID、network 打了哪些、**passive 端口**、AD |

## 6 OSPF

| 指令 | 看什麼 |
| --- | --- |
| `show ip ospf neighbor` | 鄰居的 Router ID、State（FULL）、DR／BDR、Dead Time、從哪個端口連 |
| `show ip ospf interface` | 每個 OSPF 端口：**Area**、**cost**、Hello／Dead 時間、網路類型、DR／BDR、鄰居數（精簡：後面加 brief） |
| `show ip ospf` | 是不是 **ABR／ASBR**、幾個 Area、SPF 次數 |
| `show ip ospf database` | LSDB：Router LSA、Summary LSA（ABR 帶進來的）、External LSA（ASBR 帶進來的） |

## 7 ACL

| 指令 | 看什麼 |
| --- | --- |
| `show access-lists` | 所有 ACL（編號、命名）、每條規則的序號、**matches** 次數 |

套在哪個端口：看第 2 節的 `show ip interface [端口]`。

## 8 NAT

| 指令 | 看什麼 |
| --- | --- |
| `show ip nat translations` | NAT 表：Inside local ⇄ Inside global（PAT 會帶 port） |
| `show ip nat statistics` | inside／outside 端口、轉了幾筆、pool 用了多少 |

## 9 VPN（IPsec）

| 指令 | 看什麼 |
| --- | --- |
| `show crypto isakmp policy` | **Phase 1 設定**：認證方式（pre-share）、hash、加密、DH group、lifetime；兩端要一樣 |
| `show crypto map` | **Phase 2 設定**：peer（對方 IP）、crypto ACL、transform set 內容（esp-aes、esp-sha-hmac）、套在哪個端口 |
| `show crypto isakmp sa` | **Phase 1 結果**：IKE SA 有沒有建起來；state **QM_IDLE ＝ 成功**、MM_NO_STATE ＝ 失敗（policy 或 key 不一致） |
| `show crypto ipsec sa` | **Phase 2 結果**：IPsec SA、SPI、**#pkts encrypt／decrypt**（有在增加 ＝ VPN 有在用） |

crypto ACL 內容：看第 7 節的 `show access-lists`。

## 10 遠端連線（Telnet／SSH）

| 指令 | 看什麼 |
| --- | --- |
| `show users` | 誰連進我這台 |
| `show sessions` | 我連出去的連線 |

## 除錯時的查看順序

```
show ip interface brief       # ① 端口 up 嗎？IP 對嗎？
show vlan brief               # ② 端口在對的 VLAN 嗎？（交換器）
show interfaces trunk         # ③ trunk 通嗎？native、allowed 對嗎？（交換器）
show ip ospf neighbor         # ④ 鄰居 FULL 嗎？
show ip route                 # ⑤ 路由表有目的地嗎？
show ip nat translations      # ⑥ 有轉址嗎？（上網問題）
show crypto isakmp sa         # ⑦ VPN Phase 1 建起來了嗎？（QM_IDLE）
show crypto ipsec sa          # ⑧ VPN 有在加密、解密嗎？
```
