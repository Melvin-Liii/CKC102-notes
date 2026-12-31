---
title: clone 與設定身分
aliases: [下載Repository至本地, git clone, git config]
tags: [類型/實作, 課程/Git, 主題/版本控管]
source: https://app.notion.com/p/3ceccd44162080cc88b7d90a52e3b84f
updated: 2026-12-14
description: 用 git clone 把 GitHub 專案下載到本機、確認 .git 資料夾，以及用 git config 設定名字與信箱。
---

## 下載專案
```bash
cd ~/desktop                                       # 先到要放專案的位置（clone 會下載到目前資料夾）
git clone git@github.com:Melvin-Liii/Test.01.git   # 下載遠端專案，自動新增 Test.01/ 資料夾
```
- clone 能成功，是因為之前設定好的 **SSH 金鑰**在背後做身分驗證

## 確認下載結果
```bash
ls                # 確認 Test.01/ 有出現
cd Test.01        # 進入專案資料夾，之後的 git 指令都要在這裡面執行
ls -la            # 列出含隱藏檔，確認有 .git/（代表這是 Git 專案）
```

## 設定身分（只需一次）
```bash
git config --global user.email "你的信箱"      # commit 會帶著這個信箱，GitHub 用它串連到你的帳號
git config --global user.name "Melvin-Liii"    # commit 上顯示的名字
git config --global --list                     # 確認 name、email 是否生效
```

> [!note]
> 不同電腦、不同專案，`ls -la` 的檔案列表和 clone 印出的 objects 數量會不一樣，但格式大致相同。

## 相關
- [[Git概念與四個區域]]
- [[建立新版本]]
