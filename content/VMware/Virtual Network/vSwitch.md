---
title: "vSwitch"
date: 2026-12-30
tags: [學習筆記, VMware, Virtual Network]
---

## vSwitch 的兩種類型

- **vSS（vSphere Standard Switch，標準虛擬交換機）**：每台 ESXi 各自建立、各自管理，只在單台主機內有效。
- **vDS（vSphere Distributed Switch，分散式虛擬交換機）**：由 vCenter 統一建立，跨多台 ESXi 共用同一套設定。

## 核心觀念

> [!tip]
> vSS 裡的任何連線，不論是 VM（透過 port group）還是 ESXi 自己的服務（透過 VMkernel port），要連到外部，都必須經過 vSS，再從指定的實體網卡（vmnic，uplink）出去。沒有接 vmnic 的 vSS 只能在內部互通。

**對照我的 Lab：**

Win11 裡的 Workstation 建了四台 VM（ad2016、ESXi01、ESXi02、vCenter），它們都接在 VMnet11 這台虛擬交換機上（VMnet11 是在 Workstation 的 Virtual Network Editor 裡自訂新增的網路）。

每台 ESXi 都可以想像成另一個 Workstation，裡面的 VM_A 透過 vSS（類似 ESXi 內部的 VMnet11），經由 vmnic0 這個出口，連到外面的 VMnet11。

回顧前面，VMnet有三種：

- **VMnet0**：Bridged，橋接到 Win11 的實體網卡
- **VMnet1**：Host-only，只在本機內部
- **VMnet8**：NAT，透過 Win11 上網

## Lab 架構圖

![[VMware/assets/vswitch_lab_architecture.svg]]

### 資料從 VM 出去的路徑

以 VM_A 要連到 ad2016 為例：

1. **VM_A 的 vNIC**：資料從 VM_A 自己的網卡送出，來源 IP 是 VM_A 的 IP（綁在 vNIC 上）。
2. **VM port group**：vNIC 接在 vSwitch0 的 port group 上，這裡會套用該組的設定（例如 VLAN、Traffic Shaping）。
3. **vSwitch0（vSS）**：虛擬交換機判斷目的地。如果對方也在同一台 ESXi 的 vSS 上，就直接在內部轉送，不會出去。
4. **vmnic0（uplink）**：要連到外面時，從 vmnic0 這個出口送出。vmnic0 只負責轉送，本身不綁 IP。
5. **VMnet11**：對 ESXi 來說，這就是外面的實體交換機，資料在這裡被送到 ad2016（.101.10）。

ESXi 自己的服務（管理、iSCSI、vMotion）也走同一條路，只是起點從「VM_A 的 vNIC + port group」換成「**vmk0**（VMkernel port，ESXi 的管理 IP 綁在這裡）」。

### 英文縮寫對照

**虛擬化平台**

| 縮寫 | 英文全名 | 中文 / 說明 |
| --- | --- | --- |
| VM | Virtual Machine | 虛擬機器 |
| ESXi | Elastic Sky X integrated | VMware 的 Type 1 hypervisor，直接裝在硬體上 |
| VC | vCenter Server | 集中管理多台 ESXi 的管理平台 |
| vCSA | vCenter Server Appliance | 包裝成現成 VM 的 vCenter（Lab 用 6.5 版） |
| SSO | Single Sign-On | 單一登入（vsphere.local 是它的預設網域） |
| KVM | Kernel-based Virtual Machine | Linux 內建的虛擬化技術 |

**虛擬網路**

| 縮寫 | 英文全名 | 中文 / 說明 |
| --- | --- | --- |
| vSwitch | Virtual Switch | 虛擬交換機 |
| vSS | vSphere Standard Switch | 標準虛擬交換機，單台 ESXi 使用 |
| vDS | vSphere Distributed Switch | 分散式虛擬交換機，跨多台 ESXi 統一管理 |
| NIC | Network Interface Card | 網路卡 |
| vmnic | （VMware 命名） | ESXi 主機的實體網卡，當 vSwitch 的 uplink，不綁 IP |
| vNIC | Virtual NIC | VM 的虛擬網卡，VM 的 IP 綁在這裡 |
| PG | Port Group | 端口群組，給 VM 接的一組 port |
| vmk | VMkernel port | ESXi 自己服務用的介面（管理、iSCSI、vMotion），有 IP |
| OVS | Open vSwitch | 開源的虛擬交換機 |

**VLAN 相關**

| 縮寫 | 英文全名 | 中文 / 說明 |
| --- | --- | --- |
| VLAN | Virtual LAN | 虛擬區域網路，在 L2 切分網段 |
| VST | Virtual Switch Tagging | 在 vSwitch 的 port group 上設定 VLAN |
| EST | External Switch Tagging | 由外部實體交換機設定 VLAN |
| VGT | Virtual Guest Tagging | 由 VM 裡的作業系統自己設定 VLAN |

**儲存**

| 縮寫 | 英文全名 | 中文 / 說明 |
| --- | --- | --- |
| iSCSI | Internet Small Computer Systems Interface | 透過 IP 網路存取硬碟 |
| NFS | Network File System | 網路檔案系統，透過網路共享資料夾 |
| SAN | Storage Area Network | 儲存區域網路 |
| IP SAN | — | 走一般 IP 網路的 SAN（iSCSI 屬於這種） |
| FC SAN | Fibre Channel SAN | 走光纖通道的 SAN，要專用設備 |

**vSphere 進階功能**

| 縮寫 | 英文全名 | 中文 / 說明 |
| --- | --- | --- |
| vMotion | — | VM 不關機，線上搬移到另一台 ESXi |
| FT | Fault Tolerance | 容錯：兩台 ESXi 同步跑同一台 VM，一台壞了另一台立刻接手 |
| HA | High Availability | 高可用性：ESXi 當機時，VM 在另一台自動重開 |
| DRS | Distributed Resource Scheduler | 分散式資源排程：自動平衡各台 ESXi 的負載 |

**網路基礎**

| 縮寫 | 英文全名 | 中文 / 說明 |
| --- | --- | --- |
| OSI | Open Systems Interconnection | 開放式系統互聯（七層模型） |
| MAC | Media Access Control | 媒體存取控制位址，網卡的 L2 位址 |
| IP | Internet Protocol | 網際網路協定，L3 位址 |
| TCP | Transmission Control Protocol | 傳輸控制協定，L4 |
| TLS | Transport Layer Security | 傳輸層安全，負責加密 |
| HTTPS | HTTP Secure | 加密的網頁連線 |
| NAT | Network Address Translation | 網路位址轉換 |
| AD | Active Directory | 微軟的目錄服務，管理帳號與網域 |
| DNS | Domain Name System | 網域名稱系統，把名稱轉成 IP |
| AWS | Amazon Web Services | 亞馬遜的公有雲 |
| VPC | Virtual Private Cloud | 虛擬私有雲，在公有雲上切出自己的隔離網路 |

> [!warning]
> 最容易搞混：**vmnic vs. vNIC**（主機的出口、不綁 IP vs. VM 的網卡、有 IP）；**PG vs. vmk**（給 VM 接 vs. 給 ESXi 自己的服務用）。

## 上行連接埠（Uplink）與下行連接埠（Downlink）

- **上行連接埠（Uplink）**：往**更上層、更大的網路**連出去的連接埠，例如接到核心交換器或路由器。
- **下行連接埠（Downlink）**：往**終端設備**連下去的連接埠，例如接 Client 電腦、伺服器、ESXi 主機。

> [!tip]
> **上行、下行是相對的**，要看站在哪一台交換器的角度：
> - 從**實體交換器**看：ESXi 主機接在它的**下行**連接埠上
> - 從 ESXi 裡的 **vSwitch** 看：ESXi 的實體網卡（vmnic）是它的**上行鏈路**，往外連到實體交換器；VM 和 VMkernel 則接在 vSwitch 的另一端
> 所以同一條線，從實體交換器看是下行，從 vSwitch 看是上行。在 vCenter 裡看到「上行鏈路」，指的都是 **vmnic**。

## vSwitch 下游的兩種連線類型

> [!tip]
> 每台 ESXi 的 vSwitch（vSS）下游都有兩種連線類型：
> - **VMkernel port**：給 ESXi 自己的服務用（管理、vMotion、FT、iSCSI / NFS），有 IP。
> - **VM port group**：給 ESXi 裡面的 VM（例如 VM_A）接，本身沒有 IP，IP 在 VM 的 vNIC 上。
> 兩者的流量都從上游的 vmnic 出去。

![[VMware/assets/esxi_vmk_vnic_vmnic.svg]]

### 重點

- **白色大框就是 ESXi01**：vSwitch0、vmk0、vmnic0 都在 ESXi 裡面；VMnet11 在 ESXi 外面。
- **紫色 = 有 IP 的終端**：VM_A 的 vNIC 和 ESXi 的 vmk0 是同一類東西，差別只在一個屬於 VM、一個屬於 ESXi 自己。
- **白色 = VM port group**：只是插座，沒有 IP。建立或編輯 VM 時，「網路介面卡」下拉選單選的就是 port group。
- **青綠色 = vmnic0**：在 ESXi 的邊界上，是唯一的出口，沒有 IP。
- **vmk0 ≠ vmnic0**：vmk0 在下游（有 IP、產生資料），vmnic0 在上游（沒有 IP、只負責送出去）。
- 一般 Windows 的「實體網卡 + IP」是同一個東西；ESXi 把它拆成兩個：**IP 放在 vmk0，實體網卡變成 vmnic0 當出口**，中間用 vSwitch 連起來（講義 P4-5）。
- **在 vSphere Client 裡的位置**：ESXi01 → 設定 → 網路 → 虛擬交換器（看 vSwitch0 的結構）；VMkernel 介面卡（看 vmk0 和它的 IP）。

|  | VMkernel port（vmk0） | vNIC | vmnic0 |
| --- | --- | --- | --- |
| 是誰的 | ESXi 自己 | VM | ESXi 主機 |
| 實體 / 虛擬 | 虛擬 | 虛擬 | 實體網卡 |
| 有沒有 IP | **有** | **有** | **沒有** |
| vSwitch 哪一端 | 下游 | 下游 | 上游 |
| 角色 | 終端：收發資料 | 終端：收發資料 | 出口：只負責轉送 |

### 一台 ESXi 是否一定要有網管、iSCSI、vMotion？

- **網管（vmk0）：必備**，安裝 ESXi 時自動建立，沒有它就無法被管理。
- **iSCSI：看需求**，VM 檔案放在 iSCSI 儲存上才需要。
- **vMotion：看需求**，要做 vMotion、DRS、HA 才需要。
- 不一定要各用一台 vSS，同一個 vmk 也可以同時勾選多種服務。
- 我們的 Lab 之後要做 iSCSI（Ch5）、vMotion 與 HA（Ch8、Ch9），所以三種最後都會建立。

## 對應 OSI 七層

![[VMware/assets/vswitch_osi_layers.svg]]

- 青綠色是網路設備與位址，橘色是協定與服務。
- 這章的重點幾乎都在 **L2**：vSwitch 就是一台 Layer 2 交換機，VLAN（VST / EST / VGT）也在這層。
- 網卡同時跨 L1（實體訊號）和 L2（MAC 位址）。vmnic 不會出現在 L3，因為它不綁 IP。
- iSCSI 一般歸在 L5，但要靠 L4 的 TCP 和 L3 的 IP 才能找到 ad2016，所以 ESXi 連 iSCSI 必須用有 IP 的 VMkernel port。
- ESXi、Workstation、VM 這些「機器」本身不屬於某一層，它們自己就跑完整的七層。

## 實際操作：esxiv601 的四台 vSS

![[VMware/assets/esxiv601_four_vss_v2.svg]]

橘色是 VMkernel port 與 ESXi 服務，白色是 VM port group，青綠色是實體網卡；虛線框是白板上打 ✕ 的項目（推測這次先不建立，待確認）。

| vSS | 下游接什麼 | 上游（vmnic） | 用途 |
| --- | --- | --- | --- |
| vSS0 | vmk0（192.168.102.101）＋ port group「VM Network」（VCSA） | vmnic0 | 網管服務，安裝 ESXi 時預設建立 |
| vSS1 | port group「production」＋ port group「test」 | vmnic1～3（NIC Teaming） | 給 VM 用，正式與測試環境分組套用不同設定 |
| vSS2 | vmk1（IP .51） | vmnic4 | iSCSI 儲存 |
| vSS3 | vmk2（IP .61） | vmnic5 | vMotion |
- 每種重要服務各用一台 vSS 和各自的 vmnic，流量完全分開，但需要很多張實體網卡（這裡用到 6 張）。網卡不夠時，可以把多個 VMkernel port 放在同一台 vSS 上（P4-26 的混合型態）。
- **production / test port group**：把 VM 分成正式與測試兩組，分別套用 VLAN、Traffic Shaping、NIC Teaming 主備網卡等設定（P4-13、P4-14、P4-29）。只建 port group 而沒有設不同 VLAN ID 時，兩組 VM 還是在同一個網路裡。
- **vmk0 的 IP**：白板原本寫 .100 是筆誤，已確認應為 .101（ESXi 自己的 IP）。vmk0 綁的一定是 ESXi 自己的 IP，不會是 AD 的 IP（否則會 IP 衝突）。

---

## 實際操作步驟：建立 vSS1～vSS3（esxiv701 / esxiv702）

目標：把每台 ESXi 都做成上面架構圖的樣子。

### 事前準備

1. 在 Win11 瀏覽器開 `https://192.168.103.250/ui`，用**網域管理員**登入：administrator@vmlab103.local / **P@ssw0rdad2016b**
2. **功能表** → **主機和叢集** → 選 **esxiv701** → **設定** → **網路** → **虛擬交換器**
3. 會看到 **vSwitch0（vSS0）**已經存在，裡面有 **vmk0**（Management Network，ESXi 的管理 IP）和 port group **VM Network**，這是安裝 ESXi 時預設建立的，**不用新增**

> [!tip]
> 畫面上有兩個「新增網路」按鈕：
> - **右上角**：新增一台新的 vSwitch（vSS）
> - **中間偏下（vSwitch 旁邊）**：在**現有的** vSwitch 裡新增連接埠（port group 或 vmk）
> 兩個按鈕跳出的精靈其實一樣，差別只在第二頁預設選「新增」還是「現有」交換器。

> [!tip]
> 精靈第一頁的「**連線類型**」是問：**這次要在 vSwitch 的下游接什麼**。
> - **VMkernel 網路介面卡**：給 ESXi 自己用（管理、iSCSI、vMotion），要設 IP
> - **標準交換器的虛擬機器連接埠群組**：給 VM 用的 port group，不用設 IP
> - **實體網路介面卡**：只新增上行的 vmnic

---

### 第一步：新增 vSS1，建立 production 和 test 兩個 port group

**1-1 建立 vSS1 和 production**

1. 按**右上角**的「新增網路」
2. 第 1 頁：連線類型 → **標準交換器的虛擬機器連接埠群組**
3. 第 2 頁：選 **新增標準交換器**
4. 第 3 頁：按 **＋**，把 **vmnic1、vmnic2、vmnic3** 加進來（先全部放在**作用中**）
5. 第 4 頁：網路標籤 → **production**（名稱可以自己取，好懂就好）
6. **完成**，會產生 **vSwitch1**

**1-2 在 vSS1 裡新增 test**

1. 按 vSwitch1 旁邊**中間偏下**的「新增網路」
2. 第 1 頁：連線類型 → **標準交換器的虛擬機器連接埠群組**
3. 第 2 頁：選 **選取現有標準交換器** → **vSwitch1**
4. 第 3 頁：網路標籤 → **test**
5. **完成**

**1-3 幫 production、test 分別設定 NIC Teaming**

> [!tip]
> **NIC Teaming（網卡整併）**：把多張實體網卡（vmnic）綁成一組，一起替同一台 vSwitch 傳資料。
> 好處是**頻寬變大**（流量可以分散到多張網卡），也**更可靠**（一張壞了，其他張自動接手）。
> vSS1 有 vmnic1～3 三張，就是一組 NIC Teaming。

多個 port group 共用同一組 NIC Teaming 時，可以**分別設定**每個 port group 要用哪幾張網卡，讓不同用途的流量**走不同網卡、互不搶頻寬**，同時又保留備援。每張網卡有三種狀態：

| 狀態 | 意思 |
| --- | --- |
| **作用中** | 平常就用這張網卡傳資料 |
| **待命** | 平常不用，作用中的網卡**壞掉時才接手** |
| **未使用** | 這個 port group **完全不會用**這張網卡，就算其他張壞了也不會用 |

這次的設定：

| port group | vmnic1 | vmnic2 | vmnic3 |
| --- | --- | --- | --- |
| **production** | 作用中 | 作用中 | 待命 |
| **test** | 未使用 | 待命 | 作用中 |

> 💡 production 是正式環境，給兩張作用中、頻寬比較大；test 只是測試，頻寬不用那麼大，用一張就好，平常用不到的網卡就設成未使用。

**設定方式**：

1. 在 vSwitch1 的 **production** 上點「**…**」→ **編輯設定**
2. 左邊選 **整併和容錯移轉**
3. 容錯移轉順序勾選 **覆寫**，再用上下箭頭把 vmnic 移到「作用中 / 待命 / 未使用」
4. **test** 照同樣方式設定

> 💡 精靈第 3 頁設定的是**整台 vSwitch1** 的網卡；每個 port group 要不一樣，要在建立後各自「**覆寫**」。

---

### 第二步：新增 vSS2，建立 vmk1 連接 iSCSI

1. 按**右上角**的「新增網路」
2. 第 1 頁：連線類型 → **VMkernel 網路介面卡**
3. 第 2 頁：選 **新增標準交換器**
4. 第 3 頁：按 **＋**，把 **vmnic4** 加進來
5. 第 4 頁：網路標籤 → **To iSCSI**；已啟用的服務**不用勾**
    
    > 💡 這裡沒有 iSCSI 的選項是正常的。iSCSI 是在之後設定儲存介面卡時，再把這個 vmk 綁上去（Ch5）。
6. 第 5 頁：IPv4 設定 → 使用靜態 IPv4 設定
    - **IPv4 位址**：192.168.103.51
    - **子網路遮罩**：255.255.255.0
7. **完成**，會產生 **vSwitch2** 和 **vmk1**

---

### 第三步：新增 vSS3，建立 vmk2 連接 vMotion

1. 按**右上角**的「新增網路」
2. 第 1 頁：連線類型 → **VMkernel 網路介面卡**
3. 第 2 頁：選 **新增標準交換器**
4. 第 3 頁：按 **＋**，把 **vmnic5** 加進來
5. 第 4 頁：網路標籤 → **To vMotion**；已啟用的服務勾選 **vMotion**
    
    > 💡 vMotion 是 ESXi 內建的功能，不用另外安裝，但要有一個**勾了 vMotion 服務的 VMkernel 連接埠**，兩台 ESXi 才能透過它互相搬移 VM。沒勾的話，這個 vmk 不會被拿來跑 vMotion。
6. 第 5 頁：IPv4 設定 → 使用靜態 IPv4 設定
    - **IPv4 位址**：192.168.103.61
    - **子網路遮罩**：255.255.255.0
7. **完成**，會產生 **vSwitch3** 和 **vmk2**

---

### 第四步：esxiv702 照同樣步驟做一次

| 項目 | esxiv701 | esxiv702 |
| --- | --- | --- |
| vSS0 / vmk0（管理） | 192.168.103.101（預設） | 192.168.103.102（預設） |
| vSS1（production / test） | vmnic1～3 | vmnic1～3 |
| vSS2 / vmk1（iSCSI） | 192.168.103.51 | **192.168.103.52** |
| vSS3 / vmk2（vMotion） | 192.168.103.61 | **192.168.103.62** |

> 💡 兩台的 **port group 名稱要一模一樣**（production、test），之後 VM 用 vMotion 搬到另一台時，才找得到同名的網路接上去。
