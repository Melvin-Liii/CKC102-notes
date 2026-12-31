---
title: 從零開始：安裝 Git 並把筆記上傳到 GitHub
tags: [類型/實作, 課程/Git, 主題/版本控管, 主題/指令]
date: 2026-12-14
description: 第一次用 Git：安裝、設定身分、init → add → commit → push，以及 repo 改名後怎麼更新遠端網址。
---

## 今天學了什麼
Git 在自己電腦上記錄每個版本，GitHub 是雲端的收稿處。把資料夾變成 Git 倉庫、存一個版本（commit）、送上 GitHub（push），整條路就是：

```
安裝 Git → 設定身分 → git init → git add → git commit → git push → 到 GitHub 檢查
```

## 步驟

### 1. 安裝 Git
到 git-scm.com 下載 Git for Windows，安裝選項全部用預設值。

![Git 官網下載頁，選 Git for Windows/x64 Setup](images/git_download.jpg)
*▲ Git 官網下載頁，選 Git for Windows/x64 Setup*

裝好後開 Git Bash 確認：

```bash
git --version     # 出現 git version 2.x 代表安裝成功
```

![出現版本號就代表安裝成功](images/git_version.png)
*▲ 出現版本號就代表安裝成功*

> [!tip] 怎麼在資料夾開 Git Bash
> Windows 11 的右鍵選單預設沒有「Open Git Bash here」，要按住 Shift 再按右鍵才會出現。在哪個資料夾開，Git Bash 就從那個資料夾開始。

![Windows 11 新版右鍵選單，沒有 Git Bash 選項](images/win11_menu.png)
*▲ Windows 11 新版右鍵選單，沒有 Git Bash 選項*

### 2. 在 GitHub 建立空的 repo
GitHub → New → 取名、選 Public、**不要勾 README**。repo 保持空的，第一次 push 才不會衝突。

### 3. 設定身分（每台電腦只做一次）

```bash
git config --global user.name "Melvin-Liii"    # commit 上顯示的名字
git config --global user.email "你的信箱"        # 跟 GitHub 帳號同一個信箱
```

### 4. 第一次上傳

```bash
git init                                  # 讓 Git 開始追蹤這個資料夾，產生隱藏的 .git
git add .                                 # 把所有檔案放進存檔清單（.gitignore 列的除外）
git status --short                        # 確認這次要交出去的檔案，A＝新增
git commit -m "上傳上課概念與Git流程圖"     # 存一個版本，-m 後面寫這次改了什麼
git branch -M main                        # 主分支命名為 main（GitHub 預設）
git remote add origin https://github.com/Melvin-Liii/Notes.git   # 設定遠端 repo，取名 origin
git push -u origin main                   # 上傳；-u 記住目的地，之後只要打 git push
```

第一次 push 會跳出 GitHub 登入視窗，選「Sign in with your browser」，**自己在瀏覽器登入**，密碼不交給別人。

> [!note] .gitignore
> 不想上傳的檔案（腳本、審核用的檔案）寫進 `.gitignore`，`git add .` 就不會把它們放進清單。

### 5. 到 GitHub 檢查
打開 repo 頁面：檔案都在，最新 commit 的說明跟剛剛打的一樣，就代表上傳成功。

![GitHub 上的 repo：3 個檔案、1 個 commit](images/github_result.jpg)
*▲ GitHub 上的 repo：3 個檔案、1 個 commit*

### 6. repo 改名
順序很重要：**先改 GitHub，再改本機**。

```bash
# GitHub：repo → Settings → General → Repository name 改成 DevOps-notes → Rename
git remote set-url origin https://github.com/Melvin-Liii/DevOps-notes.git   # 本機的遠端改成新網址
git remote -v                             # 確認 fetch、push 都是新網址
git push                                  # 測試；Everything up-to-date＝連線正常
```

本機資料夾名稱跟 repo 名稱不一樣也沒關係，Git 只認 origin 指向的網址。

![第一次 push 出現 Repository not found（GitHub 還沒改名）；改名後再 push：Everything up-to-date](images/remote_ok.png)
*▲ 第一次 push 出現 Repository not found（GitHub 還沒改名）；改名後再 push：Everything up-to-date*

## 卡在哪、怎麼解決

| 狀況 | 原因 | 解法 |
|---|---|---|
| 右鍵找不到 Git Bash | Windows 11 新版右鍵選單把舊選項藏起來 | 按住 Shift 再按右鍵 |
| 想刪 repo，點齒輪只能改說明 | 點到的是 About 旁的齒輪 | 改點上方分頁列的 Settings → 最下面 Danger Zone |
| `Repository not found` | 本機先改了遠端網址，GitHub 上的 repo 還沒改名 | 先到 GitHub 改名，再 push |

## 之後怎麼用

```bash
git pull                  # 開工前：先拿 GitHub 上最新的版本（多台電腦一定要做）
git add .                 # 收工：加入這次的變更
git commit -m "說明"       # 存一個版本，說明寫清楚改了什麼
git push                  # 送上 GitHub
```

> [!warning] 公用電腦
> 用完到「認證管理員 → Windows 認證」刪掉 `git:https://github.com`，避免別人用你的帳號推送。

下一篇：[[部落格自動部署上線|用 GitHub Actions 讓部落格自動上線]]
