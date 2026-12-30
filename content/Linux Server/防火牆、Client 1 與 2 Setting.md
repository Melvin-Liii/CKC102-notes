---
title: "防火牆；Client 1 & 2 Setting"
date: 2026-12-30
tags: [學習筆記, Linux Server]
---

> [!important]
> 目的：架設 pfSense 防火牆，把網路分成 WAN（外面）和 LAN（裡面），讓內網 client 透過防火牆上網，並練習 DHCP 綁定、Port Forward、封鎖特定網站。

## LAB 架構圖

![[Linux Server/assets/lab_topology.svg]]

LAB 架構圖

### 該設的 IP

| 主機 | 網卡 | 接哪裡 | IP | 閘道 |
| --- | --- | --- | --- | --- |
| pfSense gw24 | em0（WAN） | VMnet8 NAT | 192.168.42.150/24 | 192.168.42.2 |
| pfSense gw24 | em1（LAN） | Host-only | 192.168.100.254/24 | 不用填（它自己就是內網閘道） |
| client1 | ens33 | Host-only | DHCP 動態取得（.100～.199） | 192.168.100.254（DHCP 發） |
| client2 | ens33 | Host-only | DHCP 綁定 192.168.100.201 | 192.168.100.254（DHCP 發） |
| Windows 11 | VMnet8 網卡 | — | 192.168.42.1（VMware 自動） | — |
| Windows 11 | Host-only 網卡 | — | 192.168.100.1（VMware 自動，lab 後門，不經過防火牆） | — |

老師講義的 WAN 是 140.115.236.150（教室網路），自己的環境要換成 VMnet8 的網段：「x.x.自己的.150」、閘道「x.x.自己的.2」。自己的網段用 Windows 的 `ipconfig` 看 VMnet8 那張網卡，或 VMware → Edit → Virtual Network Editor 查。

### 架構圖名詞解釋

| 名詞 | 意思 |
| --- | --- |
| WAN（Wide Area Network） | 廣域網路；在防火牆上指「外面」、對外連線的那一側 |
| LAN（Local Area Network） | 區域網路；在防火牆上指「裡面」、被保護的內部網路 |
| em0 / em1 | pfSense（FreeBSD）的網卡名稱：em = Intel 網卡驅動，0 = 第一張、1 = 第二張。相當於 Ubuntu 的 ens33 |
| WAN address | em0 上的 IP（192.168.42.150） |
| LAN IP | pfSense 自己在內網的 IP（192.168.100.254），也是內網機器的預設閘道；不是它發給別人的 IP |
| Gateway（閘道） | 封包要離開自己網段時交給誰轉送。內網的閘道是 pfSense（.254），pfSense 自己的閘道是 VMware NAT（.2） |
| VMnet8（NAT） | VMware 的 NAT 網路，VM 可以透過它上網 |
| Host-only（VMnet1） | 只能和同網段機器及 Windows 溝通、本身沒有對外出口的網路 |
| NAT | 把內部 IP 換成 WAN IP 送出去；外面只看得到 WAN IP，看不到內部真實 IP |
| DHCP | 自動發 IP、遮罩、閘道、DNS 給 client |
| MAC address | 網卡的硬體位址，DHCP 綁定就是用它認人 |
| Port Forward | 外面連到防火牆的某個 port 時，轉給內網指定主機的指定 port |
| RFC 1918 | 私有 IP 的規範：10.x.x.x、172.16～31.x.x、192.168.x.x |

## 防火牆的概念

防火牆就像一座牆，牆上有門（port）。預設所有從外面進來的門都是關著的；想從外面進到內網特定主機，就要在防火牆上開一扇指定的門（Port Forward），而且只能走那扇門。內網往外連則預設放行。

防火牆的運作原理：比對**規則（Rules）**，再採取**動作（Action）**：通過、轉送、拒絕、丟棄…

pfSense 的操作方式：

- **Console**：VMware 畫面上的數字選單（7 Ping、8 Shell、14 開 SSH…）
- **Web GUI**：從 LAN 端的瀏覽器開 `https://192.168.100.254`
- **SSH**：Console 選 14 開啟後，`ssh admin@192.168.100.254`

pfSense 是 FreeBSD 系統，不能用 Windows 遠端桌面（RDP）連線。從 WAN 端（Windows 的 192.168.42.1）預設連不到 Web GUI，要從 LAN 端連。

## 第一步：安裝防火牆和兩台 client

**VM 的網卡設定（順序很重要）：**

- pfSense：兩張網卡。第 1 張接 **VMnet8（NAT）** → em0 → WAN；第 2 張接 **Host-only** → em1 → LAN。接反的話 WAN／LAN 會對調，可以用 Console 選 1) Assign Interfaces 重新指定
- client1、client2：一張網卡，接 **Host-only**；從伺服器母機複製

**pfSense 安裝步驟：**

1. 開機 → 版權說明 Accept → Install → 提示設定網路 OK
2. 選擇 WAN 介面：**em0** → Interface Mode：Static
    - IP Address：192.168.42.150
    - Default Gateway：192.168.42.2
    - DNS Server：168.95.1.1
3. 選擇 LAN 介面：**em1** → Interface Mode：Static
    - IP Address：192.168.100.254/24
    - DHCPD Range Start：192.168.100.100
    - DHCPD Range End：192.168.100.199
4. 網路介面確認 LAN em1、WAN em0 都是 active → Continue（需要 WAN 能上網）
5. Install CE → File System ZFS、Partition GPT → Stripe → 選磁碟 → Yes
6. 版本選 2_9_0 → 等待下載安裝 → Reboot
7. Console 用 **7) Ping** 測試 8.8.8.8 或 [www.google.com](http://www.google.com)；不通就用 1) 設定介面、2) 設定 IP

## 第二步：pfSense Web GUI 基本設定（Setup Wizard）

從 client 的瀏覽器開 `https://192.168.100.254`（帳密預設 admin／pfsense；憑證警告按「進階 → 繼續」）。

| 步驟 | 設定內容 |
| --- | --- |
| 1/9 Netgate Global Support | 介紹頁，直接 Next |
| 2/9 General Information | Hostname：gw24、Domain：[gw.tibame.com](http://gw.tibame.com)、Primary DNS：8.8.8.8、Secondary DNS：168.95.1.1 |
| 3/9 Time Server Information | Time server：[time.stdtime.gov.tw](http://time.stdtime.gov.tw)、Timezone：Asia/Taipei |
| 4/9 Configure WAN Interface | Type：Static、IP：192.168.42.150、Subnet Mask：24、Upstream Gateway：192.168.42.2；最下面 **Block private networks 取消勾選**（見第六步） |
| 5/9 Configure LAN Interface | IP：192.168.100.254、Subnet Mask：24（安裝時已設定，確認即可；改了的話瀏覽器會連不上） |
| 6/9 Set Admin WebGUI Password | Admin Password：123456（兩次） |
| 7/9 Reload configuration | 按 Reload |
| 8/9 Reload in progress | 等待；Check for updates 可選 → Finish |
| 9/9 Wizard completed | 完成 |

## 第三步：防火牆上對內的 DHCP Server

DHCP 範圍在**安裝時（第一步第 3 點）就已經設定並啟用**了，這一步是在 Web GUI 確認並補上 DNS 和閘道：

Services → DHCP Server → LAN

- General Settings → Enable：☑ Enable DHCP server on LAN interface
- Primary Address Pool → Range：192.168.100.100 ～ 192.168.100.199
- Server Options → DNS servers：168.95.1.1、8.8.8.8
- Other DHCP Options → Gateway：192.168.100.254
- Save → Apply Changes

DHCP 只開在 LAN，不開在 WAN：只對自己管的網段發 IP，不能發給外面的人。

## 第四步：改 client 主機名稱、網路調整為 DHCP

```bash
hostnamectl set-hostname client1   # client2 就改成 client2
exit                               # 登出
# 重新登入，提示字元變成 root@client1
vim /etc/netplan/*.yaml            # 調整網路設定
netplan apply                      # 套用
ip a s                             # 確認拿到 192.168.100.x
ping -c 1 8.8.8.8                  # 測試能不能上網（只測 IP）
ping -c 1 www.google.com           # 測試 DNS 也正常（講義用這個）
```

**client 的 netplan 設定（DHCP）：**

```yaml
network:
  version: 2
  ethernets:
    ens33:
      dhcp4: true
```

| 行 | 意義 |
| --- | --- |
| `network:` | 網路設定的開頭，所有設定都寫在底下 |
| `version: 2` | netplan 格式版本，固定填 2 |
| `ethernets:` | 以下是有線網卡的設定 |
| `ens33:` | 網卡名稱，要和 `ip a` 看到的一樣 |
| `dhcp4: true` | 用 DHCP 自動取得 IPv4；IP、閘道、DNS 都由 pfSense 發。冒號後面一定要有空白 |

> [!warning]
> 從母機複製的 VM，設定檔裡可能有 `match: macaddress` 和 `set-name`（記的是母機的 MAC），會出現 `Cannot find unique matching interface for ens33`。把這三行刪掉即可。

### netplan 撰寫規則

**YAML 語法：**

- 縮排只能用**空白**，不能用 Tab（錯誤：`tabs are not allowed for indent`）
- 同一層要**完全對齊**，每層 2 格（錯誤：`inconsistent indentation`）
- 冒號後面要有空白：`dhcp4: true`
- `-` 代表清單裡的一個項目，後面要有空白：`- 192.168.100.11/24`
- 判斷規則：**欄位名稱不加 `-`；要列出好幾個值時，每個值前面加 `-`**
- 同一個項目的多個欄位，只有第一個加 `-`，其他對齊：`- to: default` 下一行 `via:` 要對齊 `to`

**固定 IP 的寫法（伺服器用）：**

```yaml
network:
  version: 2
  ethernets:
    ens33:
      dhcp4: false
      dhcp6: false
      addresses:
        - 192.168.100.11/24
      routes:
        - to: default
          via: 192.168.100.254
      nameservers:
        addresses: [168.95.1.1, 8.8.8.8]
```

| 欄位 | 意義 |
| --- | --- |
| `dhcp4: false` / `dhcp6: false` | 不用 DHCP（false 和 no 一樣） |
| `addresses:` | 固定 IP，要加遮罩；/24 = 255.255.255.0 |
| `routes:` →   `• to: default` | 目的地是「預設」：不在已知網段的封包（例如上網） |
| `via: 192.168.100.254` | 交給誰轉送 = 預設閘道（舊寫法 `gateway4` 已淘汰） |
| `nameservers:` → `addresses:` | DNS Server 清單；前面的沒回應才換下一台 |

一台主機只能有一個預設閘道，兩張網卡時只設在對外的那張。

**套用與檢查：**

- `netplan try`：試套用，120 秒內沒按 Enter 自動還原（用 ssh 遠端改時用這個）
- `netplan apply`：正式套用
- `ip a`（IP）、`ip route`（預設閘道）、`resolvectl status`（DNS）

## 第五步：client2 用 DHCP 綁定固定 IP（.201）

client2 的 netplan **維持 `dhcp4: true`**（講義第 29 頁），「指定 IP」是在 **DHCP Server（pfSense）上用 MAC 綁定**（講義第 31 頁）：client2 每次來要 IP，DHCP 認得它的 MAC，就固定發 192.168.100.201。這叫「保留分配」，好處是所有 IP 集中在 DHCP Server 管理。

![[Linux Server/assets/dhcp_binding.svg]]

講義第 29、31、33 頁的關係

Web GUI 步驟：

1. Status → DHCP Leases，找到 client2 的 MAC
2. Services → DHCP Server → LAN → DHCP Static Mappings → **Add**
    - MAC Address：client2 的 MAC（用 MAC 認出 client2）
    - IP Address：192.168.100.201（放在 .100～.199 範圍外，避免撞到動態分配）
    - Hostname：CLIENT2
    - DNS servers：8.8.4.4、8.8.8.8
    - Gateway：192.168.100.254
3. Save → Apply Changes
4. client2 重新取得 IP（`netplan apply` 或重開機），`ip a s` 確認是 .201

Port Forward 會寫死轉給 .201，所以被轉送的主機一定要固定 IP，不然規則會失效。

## 第六步：Port Forward

Port Forward 是當外部想連進內網特定主機時，防火牆開一個指定的 port 讓它通過，並轉給內網的指定主機和 port。這邊的例子：外網想 ssh 連 client2，讓防火牆開 **WAN 的 2201 port**，轉給 **client2 的 22 port**。

![[Linux Server/assets/port_forward.svg]]

Port Forward 流程

Firewall → NAT → Port Forward → **Add**：

| 欄位 | 值 | 意義 |
| --- | --- | --- |
| Interface | WAN | 規則管的是從外面進來的連線 |
| Address Family | IPv4 | 使用 IPv4 |
| Protocol | TCP | SSH 走 TCP |
| Destination | WAN address | 連到 em0 IP（192.168.42.150）的才轉；WAN IP 改變時會自動跟著變 |
| Destination port range | From 2201 To 2201（Other／Custom） | 外面要連的 port |
| Redirect target IP | 192.168.100.201 | 轉給 client2 |
| Redirect target Port | SSH（22） | client2 上 sshd 的 port |
| Description | SSH to 192.168.100.201 | 備註 |
| Filter rule association | Add associated filter rule | 自動在 WAN 加一條放行規則 |

Save → Apply Changes。

外面用 2201 而不用 22：一個 WAN IP 的 22 只能轉給一台；用不同 port（2201、2202…）可以分別轉給不同主機，也能避開針對 22 的自動掃描。

> [!warning]
> Interfaces → WAN → Reserved Networks → **取消勾選 Block private networks and loopback addresses** → Save → Apply。
> 它會擋掉「從 WAN 進來、來源是私有 IP（RFC 1918）」的連線。真實環境的 WAN 是公有 IP，私有 IP 從外面進來通常是偽造的；但這個 lab 的 WAN 用 192.168.42.x，Windows 的 192.168.42.1 本身就是私有 IP，所以不取消會被擋。Block bogon networks 不擋 RFC 1918，可以不動。

**測試：從 Windows 11 走 port 2201 用 ssh 連到 client2**

client2：

```bash
apt install ssh            # 還沒裝的話先裝
systemctl start ssh
systemctl status ssh       # 確定是 active (running)
```

Windows 11：

```bash
ssh -p 2201 root@192.168.42.150
```

**為什麼 port 和 IP 都填 WAN 的？** Windows 在外面，看不到也連不到內網的 192.168.100.201；它唯一連得到的是防火牆的 WAN IP（192.168.42.150）。2201 是我們在 WAN 上開的那扇門，連進來之後由 pfSense 轉成 client2 的 192.168.100.201:22。所以從外面看，永遠只看得到 WAN 的 IP 和 port，內部 IP 被 NAT 隱藏起來了。

登入後畫面顯示 `IPv4 address for ens33: 192.168.100.201` 就代表成功。用 Wireshark 抓 VMnet8（過濾 `tcp.port == 2201`）可以看到 SYN → SYN-ACK → ACK 和 SSH 封包。

## 第七步：封鎖特定網站

pfSense 的規則是看**封包從哪個介面進入防火牆**，就放在那個介面：

- 要擋**外面連進內網**（封包從 WAN 進來）→ 規則放在 **WAN**
- 要擋**內網連出去**（封包從 LAN 進來）→ 規則放在 **LAN**

這邊的例子是阻止內網連到遊戲網站，所以規則放在 **LAN**。回程的網頁資料 pfSense 會認得是內網發起的連線而自動放行，只要在出去時擋掉就好。

![[Linux Server/assets/block_rule.svg]]

封鎖規則放在 LAN

**1. 建立別名（Alias）：把要封鎖的網站打包成一個名字**

Firewall → Aliases → IP → **+Add**

| 欄位 | 值 | 意義 |
| --- | --- | --- |
| Name | GameGroup | 別名名稱，寫規則時直接用它 |
| Description | Game website | 備註 |
| Type | Host(s) | 內容是一台一台的主機（IP 或網址）；網段用 Network(s)、port 用 Port(s) |
| IP or FQDN | [www.gamer.com.tw](http://www.gamer.com.tw) | 填網址時 pfSense 會自己查 DNS 換成 IP，並定期更新 |
| +Add Host → IP or FQDN | [www.gamebase.com.tw](http://www.gamebase.com.tw) | 第二個網站 |

Save → Apply Changes

**2. 建立封鎖規則**

Firewall → Rules → LAN → **↑Add**（加在最上面）

| 欄位 | 值 | 意義 |
| --- | --- | --- |
| Action | Block | 動作：封鎖（直接丟棄） |
| Interface | LAN | 規則套用在從內網進入防火牆的封包 |
| Address Family | IPv4 | 使用 IPv4 |
| Protocol | Any | 所有協定都擋（含 ping 的 ICMP） |
| Destination | Address or Alias：GameGroup | 目的地是 GameGroup 裡的網站就擋 |

Save → Apply Changes

規則由上往下比對，符合第一條就執行。LAN 預設有一條「Default allow LAN to any」，封鎖規則一定要在它**上面**，所以用 ↑Add。

**3. 測試：從 client ping 外網**

```bash
ping www.gamer.com.tw       # 應該不通
ping www.gamebase.com.tw    # 應該不通
ping tw.gamelet.com         # 沒有在 GameGroup 裡，對照組，應該會通
```

用網址封鎖是把網址查成 IP 來擋，如果網站用 CDN 或很多個 IP，可能擋不乾淨或誤擋，這是正常現象。
