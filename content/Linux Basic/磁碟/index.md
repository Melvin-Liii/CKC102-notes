---
title: "磁碟"
date: 2026-12-30
tags: [學習筆記, Linux Basic, 磁碟]
---

1. [[Linux Basic/磁碟/分割|分割]]
2. [[Linux Basic/磁碟/格式化|格式化]]
3. [[Linux Basic/磁碟/掛載|掛載]]
4. [[Linux Basic/磁碟/LVM2|LVM2]]

## 磁碟結構總覽

![[Linux Basic/assets/磁碟結構總覽.svg]]

硬碟 → MBR → 分割區 → Block Group → Block → sector

### 硬碟層：每個部分的功能

| 部分 | 功能 | 能不能格式化 |
| --- | --- | --- |
| MBR | 硬碟第 0 號 sector。前 446 bytes 是開機程式，接著 64 bytes 分割表記錄 4 個分割區的起點、大小和類型，最後 2 bytes 是 `55 AA` | 不能，它不屬於任何分割區 |
| 主要分割區（sdb1、sdb2） | 直接佔用分割表的一格，可以格式化、裝作業系統 | ✅ |
| 延伸分割區（sdb3） | 佔用分割表的一格，**用來突破 4 個的限制**，本身不存資料 | ❌ |
| 邏輯分割區（sdb5、sdb6） | 切在延伸分割區裡面，數量不受 4 格限制，編號從 5 開始 | ✅ |

### 分割區格式化成 ext4 後：Block Group 裡每個部分的功能

格式化之後，每一個可以存資料的分割區（例如 sdb1 或 sdb5）都會各自被切成很多個 Block Group。**每個 Block Group 都有** Block bitmap、inode bitmap、inode table、Data Blocks；**Superblock 和 Block Descriptor 只有部分 Block Group 有**（第 0 號是正本，第 1、3、5、7、9、25、27、49… 號存備份）。

| 部分 | 功能 | 記錄範圍 | 每個 Block Group 的內容 | 圖書館比喻 |
| --- | --- | --- | --- | --- |
| Superblock | 記錄**整個檔案系統(sdb1)**的總資訊：總 Block 數、總 inode 數、剩餘數量、Block 大小、掛載次數等。只有第 0 號 Block Group 有正本，第 1、3、5、7、9… 號存備份 | 整個 sdb1 | 都一樣（備份） | 圖書館的總介紹 |
| Block Descriptor | 記錄**每個 Block Group** 的配置：它的 bitmap、inode table 從哪裡開始，還剩多少空間。
和 Superblock 放在一起，只有部分 Block Group 有 | 整個 sdb1（每個 Group 一行） | 都一樣（備份） | 各樓層的配置說明 |
| Block bitmap | 用 0 和 1 記錄這個 Group 裡**每個 Block 有沒有被使用**，存新檔案時查這裡找空位 | **只有自己這個 Group** | 各不相同 | 書架位子的空 / 有書登記表 |
| inode bitmap | 用 0 和 1 記錄這個 Group 裡**每個 inode 有沒有被使用** | **只有自己這個 Group** | 各不相同 | 索引卡的已用 / 未用登記表 |
| inode table | 存放 inode。每個檔案一個 inode，記錄權限、擁有者、大小、時間，以及資料放在哪幾個 Block。**不存檔名** | **只有自己這個 Group** | 各不相同 | 一疊索引卡 |
| Data Blocks | 檔案**實際的內容**。每個 Block 是 1K 或 4K，由好幾個 512 bytes 的 sector 組成 | **只有自己這個 Group** | 各不相同 | 書架上的書 |

### 從大到小串起來

**硬碟 → 分割區 → Block Group → Block → sector**

- **硬碟**：開頭是 MBR，記錄分割方式
- **分割區**：格式化後切成很多個 Block Group
- **Block Group**：每個都有 bitmap、inode table、Data Blocks；部分還有 Superblock、Block Descriptor 的備份
- **Block**：檔案系統存資料最小儲存單位，sectors組成block
- **sector**：硬碟最小儲存單位，固定 512 bytes
