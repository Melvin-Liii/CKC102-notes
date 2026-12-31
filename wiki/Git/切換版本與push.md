---
title: 切換版本與 push
aliases: [切換版本&上傳Github, git checkout, detached HEAD, git push, HEAD~]
tags: [類型/實作, 課程/Git, 主題/版本控管]
source: https://app.notion.com/p/3d2ccd4416208020a6ffdc1a94d7b5cf
updated: 2026-12-14
description: checkout 到特定 commit（detached HEAD）、HEAD~ 相對位置、回到分支，以及 git push origin main 的意思與回應。
---

## 核心觀念
- `git checkout 分支名稱`：站到某條時間軸上，跟著它繼續往前走
- `git checkout <commit編號>`：把時間倒轉到某個瞬間，站在原地看當時的樣子

## 切換到特定版本
```bash
git log --oneline                 # 精簡版紀錄：每筆只顯示編號縮寫＋說明，方便找版本
git checkout 4f079db              # 切到這筆 commit，進入 detached HEAD
git checkout HEAD~                # 從「目前位置」往前推 1 筆
git checkout HEAD~2               # 從「目前位置」再往前推 2 筆
git status                        # 顯示 HEAD detached at <編號>
git checkout main                 # 打分支名稱，回到現在、結束 detached HEAD
```
- **detached HEAD**：HEAD 平常指向分支名稱，這時直接指向某筆 commit，不在任何分支上；提示字元變成 `((4f079db...))`
- 在這個狀態**新 commit 不屬於任何分支**，切回去可能找不回來；只瀏覽完全安全
- `HEAD~` 是相對**目前實際站的位置**計算，不是相對 main 最新那筆
- Untracked 檔案不屬於任何 commit，切換版本時不會消失

## ⚠️ 常見錯誤：空格
```bash
git add.            # ❌ 少空格 → 'add.' is not a git command
git check out main  # ❌ 多空格 → 'check' is not a git command
```
- 正確：`git add .`、`git checkout main`

## 上傳到遠端
```bash
git push origin main    # 把 main 分支的新 commit 推到叫 origin 的遠端倉庫
```
- **origin**：遠端倉庫網址的別名，clone 時 Git 自動取的
- **main**：分支名稱，GitHub 預設第一個分支叫 main（舊習慣叫 master）
- 順序：**前面遠端別名、後面分支名稱**，不能反過來

| 回應 | 意思 |
|---|---|
| Enumerating／Counting objects | 清點要上傳的物件 |
| Compressing objects | 壓縮，減少傳輸量 |
| Writing objects | 真正傳送到遠端 |
| Total 24 (delta 8) | 共 24 個物件，8 個用差異方式傳 |
| remote: Resolving deltas | 遠端把差異還原成完整物件 |

- push 成功後 `origin/main` 才會追上本機 `main`，不再顯示 ahead

## 相關
- [[建立新版本]]
- [[分支建立切換合併]]
- [[刪除分支]]
