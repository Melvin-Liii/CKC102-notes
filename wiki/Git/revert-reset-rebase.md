---
title: Git revert、reset、rebase
aliases: [Git revert, Git reset, Git rebase, reflog, git restore]
tags: [類型/概念, 課程/Git, 主題/版本控管]
source: https://app.notion.com/p/3e1ccd4416208055858ef95fef5d2e92
updated: 2026-12-14
description: revert 新增反向 commit、reset 三種模式與 reflog 後悔藥、rebase 把分支接到最新並拉直歷史，以及何時會改寫歷史。
---

## 🔁 git revert：新增一筆「反向」commit
原本那筆 commit 完好保留，後面多一筆把它的改動改回來的紀錄。

```bash
git revert HEAD               # 還原最新一筆（會跳出 vi 確認訊息，:wq 存檔）
git revert a50a8cf            # 還原指定編號的 commit
git revert HEAD~2             # 還原往前推 2 筆的 commit
git revert --no-commit HEAD   # 只還原到工作區，先不產生 commit
git revert --continue         # 遇到衝突：手動解決、git add . 後繼續
```

| | revert | reset |
|---|---|---|
| 做法 | 補一筆新 commit 抵銷 | 把分支指標往回移 |
| 歷史 | 完整保留 | 某幾筆從分支上消失 |
| 適合 | **已經 push、別人可能抓過**的 commit | 只在自己本機、還沒分享的 commit |

## ⏪ git reset：移動分支指標
| 模式 | 分支指標 | 暫存區 | 工作區 |
|---|---|---|---|
| `--mixed`（預設） | 移動 | 重置 | 不動 → 改動還在，變回未暫存 |
| `--soft` | 移動 | 不動 | 不動 → 變回「已 add、未 commit」 |
| `--hard` | 移動 | 重置 | **強制覆蓋** → 改動真的消失 |

```bash
git reset HEAD~               # --mixed：退回一筆，r2.py 還在但變 Untracked
git reset HEAD~ --soft        # 退回一筆，r2.py 變成 Changes to be committed
git reset HEAD~ --hard        # 退回一筆，r2.py 從硬碟消失（危險）
git reflog                    # 查 HEAD 移動過的所有足跡（只存在本機）
git reset HEAD@{1}            # 用 reflog 編號回到那個時間點（後悔藥）
git restore .                 # 用暫存區內容覆蓋回工作區（把被 --hard 刪掉的檔案生回來）
git restore --staged 檔名     # 取消暫存，保留工作區內容
```

> [!important] 什麼時候會改寫歷史
> - 用 reset 在**已存在的 commit** 之間跳來跳去 → **不改寫歷史**，只是移動指標
> - reset 之後又**重新 commit** → 產生新的 hash，**真的改寫歷史**；如果原本那筆已經 push，之後推送會被拒絕（non-fast-forward）

## 🔀 git rebase：把自己的 commit 接到目標分支最新後面
- 歷史變成一直線，不像 merge 留下分岔和一筆合併 commit
- **只改自己的分支**，不動 main；重新做的 commit 會有**新的 hash**

```bash
git checkout new-branch       # 先站到自己的分支
git rebase main               # 把自己的 commit 接到 main 最新後面
git checkout main             # 回到 main
git merge new-branch          # 這次會是乾淨的 Fast-forward
git rebase -i                 # 互動式：合併瑣碎 commit、調整順序、改訊息
```

**實務**：開 PR／合併前先 rebase main，提早在本機處理衝突（GitHub 的「Rebase and merge」就是這個概念）。

> [!danger] 黃金原則
> 只 rebase **還沒 push、只有自己看得到**的 commit；已分享的改用 merge 或 revert。

## 相關
- [[建立新版本]]
- [[衝突解決]]
- [[分支建立切換合併]]
