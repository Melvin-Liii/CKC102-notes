---
title: "vCenter(Version6.X)"
date: 2026-12-30
tags: [學習筆記, VMware, 基礎架設]
---

# 建立 vCenter 主機（vcv7）

## 一、建立 Win2016 虛擬機

1. VMware 主頁按 **Create a New Virtual Machine** → 選 **Typical**
2. **Installer disc image file (iso)** → Browse 找到 Windows Server 2016 的 iso 檔
    - 找到後下方會顯示「**Windows Server 2016 detected**」
3. 下一頁
    - **Version of Windows**：**Windows Server 2016 Standard**
    - **Full name**：**vcv7**
4. 下一頁
    - **Virtual machine name**：**vcv7**（要跟 DNS 的 A 紀錄名稱一致）
5. 下一頁
    - **Maximum disk size**：**300 GB**
    - 勾選 **Store virtual disk as a single file**
6. 下一頁出現總覽，點 **Customize Hardware**
    - **Memory**：**10 GB**
    - **Processors**：**2**，Number of cores per processor：**1**，**不勾** Virtualize Intel VT-x/EPT（vCenter 不需要巢狀虛擬化）
    - **Network Adapter**：選 **Custom → VMnet13**
    - **移除 USB Controller、Sound Card**：用不到，移除可以減少不必要的虛擬裝置
7. 檢查無誤後按 **Finish**

---

## 二、Win2016 環境設定（伺服器管理員 → 本機伺服器）

1. **關閉防火牆**（公用、私人）
2. **設定網路**：本機伺服器 → 點 Ethernet0 → 對 Ethernet0 右鍵 → 內容
    - 取消勾選 **IPv6**
    - 點兩下 **IPv4** → 選「使用下列的 IP 位址」：
        - **IP 位址**：192.168.103.250
        - **子網路遮罩**：255.255.255.0
        - **預設閘道**：留空
        - **慣用 DNS 伺服器**：192.168.103.100（指向 AD）
    
    > 改成手動設定 IP 就等於不用 DHCP 了，不用另外關。
    
    > 💡 **DNS 一定要指向 AD**，之後加入網域時，vcv7 要靠 AD 的 DNS 才找得到網域控制站。
3. **關閉 Windows Defender**
4. **時區改成台北（UTC+08:00）**
    
    > 💡 VMware Tools 可以同步 VM 和本機的時間，也能直接從本機複製貼上檔案到 VM。加入網域時，跟 AD 的時間差太大會失敗。
5. **電腦名稱改成 vcv7**：本機伺服器 → 點電腦名稱 → 按「**變更**」→ 輸入 vcv7，成員隸屬保持「**工作群組**」→ 確定後**重新開機**
    
    > 💡 電腦名稱要在**加入網域之前**改好。

> ⚠️ 關閉防火牆和 Defender 只適合 Lab 環境。

---

## 三、設定本機 Administrator 密碼

1. 本機伺服器 → 工具 → **電腦管理** → 本機使用者和群組 → 使用者 → 對 **Administrator** 右鍵 → **設定密碼** → 跳出提醒按繼續
2. 密碼：**P@ssw0rdvcv7**（P@ssw0rd＋主機名稱）
3. 設定開機要輸入密碼才能登入：以系統管理員身分開 cmd，輸入 `netplwiz`（或 `control userpasswords2`，兩個是同一個視窗）→ 勾選「**必須輸入使用者名稱和密碼，才能使用這台電腦**」
4. 重新以 **Administrator** 登入

---

# 將主機加入客戶網域（AD 網域 vmlab103.local）

**先看目前狀態**：回到 ad2016b → 伺服器管理員 → 工具 → **Active Directory 使用者和電腦** → **vmlab103.local** → **Computers**，現在裡面是空的。接下來要把另外 3 台（vcv7、esxiv701、esxiv702）加進來。

> 💡 **加入網域實際做了什麼？**

> 1. 在 AD 裡建立這台電腦的**電腦帳號**（就是 Computers 裡看到的那筆）

> 2. 建立電腦和網域控制站之間的**信任關係**，之後彼此溝通都會互相確認身分

> 3. **登入驗證改由 AD 負責**，可以用網域帳號（例如 `VMLAB103\Administrator`）登入

## A. 將 vcv7 的 Win2016 加入客戶網域

> 💡 這個步驟加入客戶網域的，**只有 vcv7 上的 Windows Server 2016**。之後裝在上面的 vCenter 軟體會自己建一個預設的 SSO 網域（vsphere.local），跟客戶網域是分開的，要另外設定才會連起來。

### Step 1：在 vcv7 上確認網路和 DNS 都通

開 cmd：

1. `ping 192.168.103.100` → 確認連得到 AD
2. `nslookup` → 依序輸入四台的 **FQDN**（例如 ad2016b.vmlab103.local）和 **IP**，確認正反向都查得到

### Step 2：把 vcv7 的 Win2016 加入客戶網域（vmlab103.local）

1. 伺服器管理員 → 本機伺服器 → 點電腦名稱旁的「**工作群組**」→ **變更**
2. 成員隸屬選「**網域**」，輸入 **vmlab103.local** → 確定
    
    > 💡 偶爾第一次會因為連線還沒穩定而跳出錯誤，再按一次確定通常就會成功。**如果一直失敗**，要回去檢查：DNS 有沒有指向 192.168.103.100、Step 1 的 nslookup 能不能查到 ad2016b、兩台時間差多少。
3. 跳出輸入帳號密碼的視窗，輸入**有權限把電腦加入網域的帳號**（網域管理員）：
    - 使用者名稱：**Administrator**（也可以寫成 `VMLAB103\Administrator`）
    - 密碼：**P@ssw0rdad2016b**
    
    > 💡 加入網域需要**網域管理員授權**，所以要輸入 AD 的網域管理員帳號密碼，證明你有權限把這台電腦加進網域。
4. 跳出「**歡迎使用 vmlab103.local 網域**」→ 重新開機

### Step 3：用網域帳號登入

重開機後，在登入畫面點「**其他使用者**」，下方會顯示「登入到：VMLAB103」，代表已經成功加入網域：

- 使用者名稱：`VMLAB103\Administrator`
- 密碼：**P@ssw0rdad2016b**

> 💡 這組是**網域管理員**的帳號密碼（就是 ad2016b 原本的 Administrator，升級成網域控制站後變成網域管理員）。

> 💡 如果要改用 vcv7 自己的本機帳號登入，使用者名稱輸入 `.\Administrator`，密碼是 P@ssw0rdvcv7。

### Step 4：回 AD 確認

回到 ad2016b → Active Directory 使用者和電腦 → vmlab103.local → **Computers**，就會看到 **VCV7**（沒出現的話按 F5 重新整理）。

---

## B. 將 ESXi 加入網域

ESXi 沒有桌面，要從 **Win11 的瀏覽器**連到 ESXi 的網頁管理介面（**ESXi Host Client**）來操作，不用另外安裝程式。

### Step 1：設定 Win11 連到 Lab 網路的網卡

Win11 是透過 **VMware Network Adapter VMnet13** 這張網卡接上 Lab 網路的（前置作業勾選「Connect a host virtual adapter」時建立的那張）。

Win11 控制台 → 網路和網際網路 → 網路和共用中心 → 變更介面卡設定 → 對 **VMware Network Adapter VMnet13** 右鍵 → 內容 → 點兩下 **IPv4**：

- **IP 位址**：192.168.103.1（Win11 這張網卡自己的 IP）
- **子網路遮罩**：255.255.255.0
- **慣用 DNS 伺服器**：192.168.103.100（指向 AD）

> 💡 DNS 指向 AD 之後，Win11 也可以用名稱（例如 esxiv701.vmlab103.local）連到 Lab 裡的機器。

### Step 2：確認連線

在 Win11 開 cmd，`ping 192.168.103.101` 和 `ping 192.168.103.102`，確認都通。

### Step 3：用瀏覽器登入 ESXi Host Client

|  | esxiv701 | esxiv702 |
| --- | --- | --- |
| 網址 | `https://192.168.103.101/ui` | `https://192.168.103.102/ui` |
| 使用者名稱 | root | root |
| 密碼 | P@ssw0rdesxiv701 | P@ssw0rdesxiv702 |

> 💡 第一次連線瀏覽器會顯示「**你的連線不是私人連線**」，因為 ESXi 用的是自己簽發的憑證。按「**進階**」→「**繼續前往**」即可。

### Step 4：把 ESXi 加入客戶網域

1. Host Client 左側選 **管理（Manage）** → **安全性與使用者（Security & users）** → **驗證（Authentication）** → **加入網域（Join domain）**
2. 填入：
    - **網域名稱**：vmlab103.local
    - **使用者名稱**：Administrator（網域管理員）
    - **密碼**：P@ssw0rdad2016b
3. 確認是否加入成功（兩種方法擇一）：
    - 下方「**最近的工作**」裡，Join Domain 顯示「**已成功**」
    - 回到 ad2016b → Active Directory 使用者和電腦 → vmlab103.local → **Computers**，會看到 **ESXIV701**（沒出現的話按 F5 重新整理）
4. 兩台 ESXi 都要做一次（esxiv702 一樣步驟）

> 💡 完成後，Computers 裡應該有 **3 台**：VCV7、ESXIV701、ESXIV702。

> 💡 如果加入失敗，先檢查：ESXi 的 DNS 是否指向 192.168.103.100、ESXi 和 AD 的時間差是否太大。

---

# 安裝 vCenter Server（在 vcv7 上）

## 一、把安裝檔放進 vcv7

1. 把 vCenter 安裝 iso 檔（VMware-VIM-all-….iso）從 Win11 **直接拖曳**到 vcv7 的桌面（VMware Tools 提供的拖曳功能）
2. 在 vcv7 裡對 iso 檔按右鍵 → **掛接** → 系統會把它掛成一台虛擬光碟機
3. 打開光碟機，執行 **autorun.exe** → 選 **vCenter Server for Windows** → **安裝**

> 💡 另一種做法：不用拖曳複製，直接在 VMware 的 VM 設定 → **CD/DVD** → 選 **Use ISO image file** 指到 Win11 上的 iso 檔，並勾選 Connected。iso 檔通常有好幾 GB，這樣比較快，也不佔 vcv7 的硬碟空間。

---

## 二、安裝精靈

### 第 1 頁：部署類型 → 選「內嵌式部署」

vCenter 由兩大部分組成：

- **vCenter Server**：管理 ESXi 的主程式
- **Platform Services Controller（PSC）**：一包基礎服務，包含 **Single Sign-On（SSO，負責登入驗證）**、授權服務、憑證服務等

|  | 內嵌式部署 | 外部部署 |
| --- | --- | --- |
| 架構 | vCenter Server 和 PSC **裝在同一台** | PSC **另外裝一台**，vCenter Server 再去連它 |
| 適用 | 一般環境、Lab | 以前用在多台 vCenter 共用同一個 PSC |

> 💡 外部部署架構較複雜、要多維護一台機器，PSC 那台壞了所有 vCenter 都會受影響。後來內嵌式也能做到多台 vCenter 互連，VMware 從 **vSphere 7 起取消了外部部署**，現在基本上都用內嵌式。

### 第 2 頁：系統名稱 → vcv7.vmlab103.local

> 💡 這裡要填這台的 **FQDN**，必須跟 DNS 裡的 A 紀錄**完全一樣**。名稱對不上的話，安裝可能失敗，或之後憑證出問題、連不上。

### 第 3 頁：建立 Single Sign-On 網域

- **網域名稱**：**vsphere.local**（預設值，不要改）
- **使用者名稱**：administrator（預設）
- **密碼**：**P@ssw0rdsso**
- **站台名稱**：保持預設

> 💡 這裡建立的就是 vSphere 的**預設網域（SSO 網域）**，之後登入 vCenter 的管理員帳號就是 **administrator@vsphere.local**。

> 💡 SSO 網域名稱**不能跟 AD 網域（vmlab103.local）一樣**，所以保持 vsphere.local。

### 第 4 頁：vCenter Server 服務帳戶 → 選「指定使用者服務帳戶」

- **帳號**：`VMLAB103\Administrator`
- **密碼**：P@ssw0rdad2016b

> 💡 這一頁設定的是「**vCenter 的背景服務要用哪個帳號來執行**」。選網域管理員，是讓 vCenter 的服務能用網域身分存取網域裡的資源。

**⚠️ 按下一步會跳出錯誤：「沒有以服務方式登入的權限」**

原因：Windows 規定，帳號要有「**以服務方式登入**」的權限才能拿來執行背景服務，網域管理員預設沒有這個權限。

**解決方法：**

1. 在 vcv7 搜尋 `gpedit.msc`，打開**本機群組原則編輯器**
2. **電腦設定** → **Windows 設定** → **安全性設定** → **本機原則** → **使用者權限指派** → 點兩下「**以服務方式登入**」
3. **新增使用者或群組** → 物件名稱輸入 **administrator** → 按**檢查名稱**
4. 選 **Administrator**（**沒有 s** 的那個，位置在網域的 **Users** 資料夾）→ 確定
    
    > 💡 有 s 的 Administrators 是**群組**，沒有 s 的是**網域管理員帳號**本身，要選帳號。
5. 回到安裝精靈第 4 頁，再按一次**下一步**

### 第 5 頁：資料庫設定 → 選「使用內嵌式資料庫」

> 💡 內嵌式資料庫是 vCenter 自帶的 PostgreSQL，不用另外架資料庫伺服器，Lab 用這個就夠了。

### 後續頁面

- **連接埠設定**：保持預設
- **目的地目錄**：保持預設
- **客戶經驗改進計畫（CEIP）**：可以取消勾選
- **準備安裝**：確認設定都沒問題 → **安裝**

> 💡 安裝要跑一段時間（通常 20～40 分鐘），中間不要關機或讓 VM 休眠。

---

## 三、目前的網域關係（客戶網域 vs. SSO 預設網域）

![[VMware/assets/vmware_domains_vmnet13.svg]]

- **客戶網域 vmlab103.local**：ad2016b 是網域控制站，esxiv701、esxiv702，以及 vcv7 上的 **Windows Server 2016** 都已加入
- **SSO 預設網域 vsphere.local**：vCenter 安裝時自己建立的，管理員是 administrator@vsphere.local，**目前跟客戶網域還沒連結**
- 四台 VM 都接在 **VMnet13 虛擬交換器**上；Win11 透過 **VMnet13 虛擬網卡**（192.168.103.1）接上同一台交換器，所以能用瀏覽器連 ESXi 和 vCenter
- 下一步：完成圖中左上角三個步驟，讓網域帳號也能登入 vCenter

---

## 四、安裝完成後：登入 vCenter

目前 vCenter 的 SSO 預設只認得自己的帳號，不知道 AD 裡有哪些帳號。

> 💡 這時候只能用 **SSO 網域的帳號**（administrator@vsphere.local）登入，AD 的網域帳號（`VMLAB103\Administrator`）還不能登入。

要讓網域帳號也能登入和管理 vCenter，需要完成以下三個步驟：

1. **新增身分識別來源**：把客戶網域（vmlab103.local）加進 SSO，讓有人用網域帳號登入時，SSO 可以到 AD 去驗證帳號密碼。
    
    > 這一步只是讓 vCenter「認得」網域帳號，這些帳號還**沒有權限**。
2. **給 VC 系統管理員角色**：讓網域管理員可以管理 vCenter 裡的 ESXi、VM 等資源。
3. **加入 SSO 管理員群組**：讓網域管理員也能管理 SSO 本身，例如身分識別來源、使用者。

---

# 讓網域帳號可以登入和管理 vCenter

## 第一步：新增身分識別來源

1. 在 Win11 的瀏覽器輸入 `https://vcv7.vmlab103.local/ui`（或 `https://192.168.103.250/ui`），以**預設網域（SSO）**帳號登入：
    - 使用者名稱：administrator@vsphere.local
    - 密碼：**P@ssw0rdsso**
2. **功能表** → **系統管理** → **Single Sign On** → **組態** → **身分識別來源** → **新增**
3. 身分識別來源類型：**Active Directory（整合式 Windows 驗證）**
4. 網域名稱：**vmlab103.local**
5. 選 **使用機器帳戶** → **完成**

> 💡 「使用機器帳戶」是用 **vcv7 這台電腦在 AD 裡的電腦帳號**去跟 AD 溝通。這就是為什麼前面要先把 vcv7 的 Win2016 加入客戶網域，沒加入的話這一步會失敗。

> 💡 這一步只是讓 vCenter「認得」網域帳號，這些帳號還**沒有權限**。

## 第二步：給網域管理員 VC 系統管理員角色

> 讓 `VMLAB103\Administrator` 可以管理 vCenter 裡的 ESXi、VM 等資源。
1. （一樣以 administrator@vsphere.local 登入）**功能表** → **主機和叢集**
2. 左側點選最上層的 **vcv7.vmlab103.local**（vCenter 本身）→ 右側 **權限** 分頁 → 按 **＋**
3. 使用者：網域選 **vmlab103.local** → 搜尋並選 **Administrator**
4. 角色：**系統管理員**
5. 勾選 **傳播到子系**
    
    > 💡 「傳播到子系」代表這個權限會往下套用到 vCenter 底下所有物件（資料中心、主機、VM），沒勾的話只有最上層有權限。
6. 完成後登出，改用**網域管理員**登入確認：
    - 使用者名稱：administrator@vmlab103.local
    - 密碼：**P@ssw0rdad2016b**
    
    > 💡 登入 vCenter 這種非 Windows 系統，要用**完整寫法** administrator@vmlab103.local。

## 第三步：把網域管理員加入 SSO 管理員群組

> 讓網域管理員也能管理 SSO 本身（例如身分識別來源、使用者）。第二步給的權限**不包含** SSO，所以這一步要**登出網域帳號、改回 administrator@vsphere.local 登入**才能做。
1. 以 administrator@vsphere.local / **P@ssw0rdsso** 登入
2. **功能表** → **系統管理** → **Single Sign On** → **使用者和群組** → **群組** 分頁
3. 找到最下面的 **Administrators** 群組 → 點進去 → **新增成員**
4. 網域選 **vmlab103.local** → 搜尋 **administrator** → 加入
5. 確認 Administrators 群組裡**同時有**：
    - vsphere.local 的 Administrator（預設就在，不要刪掉）
    - vmlab103.local 的 Administrator（剛剛加入的）
6. 完成後登出，改用 administrator@vmlab103.local / **P@ssw0rdad2016b** 登入
7. **確認成功**：進到 **功能表** → **系統管理** → **Single Sign On** → **使用者和群組**，網域帳號也能打開並管理，就代表加入成功

---

# 建立資料中心並加入 ESXi 主機

以網域管理員登入：administrator@vmlab103.local / **P@ssw0rdad2016b**

## 一、建立資料中心

1. **功能表** → **主機和叢集**
2. 對最上層的 **vcsav7.vmlab103.local** 按右鍵 → **新增資料中心**
3. 名稱：DC，位置：**vcsav7.vmlab103.local**

> 💡 清單最上層是 **vCenter 本身（vcsav7.vmlab103.local）**，不是網域 vmlab103.local。

> 💡 資料中心是 vCenter 裡的**邏輯資料夾**，用來把主機、叢集、VM 分組管理，不是真的機房。

## 二、加入兩台 ESXi 主機

兩台都要建在DC 底下：

1. 對 vcsav7按右鍵 → **新增主機**
2. 主機名稱：**esxiv701.vmlab103.local**
3. 連線設定：root / **P@ssw0rdesxiv701**
4. 跳出**安全性警示**（憑證）→ 按 **是**
    
    > 💡 ESXi 用的是自己簽發的憑證，vCenter 會問你要不要信任，Lab 環境直接按是。
5. 主機摘要確認後下一步；指派授權保持**評估模式**
6. 鎖定模式：**停用**
    
    > 💡 鎖定模式開啟後，就只能透過 vCenter 管理這台 ESXi，不能直接登入 Host Client。Lab 先停用比較方便。
7. 虛擬機器位置：DC
8. 確認沒問題 → **完成**
9. esxiv702 照同樣步驟加入（主機名稱 esxiv702.vmlab103.local，密碼 **P@ssw0rdesxiv702**）

完成後，DC 底下會看到兩台主機。

> 💡 主機名稱用 FQDN 加入，vCenter 要靠 AD 的 DNS 才查得到，DNS 紀錄沒建好這裡會連不上。
