---
title: "SWAP、系統查詢、日誌與程序管理"
date: 2026-12-30
tags: [學習筆記, Linux Basic]
---

## 一、系統狀態查詢

**▍核心查詢：uname（Unix name）**

| 指令 | 顯示 |
| --- | --- |
| `uname` | 作業系統核心名稱（Linux） |
| `uname -r` | 核心版本，例如 `7.0.0-30-generic` |
| `uname -n` | 主機名稱 |
| `uname -a` | 全部資訊（核心名稱、主機名稱、版本、硬體架構…） |
- 要看的是**發行版**（例如 Ubuntu 26.04）而不是核心，用 `cat /etc/os-release` 或 `lsb_release -a`。

**▍系統運作時間查詢：uptime**

| 指令 | 顯示 |
| --- | --- |
| `uptime` | 現在時間、已開機多久、登入人數、load average（1／5／15 分鐘平均負載） |
| `uptime -p` | 只顯示開機多久，例如 `up 1 day, 2 hours` |
| `uptime -s` | 只顯示開機的時間點 |

**▍記憶體使用狀況查詢：free**

```bash
free -h            # 用易讀單位顯示記憶體和 swap
free -w            # 較詳細（buffers 和 cache 分開列）
```

> [!tip]
> **實際還能用多少記憶體，要看 available 欄，不是 free 欄。**free 是完全沒被用到的量；Linux 會拿閒置記憶體當快取（buff/cache），需要時會釋放出來，available 已經把這部分算進去。

## 二、SWAP 記憶體交換空間

> [!warning] 老師說會考：SWAP 的目的是「維持系統運作」
> 實體記憶體不夠時，把暫時沒在用的資料搬到硬碟上的 swap，空出記憶體給正在執行的程式，概念同 Windows 的虛擬記憶體。

- 沒有 swap：記憶體用完時，系統會強制終止程式（OOM killer），嚴重時當機。
- 缺點：硬碟比記憶體慢很多，大量使用 swap 時系統會變慢，只能救急，不能取代記憶體。
- 大小：以前建議記憶體的 2 倍，現在「適當就好」。
- 兩種做法：swap **分割區**，或 swap **檔案**（較常用，下面的步驟）。

**▍建立 swap 檔案：步驟與原理**

| 步驟 | 指令 | 原理 |
| --- | --- | --- |
| 1. 建立空檔案 | `fallocate -l 2G /swapfile2` | fallocate（file allocate）直接向檔案系統**保留** 2G 的空間給這個檔案，不實際寫入資料，所以瞬間完成。`-l` 是 length（長度），注意是小寫 L。等於先準備一個大小剛好的「空容器」。 |
| 2. 設定權限 | `chmod 600 /swapfile2` | 600 = 只有擁有者 root 可以讀寫，其他人完全不能存取。因為 swap 裡會存放記憶體中的資料，可能包含密碼等敏感資訊；權限太寬，`swapon` 也會跳出警告。 |
| 3. 確認檔案 | `ls -l /swapfile2` | 檢查前兩步是否成功：權限應該是 `-rw-------`、擁有者 root、大小 2G（加 `-h` 看得更清楚：`ls -lh`）。 |
| 4. 格式化成 swap | `mkswap /swapfile2` | mkswap（make swap）在檔案開頭寫入 swap 的格式資訊，把普通檔案改造成 swap 專用空間。**此時還沒啟用**，系統也還不會使用它。 |
| 5. 寫入開機清單 | `vim /etc/fstab`
加入一行：  
`/swapfile2 none swap sw 0 0` | `/etc/fstab`（file system table）是開機時自動掛載的清單。登記在這裡，每次開機才會自動啟用這個 swap。**只用 swapon 啟用的話，重開機就消失。** |
| 6. 全部關閉 | `swapoff -a` | `-a` = all，關閉**目前所有**啟用中的 swap，會把 swap 裡的資料搬回記憶體。 |
| 7. 全部啟用 | `swapon -a` | 依照 `/etc/fstab` 啟用**所有登記的** swap。第 6、7 步「先 off 再 on」是在**模擬重開機**，同時驗證 fstab 有沒有寫錯；寫錯會在這裡報錯，不用等到重開機才發現。 |
| 8. 確認結果 | `free -h` | 看 `Swap:` 那一行的 total 是否增加了 2G。也可以用 `swapon --show` 列出每個 swap 檔案。 |

**▍fstab 那一行每一欄的意思**

```
/swapfile2    none    swap    sw    0    0
│             │       │       │     │    └─ 開機時是否用 fsck 檢查（0 = 不檢查）
│             │       │       │     └─ 是否用 dump 備份（0 = 不備份）
│             │       │       └─ 掛載選項（sw = 當作 swap 使用）
│             │       └─ 檔案系統類型
│             └─ 掛載點（swap 不掛在資料夾上，所以寫 none）
└─ 要使用的設備或檔案（要寫完整路徑，開頭有 /）
```

> [!tip]
> **比喻**：記憶體是書桌（小但快），swap 是旁邊的書櫃（大但慢）。fallocate 買書櫃 → chmod 上鎖 → mkswap 組裝 → fstab 登記到固定家具清單 → swapon 打開來用。

- 少數檔案系統（舊版 XFS、Btrfs）用 fallocate 做的檔案不能當 swap，改用 `dd if=/dev/zero of=/swapfile2 bs=1M count=2048`（真的寫入 2G 個 0，比較慢）。Ubuntu 預設的 ext4 沒有這個問題。

## 三、日誌

**日誌：記錄系統、服務所產生的訊息**，例如開機過程、服務錯誤、登入成功或失敗。用途：了解系統運作、找出服務停止或反覆重啟的原因、回查異常登入或大量連線。日誌檔大多放在 `/var/log/`。

**▍systemd-journald.service（systemd 的日誌服務）**

| 項目 | 位置／說明 |
| --- | --- |
| 組態檔 | `/etc/systemd/journald.conf` |
| 預設存在記憶體 | `/run/log/journal/`（重開機就消失） |
| 存在磁碟（持久保存） | `/var/log/journal/` |
| 儲存方式設定 | 組態檔裡的 `Storage=`：
`auto`：`/var/log/journal/` 存在就存磁碟，否則存記憶體（預設）  
`persistent`：一律存磁碟  
`volatile`：一律存記憶體  
`none`：不保存 |
- 目前 Linux 主要的日誌機制之一，也可以搭配 rsyslog 轉存成 `/var/log/` 底下的文字檔。

## 四、各項硬體查詢

| 指令 | 全稱 | 查詢內容 |
| --- | --- | --- |
| `lscpu` | list CPU | CPU 型號、核心數、架構 |
| `lshw` | list hardware | 列出所有硬體的完整資訊（很長，可搭配 `lshw -short` 看摘要） |
| `lspci` | list PCI（Peripheral Component Interconnect） | 主機板上的 PCI／PCIe 設備：顯示卡、網路卡、NVMe SSD、USB／SATA 控制器。`-tv` 樹狀詳細、`-k` 顯示使用的驅動程式 |
| `lsblk` | list block devices | 區塊設備：硬碟、分割區、光碟機、loop 裝置。`-f` 含檔案系統、`-p` 顯示完整路徑 |
| `lsmem` | list memory | 記憶體區塊配置與總容量 |
| `lsusb` | list USB（Universal Serial Bus） | 插在 USB 上的設備：隨身碟、鍵盤、滑鼠。`-tv` 樹狀詳細 |

> [!tip]
> **區塊設備 vs 字元設備**：能存資料、能掛載的是區塊設備（`ls -l` 開頭 `b`，例如 `/dev/sda`）；一進一出的資料流是字元設備（開頭 `c`，例如終端機、`/dev/null`）。

## 五、常用系統設定

**▍主機名稱**

| 指令 | 效果 |
| --- | --- |
| `hostname` | 顯示目前主機名稱 |
| `hostname 新名稱` | **暫時**變更，只改記憶體中的設定，不寫入檔案，**重開機後恢復**原本的名稱 |
| `hostnamectl set-hostname 新名稱` | **永久**變更，會寫入 `/etc/hostname` |
- 兩種方式改完都要**登出再登入**，提示字元才會顯示新名稱。
- `/etc/hostname` 是存放主機名稱的純文字檔，開機時讀取。

**▍時區設定**

```bash
timedatectl                                    # 查看目前時間、時區、NTP 狀態
timedatectl list-timezones                     # 列出所有時區（按 q 離開）
timedatectl list-timezones | grep -i taipei    # 用 grep 快速找
timedatectl set-timezone Asia/Taipei           # 設定時區
```

- 時區名稱格式是 **洲/城市**，例如 `Asia/Taipei`、`Asia/Tokyo`、`America/New_York`，大小寫要完全正確。

**▍手動設定時間**

```bash
timedatectl set-ntp false                      # 關閉自動校時
timedatectl set-time "2033-06-06 18:06:05"     # 手動設定時間
timedatectl set-ntp true                       # 開啟自動校時
```

- **NTP（Network Time Protocol）**：自動連到網路時間伺服器校正時間，Ubuntu 由 `systemd-timesyncd` 服務負責。
- NTP 開著時不能手動改時間，會出現 `Automatic time synchronization is enabled`，所以要先 `set-ntp false`。練習完記得改回 `true`。
- `false` 也可寫成 `no` 或 `0`；`true` 也可寫成 `yes` 或 `1`。
- 用 `timedatectl` 查看 `NTP service:` 那一行：`active` 是開啟、`inactive` 是關閉。
