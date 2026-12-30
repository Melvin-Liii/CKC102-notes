---
title: "ESXi(Version6.X)"
date: 2026-12-30
tags: [學習筆記, VMware, 基礎架設]
---

## 一、建立 ESXi 虛擬機（ESXiv701）

1. VMware 主頁按 **Create a New Virtual Machine** → 選 **Typical**
2. **Installer disc image file (iso)** → Browse 找到 ESXi 的 iso 檔
    - 找到後下方會顯示「**VMware ESXi … detected**」
3. 下一頁
    - **Virtual machine name**：**ESXiv701**（顯示在 VMware 工作區以供區分，通常老師指定，不能亂填）
    - **Location**：填好名稱後會自動帶入存放資料夾
4. 下一頁
    - **Maximum disk size**：**40 GB**
    - 勾選 **Store virtual disk as a single file**
5. 下一頁出現總覽，點 **Customize Hardware**
    - **Memory**：**4 GB**
        
        > 💡 4 GB 是 ESXi 的最低需求，裝得起來，但之後在 ESXi 裡開 VM_A、B、C 會比較吃緊。
    - **Processors**：**2**，先**不勾** Virtualize Intel VT-x/EPT or AMD-V/RVI，安裝好後再勾（見第六段）
        
        > 💡 ESXi **最後一定要勾**，不然裡面開不了 VM。現在先不勾，是因為 Win11 有 Hyper-V 佔用，勾了這台 VM 會開不了機；而安裝 ESXi 本身不需要 VT-x，所以可以先裝。
    - **Network Adapter**：總共要 **6 張**，全部選 **Custom → VMnet13**
        
        > 💡 預設只有 1 張，要按下方 **Add… → Network Adapter** 再加 **5 張**，每張都改成 VMnet13。這 6 張就是 ESXi 裡看到的 **vmnic0～vmnic5**。
6. 檢查有沒有錯，沒錯就按 **Finish**

---

## 二、安裝 ESXi

> ESXi 沒有 Easy Install，要手動跑安裝畫面。
1. 開機後進入安裝畫面，按 **Enter** 繼續
2. 授權條款按 **F11** 同意
3. 選擇安裝的硬碟（只有一顆 40 GB 的虛擬硬碟）→ **Enter**
    
    > 💡 跳出「This disk will be repartitioned」警告，按 **F11** 即可，清掉的只是這台 VM 的虛擬硬碟，不會動到 Win11。
4. 鍵盤配置：**US Default**
5. 設定 **root 密碼**：**P@ssw0rdesxiv701**
    
    > 💡 root 密碼是在**安裝過程中**設定的。DCUI 裡的 Configure Password 是之後要**改密碼**才用。
6. 按 **F11** 開始安裝
    
    > 💡 如果跳出黃字警告「Hardware Virtualization is not a feature of the CPU, or is not enabled」，是因為還沒勾 VT-x，按 Enter 繼續即可。
7. 安裝完成後按 **Enter** 重新開機

---

## 三、ESXi 環境設定（黃色主畫面 DCUI）

按 **F2**，用 root 和剛剛設定的密碼登入 → **Configure Management Network**

1. **Network Adapters**：確認選的是 **vmnic0**
2. **IPv4 Configuration** → 選 **Set static IPv4 address and network configuration**
    - **IPv4 Address**：192.168.103.101
    - **Subnet Mask**：255.255.255.0
    - **Default Gateway**：0.0.0.0
    
    > 💡 0.0.0.0 代表**沒有閘道**。VMnet13 是封閉的 Lab 網路，不需要連外，所以不用設閘道。
3. **IPv6 Configuration**：選 **Disable IPv6**
    
    > 💡 關閉 IPv6 需要**重新開機**才會生效，套用設定時會提示。
4. **DNS Configuration** → 選 **Use the following DNS server addresses and hostname**
    - **Primary DNS Server**：192.168.103.100（指向 AD）
    - **Hostname**：**esxiv701**
    
    > 💡 Hostname 是**這台 ESXi 自己的名稱**，不是 DNS 伺服器（AD）的名稱。
5. **Custom DNS Suffixes**：vmlab103.local
    
    > 💡 設了之後，esxiv701 會自動組成完整名稱 **esxiv701.vmlab103.local**，只輸入短名稱（例如 ad2016b）也能查得到。
6. 按 **Esc** 離開 → 問要不要套用變更，按 **Y**（有改 IPv6 會提示重新開機）

---

## 四、測試網路：Test Management Network

在 DCUI 主選單選 **Test Management Network**，按 Enter 開始測試：

- 會自動 ping 設定的 **DNS 伺服器**（ad2016b，192.168.103.100）
- 會自動解析這台的主機名稱：**esxiv701.vmlab103.local**
- 也可以自己多填 IP 測試，例如 192.168.103.102或250

全部顯示 **OK** 就代表設定正確。

> 💡 主機名稱解析得到的前提是：AD 的 DNS 已經建好 esxiv701 的 A 紀錄（AD/DNS 筆記「六、DNS 設定」第 5 步）。

---

## 五、建立第二台 ESXi（ESXiv702）

步驟都跟第一台一樣，只有下面這些要改：

| 項目 | esxiv701 | esxiv702 |
| --- | --- | --- |
| VM 名稱 | ESXiv701 | **ESXiv702** |
| root 密碼 | P@ssw0rdesxiv701 | **P@ssw0rdesxiv702** |
| IP 位址 | 192.168.103.101 | **192.168.103.102** |
| 子網路遮罩 | 255.255.255.0 | 255.255.255.0 |
| 預設閘道 | 0.0.0.0 | 0.0.0.0 |
| DNS 伺服器 | 192.168.103.100 | 192.168.103.100 |
| Hostname | esxiv701 | **esxiv702** |
| DNS Suffix | vmlab103.local | vmlab103.local |

> 💡 VM 名稱和 Hostname 也要改，不然兩台會撞名。

---

## 六、安裝完成後：開啟 VT-x

1. 先把 ESXi **關機**（VM 開著時不能改這個設定）
2. VM 設定 → Processors → 勾選 **Virtualize Intel VT-x/EPT or AMD-V/RVI**
3. 開機

> ⚠️ 如果又跳出「Virtualized Intel VT-x/EPT is not supported on this platform」，代表 Win11 的 Hyper-V 還沒關乾淨（記憶體完整性、虛擬機器平台等），要先處理完。
