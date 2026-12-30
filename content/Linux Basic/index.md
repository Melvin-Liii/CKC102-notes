---
title: "Linux Basic"
date: 2026-12-30
tags: [學習筆記, Linux Basic]
---

1. [[Linux Basic/環境安裝：Linux server、Cent OS|環境安裝：Linux server, Cent OS]]
2. [[Linux Basic/終端機、目錄、基本指令|終端機、目錄、基本指令]]
3. [[Linux Basic/檔案管理瀏覽、資料統計、轉向、管線|檔案管理瀏覽、資料統計、轉向、管線]]
4. [[Linux Basic/文字編輯器|文字編輯器]]
5. [[Linux Basic/網路探測及管理套件|網路探測及管理套件]]
6. [[Linux Basic/三種套件安裝方式|三種套件安裝方式]]
7. [[Linux Basic/四種權限|四種權限]]
8. [[Linux Basic/帳號與群組|帳號與群組]]
9. [[Linux Basic/身分切換與授權|身分切換與授權]]
10. [[Linux Basic/磁碟/index|磁碟]]
11. [[Linux Basic/開機流程|開機流程]]
12. [[Linux Basic/SWAP、系統查詢、日誌與程序管理|SWAP、系統查詢、日誌與程序管理]]
13. [[Linux Basic/登入驗證與 Shell 工作環境|登入驗證與 Shell 工作環境]]
14. [[Linux Basic/Linux 網路工具：連線、傳輸與檢測|Linux 網路工具：連線、傳輸與檢測]]

## 一、Linux 是什麼

> [!important] Linux 本身只是「核心（kernel）」
> Linux 核心 ＋ GNU 工具 ＋ 套件管理 ＝ 發行版（Ubuntu、Red Hat、Debian…），完整名稱是 GNU/Linux。

- 特點：系統狀態公開、所有動作都有 log、很少需要重開機
- 指令成功通常不顯示任何訊息，**沒有錯誤訊息就是成功**

## 二、★ 歷史（考試）

> [!warning]
> **最早的作業系統：BESYS**（1957，貝爾實驗室，跑在 IBM 704，批次處理）
> 不要選 Multics（1964，分時多工，比較晚）。

- 順序：BESYS（1957）→ Multics（1964）→ Unics（1969）→ Unix（1971，C 語言）→ Linux（1991）
- Linux：1991 年 Linus Torvalds 開發，原名 Freax，v0.12 起採用 GPL v2

## 三、★ 開源授權（考試）

> [!warning]
> **最簡潔、最寬鬆：MIT**：可以改、可以賣、不用公開原始碼，只要保留版權聲明
> **最嚴格：GPL**：衍生軟體也要用 GPL 並公開原始碼

- BSD 也很寬鬆，但條款比 MIT 多

## 四、硬碟、根目錄、資料庫、PATH 的關係

這四個東西不是同一個層級：**硬碟**是放資料的硬體，**根目錄 /** 是所有資料夾的最上層，**資料庫**只是根目錄底下的一個檔案，**PATH** 則是一張「去哪些資料夾找指令」的清單，本身不是一個地方。

> [!abstract] 一句話記：什麼檔案放哪
> - 指令 → `/usr/bin`（一般）、`/usr/sbin`（管理）
> - 設定檔 → `/etc`
> - 個人檔案 → `/home/帳號`、root 的在 `/root`
> - 一直在變的（日誌、資料庫、郵件）→ `/var`
> - 裝置 → `/dev`　開機 → `/boot`　暫存 → `/tmp`
> - 掛載 → `/media`（自動）、`/mnt`（手動）

```
💽 硬碟
└── /  根目錄
    ├── usr/              安裝的軟體
    │   ├── bin/          ★ 一般指令：ls、cp、find、passwd、bash（PATH 裡有）
    │   ├── sbin/         ★ 管理指令：fdisk、mkfs、fsck、useradd（PATH 裡有）
    │   ├── lib/          函式庫
    │   ├── local/        自己編譯安裝的軟體
    │   └── share/man/    說明文件
    ├── bin/、sbin/       連結，指向 usr/bin、usr/sbin
    ├── lib/、lib64/      函式庫、驅動模組
    ├── etc/              ★ 設定檔
    │   ├── passwd、shadow    帳號、密碼
    │   ├── group、gshadow    群組、群組密碼
    │   ├── sudoers           sudo 授權（用 visudo 改）
    │   ├── skel/             新帳號家目錄的範本
    │   ├── fstab             開機自動掛載
    │   ├── hosts             主機名稱對照
    │   └── netplan/          網路設定（Ubuntu）
    ├── home/             ★ 一般使用者的家目錄（/home/帳號 = ~）
    ├── root/             ★ root 的家目錄
    │                     家目錄裡 . 開頭＝個人設定：.bashrc（PATH）、.bash_history、.vimrc
    ├── var/              ★ 經常變動的資料
    │   ├── log/              日誌：wtmp（last）、btmp（lastb）、lastlog
    │   ├── lib/plocate/      locate 的資料庫 plocate.db
    │   └── mail/、spool/、cache/
    ├── dev/              裝置檔：sda 硬碟、sr0 光碟、tty 終端機、null 黑洞
    ├── boot/             開機：vmlinuz 核心、grub
    ├── tmp/              暫存，所有人都能寫
    ├── media/            隨身碟、光碟（自動掛載）
    ├── mnt/              暫時掛載（手動）
    ├── opt/              第三方軟體
    ├── srv/              網站、FTP 對外的資料
    ├── proc/、sys/       虛擬：核心與程序的即時資訊，不在硬碟上
    ├── run/              執行中的資訊（pid、lock）
    └── lost+found/       fsck 修復時找回的檔案
```

> [!tip] 四個找檔案的指令各自去哪裡找
> - `find`：直接一層一層翻資料夾，最慢但一定最新
> - `locate`：只查 plocate.db 這個資料庫檔，很快，但要 `updatedb` 更新才找得到新檔案
> - `which`：照 PATH 清單上的資料夾找指令（用 `echo $PATH` 查看清單）
> - `whereis`：去幾個固定的標準資料夾找指令的執行檔和說明文件
