---
title: "VPN"
date: 2026-12-30
tags: [學習筆記, Cisco Packet Tracer]
---

## 1. VPN 是什麼

**VPN（Virtual Private Network）**：在公有網路（Internet、MPLS）上，用**加密 tunnel** 連接兩個私有網路。

> [!note]
> **Tunnel**（P1-26）：把原本的封包加密包起來，再換上**外層地址**。外層的來源 IP、目的 IP ＝ tunnel 兩端端口的**公有 IP**。

## 2. VPN 分類

| 分類方式 | 種類 | 說明／例子 |
| --- | --- | --- |
| 依 OSI 層 | Layer 2 VPN | Frame Relay（舊技術） |
|  | Layer 3 VPN | **IPsec VPN**、MPLS VPN |
|  | Layer 7 VPN | SSL VPN |
| 依部署方式 | **Site-to-Site**（定點式） | 網路對網路（總公司 ↔ 分公司）；由 **router** 建 tunnel，電腦不用裝軟體；例：IPsec |
|  | **Remote Access**（移動式） | 個人對網路（員工在外連回公司）；要裝 **VPN 軟體**（SSL VPN 用瀏覽器即可）；例：IPsec、SSL |

## 3. 什麼是 IPsec

- **IETF 標準**，在**網路層（Layer 3）**用密碼學保護每個 IP 封包
- 是一個 **Framework**：只規定要做哪些保護，**演算法可以自己選、可以抽換**

## 4. 三大特色總覽

| 特色 | 保證什麼 | 用什麼 |
| --- | --- | --- |
| ① **Confidentiality** 機密性 | 資料加密，別人看不懂 | **AES** |
| ② **Data Integrity** 完整性 | 資料在路上沒被竄改 | **HMAC**（MD5、**SHA**） |
| ③ **Origin Authentication** 來源驗證 | 寄件者真的是 tunnel 對面那台 | **PSK**、**RSA** signatures |

> [!note]
> ①② 都要用到**兩邊共用的同一把金鑰**，所以要先有 DH 把金鑰準備好（第 5 節）。

## 5. 先準備金鑰：對稱式／非對稱式、DH

### 對稱式 vs 非對稱式

|  | Symmetric 對稱式 | Asymmetric 非對稱式 |
| --- | --- | --- |
| 鑰匙 | 加密、解密用**同一把** | 加密、解密用**不同把**（公鑰／私鑰） |
| 用途 | **加密資料內容**（快） | **數位憑證、金鑰管理**（慢） |
| 例子 | DES、3DES、**AES** | **RSA**、DH |

### Diffie-Hellman（DH）：金鑰交換

**問題**：對稱式加密兩邊要用同一把鑰匙，但鑰匙不能直接在 Internet 上傳。  
**做法**：兩邊各有一個**私鑰**（不公開），用它算出**公鑰**互相交換；再用「對方公鑰＋自己私鑰」各自算出**同一把共用金鑰**。金鑰本身**不在網路上傳送**。

> [!note]
> **調顏料比喻**：公開顏色黃 → R1 加秘密紅、R2 加秘密藍 → 交換混好的顏色 → 再各加自己的秘密色 → 兩邊都得到「黃＋紅＋藍」。駭客只看到混過的顏色，分不回來。

```
數字例子（公開：底數 5、除數 23）
R1 秘密 6  → 5^6  ÷ 23 取餘數 = 8   → 送給 R2
R2 秘密 15 → 5^15 ÷ 23 取餘數 = 19  → 送給 R1
R1：19^6 ÷ 23 取餘數 = 2
R2：8^15 ÷ 23 取餘數 = 2              # 兩邊都得到 2，2 從沒在網路上傳過
```

- 用在 IKE **Phase 1**，一開始做一次
- **不加密資料**（AES 的事）、**不驗證身分**（PSK／RSA 的事）→ 單用會被中間人攻擊
- 設定：`crypto isakmp policy` 裡的 `group`，**兩端要一樣**；1、2、5 已淘汰，實務建議 14 以上（Packet Tracer 只有 1、2、5）

## 6. 特色① Confidentiality：AES

**AES（Advanced Encryption Standard，進階加密標準）**：**對稱式**加密演算法，用 DH 給的金鑰把資料加密成看不懂的亂碼。

```
原文：轉帳 100 元給 Terry
        ↓ AES ＋ 金鑰（DH 算出來的那把）
密文：4ehIDx67NMop9eR...      # 在 Internet 上傳的是這個，駭客攔到也看不懂
        ↓ 對方用同一把金鑰解密
原文：轉帳 100 元給 Terry
```

- 金鑰長度 **128／192／256 bit**，越長越安全（`aes 128` ＝ 128 bit）
- **現在的主流**；DES、3DES 是舊的對稱式，**已淘汰**（考題會當錯誤選項）

```
Router(config)#crypto isakmp policy 1
Router(config-isakmp)#encryption aes 128      # Phase 1：保護協商過程
Router(config-isakmp)#exit
Router(config)#crypto ipsec transform-set aes_sha esp-aes 128 esp-sha-hmac
                                              # Phase 2：esp-aes 128 加密真正的資料
```

## 7. 特色② Data Integrity：HMAC

**HMAC（Hash-based Message Authentication Code）＝ Hash ＋ DH 給的共用金鑰**

1. 發送端：資料＋共用金鑰 → Hash → 得到 **digest**（檢查碼），和資料一起送出
2. 接收端：用自己的共用金鑰重算一次 digest
3. 比對：**相同 → 沒被竄改**；不同 → 被竄改，丟掉

> [!important]
> **為什麼要加金鑰？** Hash 算法是公開的，駭客改完資料可以自己重算 digest。HMAC 多了只有兩端知道的金鑰，駭客算不出正確的 digest。

```
簡化例子（規則：數字加起來，再加秘密金鑰 7）
正常：金額 100 → 檢查碼 1+7 = 8        → 對方重算 8   ✅ 沒被改
竄改：改成 900 → 駭客不知道 7，亂填 9  → 對方重算 16  ❌ 不一樣，丟掉
```

- HMAC **不會把資料藏起來**，只負責發現有沒有被改（藏起來是 AES 的事）
- 演算法：HMAC-**MD5**（已不安全）、HMAC-**SHA-1**、HMAC-**SHA-2**（建議）
- 設定裡的 `hash sha`、`esp-sha-hmac` 就是它

## 8. 特色③ Origin Authentication：PSK／RSA

確認封包**真的是 tunnel 對面那台路由器送的**（Peer authentication）。

- **PSK（Pre-shared keys）**：兩端事先設同一組密碼（lab 用這個：`authentication pre-share`）
- **RSA signatures**：用 CA 憑證
- **RSA encrypted nonces**：較少用，知道有這個選項就好（P1-48）

## 總整理：四個角色

| 順序 | 演算法 | 負責 |
| --- | --- | --- |
| 先 | **DH** | **配鑰匙**：交換出共用金鑰 |
| 後 | **AES** | 用鑰匙**鎖起來** → ① 機密性 |
| 後 | **HMAC**（MD5、SHA） | 用鑰匙**蓋檢查碼** → ② 完整性 |
| 後 | **PSK／RSA** | 確認對方**是誰** → ③ 來源驗證 |

---

## 9. IPsec 的三個協定

| 協定 | 白話 | 加密 | 完整性＋來源驗證 | 編號 |
| --- | --- | --- | --- | --- |
| **IKE**（Internet Key Exchange） | **談判**：協商參數、自動產生和更新金鑰 |  |  | **UDP 500** |
| **ESP**（Encapsulating Security Payload） | **包裝資料**：AES 加密＋HMAC 檢查碼 | ✅ | ✅ | **IP protocol 50** |
| **AH**（Authentication Header） | 包裝資料，但**不加密**（資料是明文） | ❌ | ✅ | **IP protocol 51** |
- 實務 VPN 都用 **ESP**；AH 會驗證整個封包（含 IP 標頭），碰到 NAT 改 IP 就失效，很少用
- 對外端口有 ACL 的話，要放行 UDP 500、protocol 50，VPN 才建得起來

## 10. ESP 封包格式：Tunnel vs Transport Mode

**ESP 原理：拆開 → 加密 → 重新包裝**

1. 把整個原封包（原 IP＋資料）用 **AES** 加密成亂碼 → 別人看不懂
2. 用 **HMAC** 算檢查碼附在後面 → 別人改了會被發現
3. 外面套**新 IP 標頭**（兩台路由器的公有 IP）→ 封包才送得到對面

對面收到後反過來：拿掉外層標頭 → 檢查 HMAC → AES 解密 → 還原原封包送進內網。

```
原封包：         [ 原 IP 標頭 ][ 資料 ]

ESP＋Tunnel Mode：
[ 新 IP 標頭 ][ ESP 標頭 ][ 原 IP 標頭 ][ 資料 ][ ESP Trailer ][ ESP Auth ]
                          └──── AES 加密 ─────────────────┘
              └──────── HMAC 檢查範圍 ────────────────────┘   ↑ 檢查碼在這

ESP＋Transport Mode：
              [ 原 IP 標頭 ][ ESP 標頭 ][ 資料 ][ ESP Trailer ][ ESP Auth ]
                                        └── 加密 ─────┘
```

| 欄位 | 放什麼 | 有加密？ |
| --- | --- | --- |
| 新 IP 標頭 | tunnel 兩端的**公有 IP**（只有 Tunnel Mode 有） | ❌ |
| ESP 標頭 | **SPI**（這個封包用哪份 SA）、序號（防止封包被重送） | ❌ |
| ESP Trailer | **填充（padding）**：AES 每次加密固定長度，資料不夠長就補滿 | ✅ |
| ESP Auth | **HMAC 算出來的檢查碼** | ❌ |

|  | **Tunnel Mode** | Transport Mode |
| --- | --- | --- |
| 新 IP 標頭 | **有** | 沒有，沿用原 IP 標頭 |
| 原 IP 標頭 | **一起加密**，看不出是哪台電腦傳給哪台 | 明文，看得到 |
| 用在 | **Site-to-Site VPN**（路由器對路由器） | 主機對主機 |

> [!note] 兩種「封裝」別搞混
> - **ESP 的封裝**：用 ESP 標頭和 Trailer 把資料夾起來 → 兩種模式都做
> - **Tunneling**：在外面再套一個新 IP 標頭 → **只有 Tunnel Mode 做**
> ESP 決定「**怎麼保護**」（AES＋HMAC）；Tunnel／Transport 決定「**包多大範圍**」。

## 11. IKE 兩階段、SA、SPI

**SA（Security Association，安全關聯）**：兩台路由器**談好的安全約定**，像一份合約，記錄：對方 IP、用什麼加密、用什麼做檢查碼、金鑰、有效期限。  
**SPI（Security Parameter Index）**：**每份 SA 的編號**，寫在 ESP 標頭。對方收到封包看 SPI，就知道要拿哪份 SA（哪把鑰匙、哪種演算法）來解。

|  | **Phase 1** | **Phase 2** |
| --- | --- | --- |
| 做什麼 | 驗證對方身分（PSK／RSA）＋ DH 交換金鑰 | 談好資料怎麼保護（transform set） |
| 建出來的 SA | **IKE SA**（又叫 ISAKMP SA）→ 保護**談判過程** | **IPsec SA** → 保護**真正的資料** |
| 方向 | **雙向**，一條就夠 | **單向**，一來一回要**兩條**（各有一個 SPI） |
| 模式 | Main mode（較安全）／Aggressive mode（較快） | Quick mode |
- **IKEv1**：分 Phase 1、Phase 2 兩階段；**IKEv2**：一次談完，訊息較少。兩者都用 UDP 500
- **ISAKMP**：IKE 底層的框架，在 Cisco 指令裡就當成 IKE（`crypto isakmp` ＝ 設定 IKE）

```
Router#show crypto isakmp sa      # Phase 1 的 IKE SA（QM_IDLE ＝ 成功；MM_NO_STATE ＝ 失敗）
Router#show crypto ipsec sa       # Phase 2 的 IPsec SA（看加密、解密了幾個封包）
```

## 12. Site-to-Site VPN 運作五步驟

| 步驟 | 白話 |
| --- | --- |
| ① **Interesting Traffic** | 用 crypto ACL 判斷「這個封包要不要走 VPN」 |
| ② **IKE Phase 1** | IKE policy 對上 → DH 換金鑰 → 驗證身分 → 建 IKE SA |
| ③ **IKE Phase 2** | 談好 transform set → 建 IPsec SA；定期重談 |
| ④ **IPsec Session** | 開始用 ESP 加密傳資料 |
| ⑤ **Tunnel Termination** | SA 到期（時間到或傳輸量到上限）→ 刪掉 SA，tunnel 結束 |

### ① Interesting Traffic（感興趣的流量）

**需要走 VPN 的封包**，用 **crypto ACL** 挑出來。

```
R1(config)#access-list 101 permit ip 10.1.1.0 0.0.0.255 10.1.2.0 0.0.0.255
                          # 總公司內網 → 分公司內網 ＝ Interesting Traffic
```

| 封包 | 符合 ACL？ | 結果 |
| --- | --- | --- |
| 10.1.1.5 → 分公司 10.1.2.8 | ✅ | **走 VPN**：加密、進 tunnel 送到分公司 |
| 10.1.1.5 → Google 8.8.8.8 | ❌ | **不走 VPN**：明文送出，靠 NAT 上網 |
- 它也是建 tunnel 的**開關**：第一個 interesting traffic 出現，才觸發 IKE 開始談判
- 測試要用**內網 PC** ping 對方內網；直接在路由器上 ping，來源是公有 IP，不符合 ACL，不會觸發 VPN

|  | 一般 ACL | NAT 用的 ACL | **crypto ACL** |
| --- | --- | --- | --- |
| permit 的意思 | 放行 | 要做 NAT 轉換 | **要走 VPN** |
| 套在哪 | 端口 `ip access-group` | `ip nat inside source list` | **crypto map** `match address` |

### ③ Transform set

一組演算法的組合，例如「`esp-aes 128` 加密＋`esp-sha-hmac` 檢查碼」，兩端要一樣。

### ③ SA 記錄什麼、多久到期（P1-51～52）

- **SA database**：對方 IP、**SPI**、協定（ESP 或 AH）
- **Security policy database**：加密演算法、驗證演算法、模式（Tunnel／Transport）、金鑰壽命
- **SA Lifetime** 兩種：依**傳輸量**（Volume-based）、依**時間**（Time-based），到了就重談或結束 tunnel

## 13. 設定六步驟

講義拓樸：Router1（S1/0 172.16.172.10，內網 10.1.1.0/24）↔ Internet ↔ Router2（S3/0 172.16.171.20，內網 10.1.2.0/24）

> [!note]
> **設定順序的邏輯**：先談好 Phase 1（①）→ 再定好 Phase 2 資料怎麼保護（②）→ 挑出哪些流量要走 VPN（③）→ 用 crypto map 把 ①～③ 綁在一起（④）→ 套到對外端口才生效（⑤）→ 對外有 ACL 的話放行 IPsec（⑥）。
> **兩台都要設**，Router2 只是把「對方 IP」和「ACL 來源／目的」對調。

### ① ISAKMP policy（Phase 1）

```
Router1>enable
Router1#configure terminal
Router1(config)#crypto isakmp policy 1                  # 建 Phase 1 policy，1 是優先順序（數字小先比對）
Router1(config-isakmp)#authentication pre-share         # 用 PSK 驗證對方身分
Router1(config-isakmp)#hash sha                         # 完整性：HMAC-SHA
Router1(config-isakmp)#encryption aes 128               # 機密性：AES 128
Router1(config-isakmp)#group 2                          # DH group 2
Router1(config-isakmp)#exit
Router1(config)#crypto isakmp key SeCrEt address 172.16.171.20
                                                        # PSK 密碼＋對方公有 IP；兩端密碼要一樣
```

Router2：policy 內容一樣，key 那行改成 `address 172.16.172.10`  
⚠️ 兩端 policy（認證、hash、加密、group）要**完全一樣**，不然 Phase 1 建不起來

### ② Transform set（Phase 2：資料怎麼保護）

```
Router1(config)#crypto ipsec transform-set aes_sha esp-aes 128 esp-sha-hmac
                                                        # aes_sha 是自己取的名字
                                                        # esp-aes 128：ESP 用 AES 加密
                                                        # esp-sha-hmac：ESP 用 HMAC-SHA 做檢查碼
```

Router2：一樣（兩端要一樣）

### ③ Crypto ACL（Interesting Traffic）

```
Router1(config)#access-list 101 permit ip 10.1.1.0 0.0.0.255 10.1.2.0 0.0.0.255
                                                        # 本地內網 → 對方內網 ＝ 要走 VPN
```

Router2：`access-list 101 permit ip 10.1.2.0 0.0.0.255 10.1.1.0 0.0.0.255`（來源、目的對調，互為鏡像）

### ④ Crypto map（把 ①～③ 綁在一起）

```
Router1(config)#crypto map VPN_To_R2 10 ipsec-isakmp    # map 名稱自己取；10 是序號；用 IKE 自動建 SA
Router1(config-crypto-map)#set peer 172.16.171.20       # 對方公有 IP
Router1(config-crypto-map)#match address 101            # 用 ACL 101 挑 interesting traffic
Router1(config-crypto-map)#set transform-set aes_sha     # 用 ② 的 transform set
Router1(config-crypto-map)#exit
```

Router2：`crypto map VPN_To_R1 10 ipsec-isakmp`、`set peer 172.16.172.10`

### ⑤ 套到對外端口＋路由

```
Router1(config)#interface serial 1/0                    # 對外（Internet）那個端口
Router1(config-if)#ip address 172.16.172.10 255.255.255.0
Router1(config-if)#crypto map VPN_To_R2                 # 套上 crypto map，VPN 才會生效
Router1(config-if)#exit
Router1(config)#ip route 10.1.2.0 255.255.255.0 172.16.171.20
                                                        # 要有往對方內網的路由，封包才會送到這個端口
```

Router2：`interface serial 3/0`、`crypto map VPN_To_R1`、`ip route 10.1.1.0 255.255.255.0 172.16.172.10`

### ⑥ Interface ACL（對外端口有 ACL 時才需要）

對外端口如果有 ACL，要放行 IPsec 用到的流量，不然 VPN 建不起來（ACL 最後有隱含 deny）：

| 要放行 | 寫法 |
| --- | --- |
| IKE | UDP 500（`eq isakmp`） |
| ESP | IP protocol 50（`esp`） |
| AH | IP protocol 51（`ahp`） |
| NAT-T（中間有 NAT 時） | UDP 4500 |

```
Router1(config)#access-list 102 permit ahp host 172.16.172.10 host 172.16.171.20
Router1(config)#access-list 102 permit esp host 172.16.172.10 host 172.16.171.20
Router1(config)#access-list 102 permit udp host 172.16.172.10 host 172.16.171.20 eq isakmp
                                                        # 講義 P1-61：放行 R1 ↔ R2 之間的 AH、ESP、IKE
```

## 14. 測試與檢查

**測試**：要讓封包符合 crypto ACL（內網 → 對方內網）才會觸發 VPN。

- 用**內網 PC** ping 對方內網的 PC
- 或在路由器上用**延伸 ping**，把來源指定成內網端口：

```
Router1#ping                                            # 只打 ping 按 Enter，進入延伸 ping
Protocol [ip]:                                          # Enter
Target IP address: 10.1.2.1                             # 對方內網的 IP
Repeat count [5]:                                       # Enter
Datagram size [100]:                                    # Enter
Timeout in seconds [2]:                                 # Enter
Extended commands [n]: y                                # 要設來源，打 y
Source address or interface: 10.1.1.1                   # 來源填自己內網端口的 IP
（後面全部 Enter）
```

第一次 ping 可能掉前幾個封包，那是在建 tunnel（Phase 1、2 在談判）。

**檢查**：

```
Router1#show crypto isakmp policy      # ① Phase 1 policy 設定
Router1#show crypto ipsec transform-set # ② transform set 設定
Router1#show crypto map                # ④ crypto map：peer、ACL、transform set
Router1#show crypto isakmp sa          # Phase 1 的 IKE SA 有沒有建起來（QM_IDLE ＝ 成功）
Router1#show crypto ipsec sa           # Phase 2 的 IPsec SA：#pkts encrypt／decrypt 有在增加 ＝ VPN 有在用
```

## 縮寫對照表

| 縮寫 | 全名 | 白話 |
| --- | --- | --- |
| IKE | Internet Key Exchange | 談判專家，UDP 500 |
| ESP | Encapsulating Security Payload | 加密＋檢查碼包裝資料，protocol 50 |
| AH | Authentication Header | 不加密的包裝，protocol 51 |
| SA | Security Association | 安全約定（合約） |
| SPI | Security Parameter Index | SA 的編號 |
| ISAKMP | Internet Security Association and Key Management Protocol | IKE 的底層框架，指令裡當成 IKE |
| HMAC | Hash-based Message Authentication Code | Hash＋金鑰算出檢查碼 |
| AES | Advanced Encryption Standard | 對稱式加密 |
| DH | Diffie-Hellman | 金鑰交換 |
| PSK | Pre-Shared Key | 兩端事先設好的同一組密碼 |
