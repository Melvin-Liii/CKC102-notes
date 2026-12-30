---
title: "IOS"
date: 2026-12-30
tags: [學習筆記, Cisco Packet Tracer]
---

## 1 操作模式

1. [[Cisco Packet Tracer/assets/ios-modes.html|🔗 開啟互動圖：ios-modes]]

> [!tip]
> `>` 只能看 → `#` 什麼都能看 → `(config)#` 開始改整台的設定 → `(config-xx)#` 改某個介面、線路、路由的細節。往下走用進入指令，往上一層用 `exit`，直接回 # 用 `end` 或 `Ctrl+Z`。

**▸ 切換指令**

| 指令 | 作用 |
| --- | --- |
| `enable` | > → # |
| `disable` | # → > |
| `configure terminal`（`conf t`） | # → (config)#，只能從 # 進去 |
| `exit` | 退一層；在 > 或 # 打就是登出 |
| `end` / `Ctrl+Z` | 從任何設定模式直接回 # |
| `logout` | 直接登出，只能在 >、# 用 |

在 >、# 時，`exit` 和 `logout` 都是登出；到了設定模式才看得出差別：`exit` 退一層，`logout` 不能用。

**▸ 權限等級（Privilege level）**

範圍 0～15，數字越大權限越高。User EXEC = level 1，Privileged EXEC = level 15。

**▸ 各模式能做什麼**

| 模式 | 提示字元 | 能做什麼 |
| --- | --- | --- |
| User EXEC | `Router>` | 除錯：`ping`、`traceroute`、`telnet`/`ssh`；一般的 `show` |
| Privileged EXEC | `Router#` | > 能用的都能用，再加上系統指令：`clock`、`copy`、`debug`、`erase`、`reload`；能讀組態檔：`show running-config`、`show startup-config` |
| Global config | `Router(config)#` | 改整台的設定（hostname、密碼……），不能 show |

| 子模式 | 進入指令（例） | 提示字元 | 設定什麼 |
| --- | --- | --- | --- |
| Interface 介面 | `interface fa0/1` | `(config-if)#` | 網路埠的 IP、開啟或關閉 |
| Subinterface 子介面 | `interface fa0/0.10` | `(config-subif)#` | 從實體埠切出的虛擬介面（像 VLAN） |
| Line 線路 | `line console 0`、`line vty 0 4` | `(config-line)#` | console、遠端登入的密碼與行為 |
| Router 路由協定 | `router ospf 1` | `(config-router)#` | 路由協定的設定 |

> [!warning]
> **規則**：EXEC（`>` 和 `#`）只能 show，不能 config；config 只能 config，不能 show。**例外：在設定模式裡指令前面加 `do`**，例如 `do show running-config`。

**▸ 開機畫面**

- 空白組態檔（新機）開機會進入 **Setup Mode**：`Would you like to enter the initial configuration dialog? [yes/no]:` → 回答 `no`
- 已設定過的設備：`Press RETURN to get started.` → 按 Enter 進 `Router>`

## 2 求助、快捷鍵與錯誤訊息

| 操作 | 作用 |
| --- | --- |
| `?` | 列出目前模式能用的指令 |
| `cl?`（不空格） | 列出 cl 開頭的指令：`clear clock` |
| `clock ?`（有空格） | 列出下一個要填的參數 |
| Tab | 自動補完指令；可縮寫成 `conf t`、`sh run` |
| ↑ / `Ctrl+P`、↓ / `Ctrl+N` | 上一個、下一個指令 |
| `show history` | 最近打過的指令（預設 10 筆）；`terminal history size 數字` 可調整 |
| `--More--` | Enter 多看一行，空白鍵翻一頁 |

| 錯誤訊息 | 原因 | 處理 |
| --- | --- | --- |
| `Translating "xxx"...domain server` / `% Unknown command` | 打錯字被當成主機名稱，去查 DNS 卡住 | `Ctrl+Shift+6` 中斷；先設 `no ip domain-lookup` |
| `% Incomplete command.` | 指令沒打完 | 打 `?` 看缺什麼 |
| `% Invalid input detected at '^' marker` | `^` 指的地方打錯，或在錯的模式 | 檢查拼字和模式 |
| `% Ambiguous command` | 縮寫太短，有多個指令符合 | 多打幾個字 |

## 3 基本設定與密碼

```
Router(config)# hostname R1
```

**▸ Console 密碼**

```
R1(config)# line console 0
R1(config-line)# password ciscoconsole123   ← 設定 console 登入密碼
R1(config-line)# login                      ← 啟用密碼檢查（沒打這行，密碼不會生效）
R1(config-line)# logging synchronous        ← 系統訊息不會打斷你正在打的指令
R1(config-line)# exec-timeout 5 0           ← 閒置 5 分 0 秒自動登出（0 0 = 永不登出）
R1(config-line)# exit
```

**▸ VTY 密碼（Telnet/SSH 遠端登入）**

```
R1(config)# line vty 0 4        ← 0～4 共 5 條遠端連線
R1(config-line)# password cisco
R1(config-line)# login
```

**▸ Enable 密碼（進 # 用）**

```
R1(config)# enable password ciscoenable123   ← 明碼
R1(config)# enable secret ciscoccna123       ← MD5 雜湊，設完進 # 要打這組
R1(config)# service password-encryption      ← 其他明碼密碼改成 type 7 遮起來
```

| Type | 方式 | 安全性 |
| --- | --- | --- |
| 0 | 明碼 | 最差 |
| 7 | `service password-encryption`（Cisco type 7） | 只能遮住，網路上的工具一秒就能解回來 |
| 5 | MD5 雜湊（`enable secret` 預設） | 單向，無法反推 |
| 8 / 9 | PBKDF2 / scrypt | 新設備建議用 |

組態檔裡的 `enable secret 5 $1$mERr$Bok4...`：`5`＝MD5，`$1$`＝MD5 格式標記，`mERr`＝鹽（salt），後面是雜湊結果。

**▸ 重點**

1. line 密碼要 `password` ＋ `login` 兩行，**順序不拘**，只要兩行都在組態檔裡就好。只有 `login` 沒有 `password`，會出現 `Password required, but none set`，登不進去。
2. `enable password` 只要一行就生效，不需要 `login`。
3. `enable password` 和 `enable secret` 同時存在時，**secret 優先**，建議兩組不要一樣。可以用 `no enable password` 刪掉舊的。
4. Type 7 只防偷看，實務上 enable 一定用 `secret`。

```
按 Enter ──[console 密碼]──▶ R1> ──[enable secret]──▶ R1# ──(不再問密碼)──▶ R1(config)#
遠端 Telnet ──[vty 密碼]──▶ R1>
```

> [!note]
> **考古題**：用 Telnet 連進一台設定完善的交換器並修改設定，需要哪兩組密碼？→ **vty password ＋ enable secret password**

- **驗證設定**：`do show running-config | section line con`，或登出後重新登入一次。
- **安全提醒**：console 以外的入口（vty）也要設密碼；摸得到設備的人可以用密碼復原（第 9 節）繞過所有密碼。

## 4 組態檔

|  | running-config 執行組態檔 | startup-config 開機組態檔 |
| --- | --- | --- |
| 位置 | RAM | NVRAM |
| 內容 | 現在正在用的設定 | 開機時載入的設定 |
| 斷電 | **消失** | 保留 |
| 查看 | `show running-config` | `show startup-config` |
1. 兩個 show 都要在 # 打，在 (config)# 要加 `do`。
2. 打的設定會立刻寫進 running-config 並生效，**但不存檔，重開機就沒了**。
3. 沒存過檔之前，`show startup-config` 會顯示沒有內容。

```
R1# copy running-config startup-config     ← 存檔（RAM → NVRAM），簡寫 copy run start
R1# write memory                           ← 舊版指令，效果一樣
R1# erase startup-config                   ← 清除設定（switch 還要 del flash:vlan.dat）
R1# reload                                 ← 重開機，問要不要存檔時回答 no
```

| 指令 | 方向 | 備註 |
| --- | --- | --- |
| `copy run start` | RAM → NVRAM | 存檔 |
| `copy start run` | NVRAM → RAM | 合併（merge），不是取代 |
| `copy run tftp` | RAM → TFTP 伺服器 | 備份組態檔 |
| `copy tftp run` | TFTP → RAM | 合併 |

## 5 開機流程與硬體

```
POST 檢查硬體 → Bootstrap 啟動 → 從 Flash 載入 IOS（解壓縮到 RAM 執行）
→ 從 NVRAM 讀 startup-config → 複製到 RAM 成為 running-config
（NVRAM 沒有組態檔 → 進入 Setup Mode）
```

| 記憶體 | 放什麼 | 斷電 |
| --- | --- | --- |
| ROM | POST、Bootstrap、ROMmon、Mini IOS | 保留 |
| Flash | IOS 作業系統（像 Windows 的檔案總管，`show flash` 查看） | 保留 |
| NVRAM | startup-config、Configuration Register | 保留 |
| RAM | running-config、執行中的 IOS | **消失** |

| ROM 四件 | 用途 |
| --- | --- |
| POST | 開機硬體自我檢測 |
| Bootstrap | 找到 IOS 並載入 |
| ROMmon | 底層維修模式（`rommon 1 >`），密碼復原用 |
| Mini IOS | 主 IOS 壞掉時的備用救援系統 |

**▸ show version 看什麼**

- IOS 版本、ROM Bootstrap 版本、記憶體大小、介面數量
- `System image file is "c2800nm-advipservicesk9-mz.124-15.T1.bin"`：檔名有 **k9**＝這個 IOS 有加密功能（VPN、SSH 等）
- 最後一行 `Configuration register is 0x2102`

**▸ Configuration Register**

| 值 | 意思 |
| --- | --- |
| `0x2102` | 正常開機（預設） |
| `0x2142` | 開機時**跳過 NVRAM**，不讀 startup-config（密碼復原用） |
| `0x0` | 進 ROMmon |
| `0x1` | 從 ROM 開機（Mini IOS） |

```
R1(config)# config-register 0x2102     ← 設定後要 reload 才生效
```

**IOS 搜尋順序**：檢查 config register → NVRAM 裡的 `boot system` 指令 → Flash 第一個檔案 → 網路伺服器（TFTP）→ ROMmon。Flash 有多個版本時，用 `boot system flash:檔名.bin` 指定。

## 6 介面

| 設備 | 編號格式 | 例子 |
| --- | --- | --- |
| 固定式路由器（2500） | type port | `int s0` |
| 第一代模組式（2600） | type slot/port | `int fa0/0` |
| ISR（2800、2900） | type slot/hwic/port | `int s0/0/1` |

路由器的 port 從 0 開始，交換器的 port 從 1 開始（例如 2960 的 `fa0/1`～`fa0/24`）。

```
R1(config)# interface fa0/0
R1(config-if)# ip address 10.1.1.1 255.255.255.0   ← IP 和子網路遮罩（/24）
R1(config-if)# no shutdown                         ← 開啟（路由器介面預設是關的）
R1(config-if)# shutdown                            ← 關閉
```

| 狀態 | 意思 |
| --- | --- |
| up / up | 正常 |
| up / down | 連線問題（例如 serial 的 DCE 端沒設 clock rate） |
| down / down | 硬體問題、沒接線、對方沒開 |
| administratively down / down | 被 `shutdown` 關掉了 |

查看介面：`show ip interface brief`（最常用）、`show interfaces fa0/0`（詳細）、`show running-config`。

**▸ Serial 線路（實驗室背對背連接）**

- **DCE 端**提供時脈：`clock rate 128000`，模擬 128K 專線
- **兩端**都設 `bandwidth 128`（單位 kbps，影響 OSPF cost）
- `show controllers serial 0/0/0` 可以看出這端是 DCE 還是 DTE

## 7 CDP 與遠端管理

**▸ CDP（Cisco Discovery Protocol）**

Cisco 專屬的 L2 協定，用來看**直接相連**的 Cisco 鄰居（名稱、型號、port、IP）。每 60 秒送一次，holdtime 180 秒。

| 指令 | 作用 |
| --- | --- |
| `show cdp neighbors` | 鄰居清單：Device ID、本地 port、型號、對方 port |
| `show cdp neighbors detail`（＝`show cdp entry *`） | 加上鄰居的 **IP** 和 IOS 版本（考古題答案） |
| `cdp run` / `cdp enable` | 全域開啟 / 某介面開啟 |
| `clear cdp table` | 清除 CDP 表 |

**▸ Telnet**

| 指令 | 作用 |
| --- | --- |
| `telnet 10.2.2.2` | 連到遠端設備 |
| `exit`（在遠端打） | 永久離開 |
| `Ctrl+Shift+6` 再按 `x` | 暫時跳回自己的設備，連線保留 |
| `show sessions` / `resume 1` | 看我連出去的連線 / 回到第 1 條 |
| `show users` | 看誰連進我這台 |
| `disconnect` / `clear line 11` | 關掉我開的連線 / 踢掉別人連進來的 |

**疑難排解**：Telnet 連不上時，先用 `ping`（`!` 成功、`.` 逾時）和 `traceroute` 測試連通性和路徑。

## 8 IOS 備份與升級

```
R1# show flash          ← 先看 IOS 檔名和剩餘空間
R1# copy flash tftp     ← 備份 IOS 到 TFTP 伺服器
R1# copy tftp flash     ← 從 TFTP 升級 IOS（先確認 Flash 空間夠）
```

## 9 密碼復原（Router 2800）

1. 用 console 連線（9600 bps）
2. 重開機，60 秒內按 `Ctrl+Break` 進 ROMmon
3. `rommon 1 > confreg 0x2142` → `rommon 2 > reset`
4. Setup 對話回答 `no`
5. `enable`（不用密碼）
6. `copy startup-config running-config`（取回原本的設定）
7. `enable secret 新密碼`（是**設新密碼**，不是還原舊的）
8. `config-register 0x2102`
9. `copy running-config startup-config`
10. `reload`

交換器（2950）：按住 Mode 鍵開機 → `flash_init` → 把 `config.text` 改名 → `boot` → 進去後改回原名、`copy` 回 running-config → 設新密碼 → 存檔。

## 10 補充指令

| 指令 | 作用 |
| --- | --- |
| `no ip domain-lookup` | 打錯字不會卡住查 DNS（實驗必設） |
| `ip host 名稱 IP` | 設定本機的主機名稱對照 |
| `exec-timeout 0 0` | console 永不自動登出（實驗用） |
| `logging synchronous` | 系統訊息不打斷輸入 |
| `clock set 19:56:00 4 August 2026` / `show clock` | 設定 / 查看時間 |
| `setup` | 手動進入 Setup Mode 對話 |
| `crypto key zeroize rsa` | 清除 RSA 金鑰 |

---

完整版（含模式切換圖）：[CCNA Ch1 IOS 筆記](https://claude.ai/artifact/RU67Y6Uxrap9Uc7SphNwn6)
