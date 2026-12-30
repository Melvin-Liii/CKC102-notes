---
title: "DHCP Server : isc-dhcp-server"
date: 2026-12-30
tags: [學習筆記, Linux Server]
---

> [!important]
> LAB 目的：新增一台 dhcp-server 接手發 IP，關閉防火牆（pfSense）上的 DHCP，並用 MAC 綁定發給 client2 固定 IP：192.168.100.201。

![[Linux Server/assets/dhcp_lab.svg]]

LAB 架構

## DHCP 是什麼

DHCP（Dynamic Host Configuration Protocol）自動發給 client **IP、遮罩、閘道、DNS**，client 開機就能上網，管理者可以集中管理。

- Port：Server **UDP 67**、Client **UDP 68**
- 同一個網段**只能有一台** DHCP Server，不然 client 會隨機拿到其中一台發的 IP
- 建議獨立架設，不要放在 Router／Firewall 上（所以這個 LAB 要把 pfSense 的 DHCP 關掉）

### 運作原理：DORA 四步驟

![[Linux Server/assets/dhcp_dora.svg]]

DHCP 運作流程

### DHCP 的三種分配方式

| 方式 | 說明 | 實際應用 |
| --- | --- | --- |
| 動態分配（Dynamic） | 從範圍（range）裡租一個 IP 給 client，有**租約期限**；client 會定期續租，租約到期沒續租就收回，可以再發給別人。每次拿到的 IP 不保證相同 | 研討會、咖啡廳的 Wi-Fi |
| 自動分配（Automatic） | 第一次分配後就**永久**給那台主機，不會收回；IP 發完就沒了 | 主機數量固定的小型環境 |
| 保留分配（Reservation／Manual） | 管理者用 **MAC 綁定**，那台主機每次來要 IP 都發同一個 | 伺服器、印表機；**本 LAB 的 client2 就是這種** |

### 相關檔案

| 檔案 | 給誰讀 | 管什麼 |
| --- | --- | --- |
| `/etc/default/isc-dhcp-server`（系統組態檔） | systemd（啟動服務時） | DHCP 服務要在**哪張網卡**上運作 |
| `/etc/dhcp/dhcpd.conf`（服務組態檔） | dhcpd 程式 | **要發什麼**給 client：IP 範圍、遮罩、閘道、DNS、租約時間、固定 IP |
| `/var/lib/dhcp/dhcpd.leases` | dhcpd 寫入 | 已經發出去的租約紀錄（時間是 UTC，台灣時間 +8） |

一台 DHCP Server 可以有好幾張網卡、每張負責一個網段，`INTERFACESv4="ens33 ens37"` 就能兩張都發；dhcpd.conf 再各寫一個 subnet 區塊。

## 第一步：新增 dhcp-server 主機

從伺服器母機複製一台，網卡選 **Host-only**（它在內網）。

```bash
hostnamectl set-hostname dhcp-server
exit                        # 重新登入，提示字元變成 root@dhcp-server
vim /etc/netplan/*.yaml
netplan apply
ip a s                      # 確認是 192.168.100.11
ping -c 1 www.google.com    # 確認能上網（之後要 apt install）
```

**dhcp-server 的 netplan（固定 IP）：**DHCP Server 自己一定要是固定 IP，不能跟別人要 IP。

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

| 行 | 意義 |
| --- | --- |
| `dhcp4: false` | 不用 DHCP，使用下面手動設定的固定 IP |
| `addresses: - 192.168.100.11/24` | 這台的 IP／遮罩 |
| `routes: - to: default` | 目的地是「預設」：不在自己網段的封包（例如上網） |
| `via: 192.168.100.254` | 交給 pfSense 的 **LAN（em1）**轉送 = 預設閘道 |
| `nameservers: addresses:` | **dhcp-server 自己**查網址時要問的 DNS（不是發給 client 的） |

> [!warning]
> 母機複製的設定檔可能有 `match: macaddress` 和 `set-name`，要刪掉，不然會出現 `Cannot find unique matching interface for ens33`，重開機後 IP 也會不見。

**為什麼閘道填 .254 而不是 .150？**閘道一定要跟主機在**同一個網段**，主機才能直接把封包交給它。內網主機只看得到 pfSense 面向內網的 em1（.254），交給它之後，pfSense 會自己從 em0（.150）送出去，再交給 VMware NAT（.2）。

![[Linux Server/assets/gateway_path.svg]]

出外網的路線

## 第二步：安裝 DHCP 服務

```bash
apt install isc-dhcp-server
```

剛裝好時還沒設定網卡和 subnet，服務會啟動失敗，這是正常的，設定好再重啟就好。

## 第三步：改系統組態檔（在哪張網卡上服務）

```bash
vim /etc/default/isc-dhcp-server
```

檔案裡本來就有這行（值是空的），把它改成：

```
INTERFACESv4="ens33"
```

意思是：DHCP 服務**只在 ens33** 上聽 client 的請求、發 IP。填錯或填不存在的網卡，服務會啟動失敗。

## 第四步：改服務組態檔（要發給 client 什麼）

```bash
vim /etc/dhcp/dhcpd.conf
```

在檔案最後面加上（每行結尾都要有**分號**，大括號要成對）：

```
subnet 192.168.100.0 netmask 255.255.255.0 {      # 要服務的網段
  range 192.168.100.100 192.168.100.199;          # 要分派的 IP 範圍
  option domain-name-servers 8.8.4.4, 8.8.8.8;    # 給 client 的 DNS
  option subnet-mask 255.255.255.0;               # 給 client 的遮罩
  option routers 192.168.100.254;                 # 給 client 的預設閘道
  option broadcast-address 192.168.100.255;       # 給 client 的廣播位址
}
```

| 設定 | client 拿到後在哪裡看得到 |
| --- | --- |
| `range` | `ip a` 的 IP |
| `option domain-name-servers` | `resolvectl status` 的 DNS |
| `option subnet-mask` | IP 後面的 /24 |
| `option routers` | `ip route` 的 `default via 192.168.100.254` |
| `option broadcast-address` | `ip a` 的 `brd 192.168.100.255` |

檔案前面本來就有的設定：

- `default-lease-time 600;`：預設租約 600 秒，client 的 `ip a` 會看到 `valid_lft 600sec`
- `max-lease-time 7200;`：最長租約
- `#authoritative;`：建議拿掉 `#`。client 拿錯誤或過期的 IP 來續租時會直接被拒絕、馬上重新申請

> [!warning]
> **range 不能包含** .0（網路位址）、.255（廣播位址），也不能包含已經被用掉的 IP（.1 Windows、.11 dhcp-server、.254 pfSense）。range 打錯時，client 會拿到錯誤 IP；修好 server 之後，client 還要手動重新申請（見第七步）。

dhcp-server 的 netplan 填的 DNS（168.95.1.1、8.8.8.8）是**自己用的**；dhcpd.conf 的 `option domain-name-servers`（8.8.4.4、8.8.8.8）是**發給 client 用的**，兩邊可以不一樣。

## 第五步：重新啟動 DHCP 服務並確認

```bash
dhcpd -t -cf /etc/dhcp/dhcpd.conf     # 先檢查語法（建議）
systemctl restart isc-dhcp-server     # 服務只在啟動時讀設定檔，改完要重啟
systemctl status isc-dhcp-server      # 要看到 active (running)
ss -anulp | grep dhcp                 # 要看到 0.0.0.0:67 和 dhcpd
```

| ss 參數 | 意思 |
| --- | --- |
| -a | all，全部 socket |
| -n | 用數字顯示 port |
| -u | 只看 UDP（DHCP 走 UDP） |
| -l | 只看監聽中的 |
| -p | 顯示是哪個程式 |

失敗時看日誌：`journalctl -u isc-dhcp-server -e`（會寫出第幾行錯）。

**service 和 systemctl：**功能一樣，順序相反。`service 服務名稱 動作`（舊）、`systemctl 動作 服務名稱`（新）。systemd 是 Linux 的服務管理員，負責啟動、停止、監控服務和收集日誌。

## 第六步：關閉防火牆上的 DHCP

pfSense Web GUI → **Services → DHCP Server → LAN** → 取消勾選 **Enable DHCP server on LAN interface** → Save → Apply Changes

一定要在 client 重新取得 IP（第七步）**之前**關，不然同網段有兩台 DHCP，client 可能還是拿到 pfSense 發的 IP。

## 第七步：兩台 client 重新取得 IP

```bash
netplan apply
ip a s                     # 看 IP 是不是 dhcp-server 發的（.100～.199、valid_lft 600sec）
ping -c 1 www.google.com   # 看能不能上網
```

如果 client 還留著舊的租約（IP 沒變、或拿到錯誤 IP），強制重新申請：

```bash
ip addr flush dev ens33       # 清掉網卡上的 IP
networkctl reconfigure ens33  # 從頭走一次 DORA
networkctl status ens33       # DHCP4 Server 應該是 192.168.100.11
```

在 dhcp-server 上即時看分配過程：`journalctl -u isc-dhcp-server -f`，會看到 DISCOVER、OFFER、REQUEST、ACK 四行。

## 第八步：查看 DHCP 的 IP 使用狀態

```bash
dhcp-lease-list
```

會列出 MAC、IP、主機名稱、租約到期時間。注意：

- 時間是 **UTC**，台灣時間要 +8
- 只列**動態分配**的租約，固定 IP（第九步）不會出現

## 第九步：設定固定 IP 給 client2（保留分配）

client2 的 netplan **維持 `dhcp4: true`**，在 dhcp-server 用 MAC 綁定。

在 `/etc/dhcp/dhcpd.conf` 最後面（subnet 區塊的 `}` 外面）新增：

```
host client2 {                            # host 後面的名稱是標籤，可自訂，不能重複
  hardware ethernet 00:0c:29:10:19:ba;    # client2 的 MAC（填自己的，不是講義上的）
  fixed-address 192.168.100.201;          # 固定給 client2 的 IP
}
```

.201 刻意放在 range（.100～.199）外面，避免和動態分配撞到。

```bash
systemctl restart isc-dhcp-server
systemctl status isc-dhcp-server
```

到 client2 重新取得 IP：

```bash
netplan apply               # 如果還是舊 IP，改用 ip addr flush + networkctl reconfigure
ip a s                      # 確認是 192.168.100.201
ping -c 1 www.google.com
```

client2 拿回 .201 後，防火牆章節的 Port Forward（`ssh -p 2201 root@192.168.42.150`）也會恢復正常。

## 除錯紀錄

| 症狀 | 原因 | 解法 |
| --- | --- | --- |
| client 拿到 192.168.100.0 | range 打錯，包含了網路位址 | 修 range → restart → client flush + reconfigure |
| `networkctl renew` 沒用 | 沒有 authoritative，server 不理不認識的續租 | flush + reconfigure；dhcpd.conf 加 `authoritative;` |
| `Cannot find unique matching interface` | netplan 裡是母機的 MAC | 刪 match／macaddress／set-name |
| dhcp-server 突然沒有 IPv4 | 同上，重開機時才爆發 | 同上，再 restart DHCP 服務 |
| netplan `tabs are not allowed`／`inconsistent indentation` | 用了 Tab、縮排沒對齊 | 只用空白；vim `:set expandtab`  • `:retab` |
| ssh 連 client 突然斷線 | client 換了 IP | 到 VMware 畫面查新 IP；用 host 區塊綁定固定 IP |
