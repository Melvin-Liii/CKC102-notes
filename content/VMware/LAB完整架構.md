---
title: "LAB完整架構"
date: 2026-12-30
tags: [學習筆記, VMware]
---

## Lab 完整架構圖（vmlab102：esxiv601 / esxiv602 / vcv6 / ad2016b）

![[VMware/assets/lab_architecture_v6.svg]]

每台 ESXi 把管理、VM、iSCSI、vMotion 拆成四台 vSS；iSCSI 由軟體 HBA（vmhba6x）綁定 vmk1，經 vmnic4 連到 ad2016b 上的 StarWind，取得共享的 LUN

### 手機版：分區放大圖

![[VMware/assets/lab_architecture_mobile.svg]]

同一張架構圖切成四塊直排：① esxiv601 ② esxiv602 ③ ad2016b ④ vcv6。手機上點圖片可以再放大

| 顏色 | 代表 | 圖上有誰 |
| --- | --- | --- |
| 藍色 | 管理流量 | vmk0、vSS0、vcv6 |
| 灰色 | VM 流量／一般物件 | VM、production / test、vmhba0、AD DS、DNS |
| 橘色 | iSCSI 流量 | vmhba6x、vmk1、vSS2、StarWind |
| 紫色 | vMotion 流量 | vmk2、vSS3 |
| 青綠色 | 網卡、虛擬網路 | vmnic0～5、VMnet12、Win11 網卡 |
| 褐色 | 儲存（放資料的地方） | datastore1、NETDISK（netstore）、LUN |
| 虛線框 | 服務或概念，不是實體裝置 | vMotion 服務 ✓、NIC Teaming |

> [!tip]
> 圖上的 **NETDISK** 是代稱：ESXi 那邊的 Datastore 在我的環境實際叫 **netstore**；ad2016b 那邊是 StarWind 建立的 LUN（.img 檔）。兩邊是**同一顆硬碟**：資料實際存在 ad2016b，ESXi 只是透過 iSCSI 掛載過來使用。

---

## 一、整體：Workstation 裡有哪些機器

| 機器 | 角色 | IP |
| --- | --- | --- |
| ad2016b | AD 網域控制站（vmlab102.local）＋ DNS ＋ StarWind iSCSI Target | 192.168.102.100 |
| esxiv601 | ESXi 6.7 主機，跑 VM_A（vm01） | 192.168.102.101 |
| esxiv602 | ESXi 6.7 主機，跑 VM_B、VM_C（vm02） | 192.168.102.102 |
| vcv6 | vCenter Server 6.7，集中管理兩台 ESXi | 192.168.102.250 |
| Win11（VMnet12 網卡） | 讓我用瀏覽器連進 Lab | 192.168.102.1 |
- 全部接在 **VMnet12**（Workstation 自訂的虛擬網路，192.168.102.0/24），對 ESXi 來說它就是「外部實體交換器」。
- ad2016b、vcv6 是一般 Windows VM：網卡＋IP 直接設在 Ethernet0 上，只有一層。
- ESXi 要把網卡分給自己的服務和裡面的 VM，所以拆成三層：vmk / port group → vSS → vmnic。

---

## 二、ESXi 裡每一格在幹嘛、怎麼來的

### 儲存（上半部）

| 格子 | 是什麼／負責什麼 | 怎麼來的 |
| --- | --- | --- |
| VM_A（vm01） | 跑在 ESXi 上的虛擬機。CPU、記憶體用 ESXi 的；檔案（.vmx、.vmdk）放在 Datastore | 手動：vCenter 新增虛擬機器 |
| datastore1 | 本機 Datastore（VMFS），只有這台 ESXi 看得到；放在這的 VM 不能 vMotion / HA | 自動：安裝 ESXi 時，40GB 硬碟扣掉系統分割區後，剩下空間自動格式化 |
| NETDISK（netstore） | 共享 Datastore，601、602 都看得到；ad2016b 那顆 LUN 掛載過來的樣子，像網路磁碟機 | 手動：新增資料存放區 → 選 StarWind 的 LUN → 格式化 VMFS → 命名 |
| vMotion 服務 ✓ | 不是裝置，是 vmk2 上勾選的功能開關 | 手動：建立 vmk2 時勾選 vMotion |
| vmhba0 | 本機硬碟控制器（VMkernel Host Bus Adapter），讓 ESXi 讀寫自己的 40GB 硬碟 | 自動：Workstation 建 ESXi VM 時附帶的虛擬 SCSI/SATA 控制器，ESXi 開機偵測後命名 |
| vmhba6x | 軟體 HBA（Software iSCSI）：把讀寫硬碟的 SCSI 指令打包成 iSCSI 封包，經 vmk1 送到 ad2016b | 手動：儲存區介面卡 → 新增軟體 iSCSI 介面卡 |
| 連接埠繫結（橘色虛線） | 指定軟體 HBA 只走 vmk1，iSCSI 流量不跟管理流量搶線 | 手動：軟體 HBA → 網路連接埠繫結 → 加入 vmk1 |
- 兩條儲存線結構一樣：**檔案 → 被當成一顆硬碟 → 經 vmhba 接到 ESXi → 格式化成 Datastore**。
- 本機：Win11 上的 esxiv601.vmdk → vmhba0 → datastore1。
- 共享：ad2016b 上的 .img（LUN）→ vmhba6x → netstore。

### 網路（下半部）

| 格子 | 是什麼／負責什麼 | 怎麼來的 |
| --- | --- | --- |
| vSS0 | 管理用的軟體交換器 | 自動：安裝 ESXi 時建立 |
| vmk0（.102.101） | ESXi 的管理 IP（代表號）：vCenter 管理、瀏覽器登入、上傳檔案、HA 心跳 | 自動：安裝後在 DCUI 的 Configure Management Network 設定 IP |
| VM Network | 預設 port group，給 VM 接；VCSA 若裝在 ESXi 裡就接這（這套沒用到，標 ✕） | 自動：安裝 ESXi 時建立 |
| vSS1 | 給 VM 用的軟體交換器 | 手動：新增網路 → 虛擬機器連接埠群組 → 新增標準交換器 |
| production / test | port group（無 IP）：VM 的網卡插在這裡；各自設定走哪幾張 vmnic（作用中／待命／未使用） | 手動：production 建 vSS1 時一起建，test 用「選取現有標準交換器」加入 |
| vSS2 | iSCSI 專用的軟體交換器 | 手動：新增網路 → VMkernel 介面卡 → 新增標準交換器 |
| vmk1（.102.51） | ESXi 給 iSCSI 用的 IP，服務不用勾（靠連接埠繫結綁上去） | 手動：同上，網路標籤 To iSCSI |
| vSS3 | vMotion 專用的軟體交換器 | 手動：新增網路 → VMkernel 介面卡 → 新增標準交換器 |
| vmk2（.102.61） | ESXi 給 vMotion 用的 IP，要勾 vMotion 服務 | 手動：同上，網路標籤 To vMotion |
| vmnic0～5 | ESXi 的實體網卡，vSS 的出口（上行鏈路），不綁 IP | 自動：Workstation 建 ESXi VM 時加的 6 張網卡（都接 VMnet12） |
| NIC Teaming | vmnic1～3 綁成一組：頻寬大、一張壞了其他接手 | 手動：建 vSS1 時加入三張 vmnic，再到 port group 覆寫容錯移轉順序 |

> [!tip]
> **port group vs VMkernel（vmk）**：port group 是給 VM 的插座，沒有 IP（IP 在 VM 自己的網卡上，例如 vm02 在 ifcfg-eth0 設 .12）；vmk 是 ESXi 自己用的網路卡，有 IP、要勾服務。兩種可以放在同一台 vSS（例如 vSS0）。兩台 ESXi 的 port group 名稱要一模一樣，vMotion 才搬得過去。

### 在 Workstation 建 ESXi 時就決定的東西

| Workstation 設定 | 在 ESXi 裡變成 |
| --- | --- |
| 硬碟 40GB | 本機硬碟 → vmhba0 → datastore1 |
| 網路卡 6 張（VMnet12） | vmnic0～vmnic5 |
| 記憶體 4GB | 能分給 VM 的記憶體 |
| 處理器 2 顆＋勾 VT-x | 能分給 VM 的 CPU；沒勾 VT-x 裡面的 VM 開不了 64 位元系統 |

---

## 三、ad2016b 裡每一格

| 格子 | 是什麼／負責什麼 | 怎麼來的 |
| --- | --- | --- |
| AD DS | 網域控制站，管理 vmlab102.local 的帳號和電腦、登入驗證 | 手動：新增角色 → 升級為網域控制站 |
| DNS | 名稱 ↔ IP（A／PTR 紀錄），上傳 ISO 時連 esxiv602.vmlab102.local 就靠它 | 升級網域控制站時一起安裝；反向區域和其他主機紀錄手動建立 |
| 網卡（.102.100） | iSCSI 封包進出的門 | Workstation 建 VM 時的網卡，IP 手動設定 |
| StarWind | iSCSI Target 服務：把 .img 包裝成 LUN、聽 TCP 3260、用 IQN 認證、把 SCSI 指令轉成實際讀寫 | 手動：在 ad2016b 安裝 StarWind 並設定 Target |
| LUN | 分享給 ESXi 看到的那顆硬碟（Logical Unit Number）；課堂有 LUN0、LUN1 兩顆 | 手動：在 StarWind 建立虛擬磁碟 |
| NETDISK.img | ad2016b 硬碟裡的一個大檔案，資料最後真的寫在這 | StarWind 建立虛擬磁碟時產生 |
- 灰色的 AD DS、DNS 不在 iSCSI 那條線上，但整個 Lab 都靠它們（登入、名稱解析）。
- 開機順序要先開 ad2016b：它一關，netstore 在兩台 ESXi 上都會變成無法存取。

---

## 四、vcv6 裡每一格

| 格子 | 是什麼／負責什麼 | 怎麼來的 |
| --- | --- | --- |
| vcv6（.102.250） | 一台 Win2016，上面裝 vCenter Server for Windows | 手動：建 Win2016 VM → 設 IP／DNS → 加入網域 → 安裝 vCenter |
| vcv6.vmlab102.local | vCenter 在清單的最上層物件 | 安裝精靈第 2 頁填的系統名稱（FQDN） |
| dc（資料中心） | 邏輯資料夾，把主機、VM 分組，不是真的機房 | 手動：右鍵 → 新增資料中心 |
| esxiv601 / esxiv602 | 被管理的兩台 ESXi | 手動：dc 右鍵 → 新增主機 → FQDN、root 帳密、接受憑證、評估模式、鎖定模式停用 |
| SSO 網域：vsphere.local | vCenter 自己的帳號系統，預設管理員 administrator@vsphere.local | 安裝精靈第 3 頁建立 |
| 身分識別來源：vmlab102.local | 讓 AD 帳號也能登入 vCenter | 手動：SSO → 組態 → 身分識別來源 → AD（整合式 Windows 驗證）→ 使用機器帳戶；再給權限、加入 SSO Administrators 群組 |
- vCenter 透過每台 ESXi 的 vmk0（管理網路）管理主機。
- 這套 vCenter 獨立放在 Workstation（省記憶體、ESXi 關機不影響 vCenter）；103 那套的 VCSA 則放在 esxiv701 裡、接 VM Network（較接近真實機房，但很吃記憶體）。

---

## 五、流量怎麼走

| 流量 | 路徑 | 用來做什麼 |
| --- | --- | --- |
| 管理 | vmk0 → vSS0 → vmnic0 → VMnet12 → vcv6／Win11 | vCenter 管 ESXi、瀏覽器登入、上傳檔案 |
| VM | VM 的網卡 → production／test → vSS1 → vmnic1～3 → VMnet12 | VM 對外連線（例如 vm02 ping AD） |
| iSCSI | netstore → vmhba6x → vmk1 → vSS2 → vmnic4 → VMnet12 → ad2016b 網卡 → StarWind → LUN → .img | 讀寫放在共享儲存上的 VM 檔案 |
| vMotion | 601 vmk2 → vSS3 → vmnic5 → VMnet12 → 602 vmnic5 → vSS3 → vmk2 | VM 不關機搬到另一台時，傳記憶體內容 |

例：vm01 在自己硬碟存一個檔案

```
vm01 寫入自己的虛擬硬碟（.vmdk）
→ .vmdk 放在 netstore 上
→ vmhba6x（軟體 HBA）打包成 iSCSI，交給 vmk1
→ vSS2 → vmnic4 → VMnet12
→ ad2016b 的 StarWind → 寫進 .img 檔
```

例：上傳 ISO 到 netstore（會先經過管理網路，再走 iSCSI）

```
Win11 瀏覽器 → HTTPS（管理網路）→ esxiv602 的 vmk0
→ esxiv602 透過軟體 HBA → vmk1 → vmnic4（iSCSI）
→ ad2016b 的 StarWind → LUN（netstore）
```

> [!tip]
> Lab 裡四條線最後都接到同一個 VMnet12，所以其實是同一個網段，只是在 ESXi 裡面先拆開。實務上 iSCSI 和 vMotion 會再用不同的 VLAN 或實體交換器隔開。

---

## 六、IP 與名稱對照

| 項目 | esxiv601 | esxiv602 |
| --- | --- | --- |
| vmk0（管理） | 192.168.102.101 | 192.168.102.102 |
| vmk1（iSCSI，綁軟體 HBA） | 192.168.102.51 | 192.168.102.52 |
| vmk2（vMotion） | 192.168.102.61 | 192.168.102.62 |
| port group（兩台名稱一樣） | VM Network、production、test | VM Network、production、test |
| 本機 Datastore | datastore1 | datastore1 (1)（vCenter 自動加 (1) 區分） |

| 其他機器／VM | IP | 名稱 |
| --- | --- | --- |
| ad2016b | 192.168.102.100 | 網域 vmlab102.local，StarWind Target |
| vcv6 | 192.168.102.250 | vcv6.vmlab102.local |
| Win11 VMnet12 網卡 | 192.168.102.1 | — |
| vm01（在 601） | 192.168.102.11 | vm01.vmlab102.local |
| vm02（在 602） | 192.168.102.12 | vm02.vmlab102.local |
| VM 的閘道／DNS | 閘道 192.168.102.1、DNS 192.168.102.100 | Search Domain：vmlab102.local |

> [!warning]
> ad2016b（.100）、vcv6（.250）、Win11（.1）和 VMnet12 是依 103 那套的規則（.100／.250／.1、VMnet13）推算，請對照老師給的設定。vCenter 標 6.7，因為 ESXi 是 6.7，vCenter 版本不能比 ESXi 舊。
