---
title: Git 概念與四個區域
aliases: [初步介紹&用途, Git用途, 版本控制]
tags: [類型/概念, 課程/Git, 主題/版本控管]
source: https://app.notion.com/p/3cdccd441620803e8663e3bea6851a5e
updated: 2026-12-14
description: 版本控制的用途，Working Directory → Staging Area → Local Repository → Remote Repository 四個區域與對應指令。
---

## 版本控制
- 多個版本備援（每個版本都會留存）
- 多專案、不同主機整合

## Git 的四個區域

```mermaid
flowchart LR
  WD["Working Directory<br>工作目錄（正在修改的檔案）"]
  SA["Staging Area<br>暫存區（挑選要提交的變更）"]
  LR["Local Repository (.git)<br>本地版本庫（commit 歷史）"]
  RR["Remote Repository<br>遠端版本庫（GitHub）"]
  WD -- "git add" --> SA
  SA -- "git commit" --> LR
  LR -- "git push" --> RR
  RR -- "git pull" --> LR
```

| 指令 | 從哪到哪 | 做什麼 |
|---|---|---|
| `git add` | 工作目錄 → 暫存區 | 把變更放進暫存 |
| `git commit` | 暫存區 → 本地版本庫 | 建立一個版本（快照） |
| `git push` | 本地 → 遠端 | 把版本同步到 GitHub |
| `git pull` | 遠端 → 本地 | 把遠端更新拉回來（含合併） |

## 為什麼要分區
- **備份**：commit 後版本存在 Local Repository，不怕改壞
- **回溯／比對**：可以切回舊版本、查看差異（`git log`、`git diff`）
- **拆分提交**：用暫存區只挑要提交的檔案，每次 commit 更乾淨
- **多人協作**：Remote Repository 共享，push 上傳、pull 取得隊友更新

## 重點釐清
1. **clone 之後三個區域都存在**：硬碟上的專案檔案＝工作目錄；隱藏的 `.git` 資料夾＝本地版本庫；暫存區是 `.git` 內部的索引，**剛 clone 完是空的**
2. **只改一個檔案，只要 add／commit 那個檔案**：沒 add 的變更不會被包含進這次 commit

```bash
git status        # 查看哪些檔案有改動、哪些已在暫存區
git add fileA     # 只把 fileA 的變更加入暫存區
git status        # 再確認：fileA 變成 staged，其他不變
```

## 相關
- [[clone與設定身分]]
- [[建立新版本]]
- [[切換版本與push]]
