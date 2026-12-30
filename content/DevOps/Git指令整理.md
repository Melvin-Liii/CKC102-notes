---
title: Git 指令整理（依使用順序）
date: 2026-12-17
tags: [學習筆記, DevOps, Git]
---

範例：要管理的資料夾叫 AAA，GitHub 帳號 Melvin-Liii，repo 叫 CKC102-notes。

📊 實際操作的完整版本樹：[[Git版本樹狀流程圖]]

## 〇、Git 專案裡的三個點檔案

- `.git/`：**本機儲存庫**，所有版本紀錄都存在這裡（`git init` 時產生，刪掉就不再被 Git 管理）
- `.gitignore`：**忽略清單**，寫在裡面的檔案或資料夾 Git 不會追蹤、不會上傳（例：raw/、wiki/、node_modules）
- `.github/`：放 **GitHub 的設定檔**，例如 `workflows/deploy.yml`（自動部署流程：build → test → deploy）

## 一、建立 Git 專案

選定一個資料夾（AAA）作為 Git 專案資料夾，讓它被 Git 管理，並把第一條分支（-b：branch）取名為 main。

```powershell
cd C:\AAA              # 先進到要被管理的資料夾（git 指令永遠作用在目前所在的資料夾）
git init -b main       # init＝初始化：在 AAA 裡建立 .git/；-b main：第一條分支取名 main（舊預設叫 master，改成跟 GitHub 一樣）
```

- 沒有 `.git/` 的資料夾執行 git 指令會出現 `fatal: not a git repository`
- 從 GitHub 下載現成的專案用 `git clone <網址>`，會自帶 `.git/`，就不用 init

## 二、讓資料夾和遠端（GitHub）連線

```powershell
git remote add origin https://github.com/Melvin-Liii/CKC102-notes.git   # 登記線上倉庫的地址，小名叫 origin
git push -u origin main               # 第一次推：-u 把本機 main 和 GitHub 的 main 綁在一起，之後只打 git push
```

- `origin` 只是小名（像通訊錄的名字），大家習慣用 origin 代表自己的線上倉庫
- 連線靠的是**網址**，本機資料夾名稱和 repo 名稱不一定要一樣（一樣比較好管理）

```powershell
git remote -v                         # 列出登記了哪些遠端（-v 會顯示網址）
git remote set-url origin <新網址>     # 改 origin 的地址（例如 repo 改名之後）
```

## 三、每一次推東西上 GitHub 的流程

```powershell
git status                 # 看目前狀態：哪些檔案改過、哪些在暫存區、是否落後 GitHub
git diff                   # 看改了哪幾行（- 紅＝刪掉、+ 綠＝新增；畫面卡在 : 按 q 離開）
git add <檔名>              # 把檔案放進暫存區（新檔案一定要 add）
git commit -m "<說明>"      # 把暫存區裡的全部打包成一個版本（產生編號，如 89b0de8）
git push                   # 把本機的新版本推上 GitHub
```

補充：

```powershell
git commit -am "<說明>"     # 一次做 add＋commit（-a 只對「已追蹤的舊檔案」有效，新檔案還是要先 add）
```

`git status` 常見訊息：

| 訊息 | 意思 |
|---|---|
| `Untracked files`（紅） | 新檔案，Git 還沒追蹤，要 `git add` |
| `Changes not staged for commit`（紅） | 改過但還沒 add |
| `Changes to be committed`（綠） | 已在暫存區，可以 commit |
| `nothing to commit, working tree clean` | 全部存好了 |
| `Your branch is ahead of 'origin/main' by 1 commit` | 本機比 GitHub 多 1 筆，要 push |
| `Your branch is behind 'origin/main' by 1 commit` | GitHub 比本機多 1 筆，要 pull |

注意：commit 存的是**暫存區裡的版本**。add 之後又改檔案，要再 add 一次（或用 `commit -am`），不然會存到舊版。

## 四、把 GitHub 上的新版本拿回來

在 GitHub 網頁上改過、或換電腦工作前要做。

```powershell
git fetch                  # 去 GitHub 看最新狀況，更新本機的「雲端備忘錄」（origin/main），不改檔案
git status                 # 比較本機和雲端 → behind 1
git pull                   # 確定要用，把雲端的新版本套用到檔案（＝fetch＋合併）
```

## 五、看紀錄

```powershell
git log --oneline          # 版本清單，每筆一行（編號＋說明）
git log --oneline -3       # 只看最新 3 筆
git log --oneline --graph --all   # 畫出所有分支的線圖
git show <編號>             # 看某一筆改了什麼（HEAD＝最新、HEAD~1＝上一筆）
```

## 六、撤回、刪檔

```powershell
git revert HEAD --no-edit  # 撤回最新一筆：新增一筆「反向」commit 抵銷，舊紀錄保留（推上去後也能安全用）
git rm <檔名>               # 刪檔案＋記錄刪除（＝刪檔＋add），之後 commit、push
```

## 七、分支（branch）流程

main 一推就上線，寫到一半的東西開分支寫。

```powershell
git branch                          # 列出所有分支，* 是目前所在
git switch -c <分支名>               # 建立新分支並切過去（git branch <名> 只建立不切換）
# … 在分支上 add、commit …
git push -u origin <分支名>          # 第一次推這條分支，-u 綁定
```

GitHub 網頁：Compare & pull request（發 PR）→ Files changed 審查 → Merge pull request → Delete branch

```powershell
git switch main                     # 回到 main（切分支前要先 commit，否則 Git 會拒絕）
git pull                            # 合併是在 GitHub 做的，本機 main 要拉下來（看到 behind … by N commits 一定要 pull，先 pull 再刪 branch）
git branch -d <分支名>               # 刪本機分支（已合併用 -d；沒合併要用 -D 強制刪）
git push origin --delete <分支名>    # 刪 GitHub 上的分支（沒走 PR 時用）
git fetch --prune                   # 清掉備忘錄裡 GitHub 已刪除的分支
```

## 八、不小心推上密碼

順序不能顛倒：

1. **先作廢**：到該服務撤銷／更換密碼或金鑰
2. **移除檔案**：`git rm <檔名>` → commit → push
3. **加進 .gitignore**：防止下次又推上去

刪檔、刪分支都不夠：`git show <編號>`、GitHub 的 commit 網址、Activity 頁都還找得到舊內容。

## 九、小組協作（多人共用一個 repo）

組長在 GitHub 建 repo → Settings → Collaborators → Add people 邀請組員；組員要 **Accept invitation** 才能推送。

```powershell
cd C:\                                     # 回到外層，不要在別的專案裡 clone
git clone https://github.com/組長帳號/repo名稱.git   # 下載共用 repo（自帶 .git，不用 init）
cd repo名稱                                  # 進去，git 指令才找得到 .git
git branch -a                               # 看所有分支（-a 連遠端一起列）
git switch -c add-自己名字                   # 誰都不直接改 main
# … 改檔案、add、commit …
git push -u origin add-自己名字
```

GitHub：發 PR → 右邊 **Reviewers** 指定組員 → 自己先看 **Files changed** → 等對方 **Approve** → Merge

- PR 有意見：在**同一條分支**繼續改、再 push，PR 自動更新，不用重發
- 審別人的 PR：Files changed → Submit review → Approve（或 Request changes）→ Submit review

### 合併衝突（兩人改到同一個檔案的同一個位置）

PR 顯示 `This branch has conflicts that must be resolved` 時：

```powershell
git switch 自己的分支                # 衝突在自己的分支上解，不動 main
git fetch                           # 拿 GitHub 最新的 main（更新 origin/main）
git merge origin/main               # 把最新 main 合進來 → CONFLICT
notepad 檔名                         # 決定要留什麼，刪掉 <<<<<<< ======= >>>>>>> 三行標記
git add 檔名                         # 告訴 Git 衝突解決了
git commit -m "解決衝突"             # 一定要 -m，不然會進 Vim（Esc → :wq → Enter）
git push                            # PR 的衝突警告消失
```

| 標記 | 意思 |
|---|---|
| `<<<<<<< HEAD` 到 `=======` | 自己分支的版本 |
| `=======` 到 `>>>>>>> origin/main` | main 的版本 |

- 沒跟對方確認，不要刪別人的內容
- 403 `unable to access`：電腦記住的帳號或 token 沒權限 → Windows「認證管理員」刪 `git:https://github.com` → 重新 push、用瀏覽器登入
