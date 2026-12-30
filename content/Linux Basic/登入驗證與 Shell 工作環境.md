---
title: "登入驗證與 Shell 工作環境"
date: 2026-12-30
tags: [學習筆記, Linux Basic]
---

## 一、PAM（Pluggable Authentication Modules，可插拔式驗證模組）

**▍PAM 用途**

**PAM 是 Linux 統一的身分驗證機制。**login、ssh、sudo、su、passwd 這些程式都不自己檢查密碼，而是把驗證工作交給 PAM，PAM 依照設定檔逐一執行模組，最後只回覆**成功（Success）**或**失敗（Failure）**。

- 由**多個模組堆疊**組成驗證程序，程式不用自己寫驗證機制，也避免多種驗證方式同時存在。
- 要改驗證規則（例如加上指紋、限制登入時間），只要改 PAM 設定，不用改每個程式。
- 比喻：大樓的保全中心。各扇門（ssh、sudo、login）都不自己管鑰匙，一律打給保全中心確認。

**相關位置**

| 項目 | 位置 |
| --- | --- |
| 設定檔（決定每個程式用哪些模組） | `/etc/pam.d/*`（每個程式一個檔，例如 `/etc/pam.d/sshd`、`/etc/pam.d/su`）、`/etc/pam.conf`（Ubuntu 幾乎只有註解） |
| 模組本身（`.so` = shared object，類似 Windows 的 .dll） | Ubuntu：`/lib/x86_64-linux-gnu/security/`
CentOS：`/lib64/security/` |
| 部分模組自己的設定檔 | `/etc/security/`（例如 `access.conf`、`pwquality.conf`） |

**▍設定格式：四個欄位**

```
auth       optional     pam_faildelay.so    delay=3000000
類別       控制旗標      模組                模組參數
<type>     <control>    <module-path>       <module-arguments>
```

**▍四個類別（type）**

| 類別 | 負責 |
| --- | --- |
| **auth** | 確認身分，一般是輸入密碼 |
| **account** | 確認權限或限制：帳號是否過期、授權是否截止、能不能在這個時間登入 |
| **session** | 登入前後的環境準備與紀錄（寫日誌、顯示 motd 等） |
| **password** | 修改密碼時，檢查長度、格式 |

**▍4+2 種控制旗標（control）**

**常見的三個**

設定檔裡每一行就是一關，PAM **從上到下一關一關檢查**；控制旗標決定「這一關跑完後，要繼續下一關還是直接結束」。模組和旗標是各自獨立的欄位，由管理員自己搭配。下表依實際設定檔常見的排列順序列出：

| 旗標 | 這關成功 | 這關失敗 | 記法 |
| --- | --- | --- | --- |
| **requisite** | 繼續下一關 | **立即結束**，回覆失敗 | 必須過；失敗馬上踢出。常放最前面當門禁（如 pam_nologin） |
| **sufficient** | **立即結束**，回覆成功（前面沒有 required 失敗時） | 當沒發生過，繼續下一關 | 過了就夠了。常放中間當捷徑（如指紋 pam_fprintd） |
| **required** | 繼續下一關 | 記下失敗，**繼續下一關**，全部跑完才回覆失敗 | 必須過；失敗也不立刻說，不讓人知道是哪一關失敗。常放後面當主要關卡（如密碼 pam_unix） |

**實際例子：一個設定檔裡的三行**

```
auth   requisite    pam_nologin.so    ← 第 1 關：系統維護中就擋下
auth   sufficient   pam_fprintd.so    ← 第 2 關：指紋過了就放行
auth   required     pam_unix.so       ← 第 3 關：輸入密碼
```

- 沒有 `/etc/nologin`、有指紋：第 1 關過 → 第 2 關過，**直接登入成功**，不用輸入密碼。
- 沒有 `/etc/nologin`、沒有指紋：第 1 關過 → 第 2 關失敗（不影響）→ 第 3 關看密碼對不對。
- 有 `/etc/nologin`：第 1 關失敗，**立刻登入失敗**，後面都不跑，連密碼都不問。（如果第 1 行改成 required，會照樣問完密碼才回覆失敗。）

> [!important]
> **分辨重點：**required 和 requisite 的差別在「失敗後是否繼續」；sufficient 是「成功就結束」。

其他三個（較少遇到）

- optional：結果通常不影響驗證，多用來顯示訊息
- include：匯入另一個檔案的驗證程序，直接併入
- substack：匯入另一個檔案的驗證程序，整合成一個結果再回應（包成子程序）

**▍常用模組與參數**

> [!warning] 老師說會考：模組各自負責驗證什麼
> - `pam_access.so`：驗證「**誰**（帳號、群組）**從哪裡**（來源主機、IP、終端機）可以登入」，規則寫在 `/etc/security/access.conf`。
> - `pam_nologin.so`：驗證「現在**是否允許一般使用者登入**」。只要建立 `/etc/nologin` 這個檔案就直接生效，一般使用者全部被擋，檔案內的文字會顯示給被擋的人；root 不受影響。
> - 負責**驗證帳號密碼**的是 `pam_unix.so`（比對 `/etc/passwd`、`/etc/shadow`），不要和 `pam_access` 搞混。

| 模組 | 相關設定檔 | 功能 | 常用參數 |
| --- | --- | --- | --- |
| `pam_unix.so` | `/etc/nsswitch.conf`
`/etc/login.defs` | 傳統帳號密碼驗證 | `nullok` 允許空密碼帳號登入  
`sha512` 密碼用 SHA-512 加密儲存  
`remember=5` 不可與最近 5 次密碼相同  
`try_first_pass` 沿用前一個模組問到的密碼 |
| `pam_access.so` | `/etc/security/access.conf` | 依帳號、群組、來源主機控管誰可以登入 | `accessfile=路徑` 改用其他規則檔 |
| `pam_nologin.so` | `/etc/nologin` | 阻止一般使用者登入 | `file=路徑` 改用其他檔案判斷
`successok` 檔案不存在時回報成功 |
| `pam_securetty.so` | `/etc/securetty` | 限制 root 只能從清單內的終端機登入 | `noconsole` 不檢查 console 終端機 |
| `pam_env.so` | `/etc/security/pam_env.conf` | 登入時設定環境變數 | `readenv=1` 讀取 `/etc/environment`
`user_readenv=1` 讀取使用者自己的環境檔 |
| `pam_pwquality.so`
`pam_cracklib.so` | `/etc/security/pwquality.conf` | 檢查密碼強度（長度、字元種類、字典字） | `retry=3` 最多重試 3 次  
`minlen=8` 最短 8 個字  
`dcredit=-1` 至少 1 個數字（`ucredit` 大寫、`lcredit` 小寫、`ocredit` 符號）  
`difok=3` 新舊密碼至少 3 個字不同  
`enforce_for_root` root 也要遵守 |
| `pam_tally.so` / `pam_tally2.so`
`pam_faillock.so` | – | 登入失敗次數過多就鎖帳號（新系統改用 faillock） | `deny=5` 失敗 5 次就鎖定  
`unlock_time=600` 600 秒後自動解鎖  
`even_deny_root` root 也會被鎖 |
| `pam_faildelay.so` | – | 密碼錯誤後延遲才能再試，讓暴力猜密碼變慢 | `delay=3000000` 延遲 3 秒（單位：微秒） |
| `pam_fprintd.so` | `/etc/fprintd.conf`（fprintd 服務） | 指紋登入 | `max-tries=3` 最多嘗試次數
`timeout=10` 等待秒數 |
| `pam_usb.so` | `/etc/pamusb.conf` | 插入指定 USB 隨身碟當鑰匙登入 | 大多在 `pamusb.conf` 設定 |

> [!tip]
> **模組參數的寫法**：開關型只寫名稱（如 `nullok`、`debug`）；數值型寫成 `名稱=值`（如 `retry=3`）。每個模組支援的參數不同，用 `man 模組名` 查，例如 `man pam_unix`。實際例子可以看 `/etc/pam.d/common-auth`、`/etc/pam.d/common-password` 每一行最後面的部分。

## 二、Shell

**▍Shell 是什麼**

**Shell 是一支程式**，使用者通過驗證（PAM）登入後拿到的操作環境，也是使用者和電腦之間的介面，又叫**命令直譯器（Command Interpreter）**。

Shell 的工作：分析指令語法是否正確 → 把工作交給作業系統（核心）→ 把核心、硬體的回應傳回給使用者。

| 種類 | Windows / DOS | Unix-like（Linux、BSD） |
| --- | --- | --- |
| 文字（指令）型 | `command.com`、`cmd.exe` | `sh`（Bourne shell）、`bash`（Bourne-Again SHell）、`csh`、`tcsh`、`ksh`、`zsh` |
| 圖形型 | `explorer.exe` | KDE、GNOME |

系統上可以用的 shell 清單：`cat /etc/shells`

**▍Login shell 與 non-Login shell**

|  | Login shell | non-Login shell |
| --- | --- | --- |
| 意思 | 完整走一遍登入流程，環境全部換成新使用者的 | 只換身分，沿用原本的環境 |
| 情境 | 登入畫面（tty）、SSH／PuTTY 登入
`su - 帳號`  
`sudo -i` | `su 帳號`（沒加 -）  
`sudo -s`  
圖形介面開的終端機 |
| 讀取的設定檔 | `/etc/profile` → `/etc/profile.d/*` → 個人檔**三選一**（依序找到第一個就用）：`~/.bash_profile` → `~/.bash_login` → `~/.profile` → 最後 `~/.bashrc` | `/etc/bash.bashrc` → `~/.bashrc` |
| 家目錄與 $HOME | 切到新使用者的家目錄 | 還停在原本的目錄 |
- 共用設定檔（所有人）：`/etc/profile`、`/etc/bash.bashrc`；個人設定檔：`~/.profile`、`~/.bashrc`。
- `sudo -i` 的 i 是 `--login`（initial login），效果和 `su -` 相同，差別是 `sudo` 輸入**自己**的密碼，`su` 輸入**目標帳號**的密碼。Ubuntu 預設沒有設定 root 密碼，所以要用 `sudo -i` 切成 root。

```bash
su user          # 沒加 -
pwd              # 還停在 /root
exit

su - user        # 加了 -
pwd              # 變成 /home/user
exit
```

> [!tip]
> 比喻：`su - user` 是換人上班，桌面整理成那個人的樣子；`su user` 是換人坐下來，但桌上還是前一個人的東西。

**▍使用者預設 shell 與修改方式**

預設 shell 記在 `/etc/passwd` 每一行的**最後一欄**：

```
user:x:1000:1000:USER,,,:/home/user:/bin/bash
                                     └─ 預設 shell
```

**方法一：用 chsh 修改（推薦）**

```bash
chsh -s /bin/bash user1      # 把 user1 的預設 shell 改成 bash
grep user1 /etc/passwd       # 確認最後一欄已經改好
```

**方法二：直接編輯 /etc/passwd**

```bash
vipw                 # 比 vim /etc/passwd 安全：編輯時鎖定檔案，存檔時檢查格式
```

找到該帳號那一行，把最後一欄改成 `/bin/bash`，存檔離開。

- 兩種方法都要等該使用者**重新登入**才會生效。
- 直接編輯時少打一個 `:` 就可能讓帳號無法登入，所以實務上優先用 `chsh`。
- 用 `useradd` 建帳號時沒加 `-s /bin/bash`，Ubuntu 預設 shell 會是 `/bin/sh`，登入後提示字元只剩 `$`。

## 三、別名（alias）

**▍alias 是做什麼的**

**用一個自訂名稱，代替一串指令或改寫原有指令的功能。**例如 `alias cls='clear'`，之後打 `cls` 就等於 `clear`。

**▍為什麼特別強調「優先權最高」**

這裡說的是**執行優先權**，不是使用者權限。打一個名稱時，bash 依照這個順序找，**別名最先**：

```
1. 別名（alias）  →  2. 函式（function）  →  3. bash 內建指令（cd、pwd）  →  4. 系統指令（$PATH 裡的程式）
```

所以別名可以**取跟現有指令一樣的名字，把原本的指令蓋掉**：

- 好處：改寫預設行為。例如 Ubuntu 預設有 `alias ls='ls --color=auto'`，所以 `ls` 會有顏色；`alias rm='rm -i'` 刪除前會先詢問。
- 風險：你以為執行的是原本的指令，實際上是別名。指令行為跟說明文件不一樣時，要先懷疑是不是被別名蓋掉了。

**確認某個指令有沒有別名**

```bash
type rm          # 顯示 rm is aliased to ... 就是被別名蓋掉了
alias -p         # 列出目前所有別名
```

**略過別名，執行原本的指令**

```bash
\rm 檔案          # 前面加反斜線
/bin/rm 檔案      # 寫完整路徑
command rm 檔案   # 用 command 執行
```

**▍alias 與 unalias 用法**

| 指令 | 功能 |
| --- | --- |
| `alias 名稱='內容'` | 建立別名，例 `alias cls='clear'`（等號兩邊不能有空格） |
| `alias` 或 `alias -p` | 列出所有別名 |
| `unalias 名稱` | 取消指定別名，例 `unalias cls` |
| `unalias -a` | 取消全部別名（不建議，會連系統預設的別名一起拿掉） |
- 在命令列建立的別名只對**目前這個 shell** 有效，登出就消失。
- 要永久保留，寫進 `~/.bashrc`，再執行 `source ~/.bashrc` 或重新登入。

## 四、連結（link）

類似 Windows 捷徑：節省空間、用不同名稱呈現同一份檔案、在某個目錄裡直接呈現遠處的檔案或目錄。**兩種連結都不是搬檔案，也不是複製檔案。**

|  | 實體連結 hard link（硬連結） | 符號連結 symbolic link（軟連結） |
| --- | --- | --- |
| 指令 | `ln 來源 連結名稱` | `ln -s 來源 連結名稱` |
| 原理 | 在目錄中多寫一個檔名，指向**同一個 inode**（同一份資料，多一個名字） | 建立一個**新檔案**（新的 inode），block 裡記錄來源的路徑（一張指路牌） |
| inode 號碼（`ls -li` 查看） | 與來源**相同** | 與來源**不同** |
| 佔用 inode／block | 不額外佔用，只有連結數 +1 | 佔用一個新的 inode 和 block |
| 跨檔案系統（跨分割區） | ✗ 不能 | ✓ 可以 |
| 連結目錄 | ✗ 只能連結檔案 | ✓ 檔案、目錄都可以 |
| 修改內容 | 改任何一個名字，另一個也跟著變（同一份資料） | 改連結就是改到來源檔 |
| 刪除來源檔後 | **仍可讀取**，所有名字都刪掉資料才真的消失 | **失效**（No such file or directory），連結檔本身還在；在原路徑重建同名檔案就會恢復 |
| `ls -l` 外觀 | 連結數欄位變成 `2` | 開頭是 `l`，顯示 `s-link.symb -> /root/s-link.txt` |

> [!tip]
> **記法**：硬連結像「同一個人有兩個名字」，刪掉一個名字人還在；軟連結像「寫著地址的紙條」，人搬走了紙條就沒用。
> 查看軟連結指向哪裡：`readlink 連結名稱`

## 五、系統特殊檔案

| 檔案 | 特性 | 用途與範例 |
| --- | --- | --- |
| **/dev/null** | 空裝置（黑洞）：寫進去的東西全部丟棄 | 丟掉不想看的錯誤訊息：`ls -l /dev/varrr 2> /dev/null`
測試磁碟讀取速度：`dd if=/dev/sda1 of=/dev/null bs=4096 count=100000` |
| **/dev/zero** | 零裝置：無限輸出 0 | 產生指定大小、內容全是 0 的檔案：`dd if=/dev/zero of=~/zerofile bs=4M count=100`（4M × 100 = 400 MiB）
清空整顆磁碟：`dd if=/dev/zero of=/dev/sdb bs=4M`（⚠ 資料全毀） |
| **/dev/full** | 常滿裝置：永遠是滿的 | 測試磁碟滿了時程式會怎麼反應：`echo "DATA" > /dev/full` → `No space left on device` |

**dd 參數**

| 參數 | 全稱 | 意思 |
| --- | --- | --- |
| `if=` | input file | 來源 |
| `of=` | output file | 目的 |
| `bs=` | block size | 每次搬多少 |
| `count=` | – | 搬幾次（總大小 = bs × count） |
- `bs=4M count=100` 和 `bs=2M count=200` 做出來的檔案一樣大（400 MiB），只是顯示的 `records in/out` 次數和花的時間不同。
- `100+0 records in` 的意思是：完整搬了 100 塊，加上 0 塊不完整的。
- `2>` 的 2 是標準錯誤輸出（stderr），`2> /dev/null` 就是把錯誤訊息丟進黑洞。

## 六、登出後持續工作：screen

**問題**：有些系統登出後，終端機裡執行的程序會被終止。**screen** 讓同一個終端機開多個視窗，視窗可以隨時**跳離（detach）**、**再進入（re-attach）**，登出後視窗裡的工作仍繼續執行。

**▍指令選項**

| 指令 | 功能 |
| --- | --- |
| `screen` | 開一個新的 session |
| `screen -S 名稱` | 開新 session 並取名字，之後可用名字操作 |
| `screen -dmS 名稱 指令` | 建立 session 後直接放到背景執行指令，例 `screen -dmS ping1 ping 9.9.9.9` |
| `screen -ls` | 列出所有 session（格式 `PID.終端機.主機名稱`，Attached = 正連著、Detached = 在背景跑） |
| `screen -r 編號或名稱` | 回到指定 session（只能接回 Detached 的） |
| `screen -R` | 回到最近一個 session |
| `screen -d -r 編號` | 先把別處的連線斷開，再接回來（session 是 Attached 時使用） |
| `screen -L` | 記錄螢幕內容（預設存成 `screenlog.0`） |
| `screen -S 編號 -X quit` | 從外面直接結束整個 session（`-S` 指定對象、`-X` 送指令進去） |

**▍快捷鍵（先按 Ctrl+a，放開再按功能鍵）**

| 按鍵 | 功能 | 按鍵 | 功能 |
| --- | --- | --- | --- |
| **d** | **跳離視窗（detach）** | ? | 說明 |
| **c** | 在目前 session 建立新視窗 | t | 顯示 CPU 負載 |
| n / p | 下一個／上一個視窗 | " | 視窗清單選單 |
| S | 水平切割（切割線是橫的，畫面分上下） | | | 垂直切割（切割線是直的，畫面分左右） |
| Tab | 在切割區塊間切換 | Q | 取消切割，只留目前區塊 |
| s | 畫面凍結（程式仍在跑） | q | 解除凍結 |
| x | 鎖定畫面（需要該帳號密碼解鎖） | H | 開始／停止螢幕紀錄 |

> [!tip] session 和視窗的差別
> - 在 screen **外面**打 `screen`，會開一個新的 session，`screen -ls` 會多一行（多一棟房子）。
> - 在 screen **裡面**按 Ctrl+a c，是在同一個 session 裡多開一個視窗，`screen -ls` 還是只有一行（同一棟房子多一個房間），要進去後按 Ctrl+a " 才看得到。
> - 在視窗裡按 Ctrl+C 只停掉正在跑的程式，shell 還在，session 不會消失；要打 `exit` 關掉每個視窗，或在外面用 `screen -S 編號 -X quit`。
> - 開新 screen 前可以用 `echo $STY` 確認自己是否已經在 screen 裡面，避免 screen 裡又開 screen。

**典型流程**

```bash
screen -S work       # 開一個叫 work 的 session
ping 9.9.9.9         # 執行長時間工作
# Ctrl+a d           # 跳離，工作繼續跑
exit                 # 登出也沒關係
screen -ls           # 重新登入後查看
screen -r work       # 回到 work，工作還在
```

## 七、補充：訊息傳遞（現在較少用）

| 指令 | 用途 |
| --- | --- |
| `write 帳號 [終端機]` | 傳訊息給**某一位**線上使用者，輸入內容後按 Ctrl+D 結束；先用 `w` 查對方在哪個終端機 |
| `wall` | 傳公告給**所有**線上使用者，Ctrl+D 結束，也可以寫成 `wall "訊息"`；只有送出當下已登入的人收得到 |
| `mesg [y|n]` | 是否接收訊息：`y` 接受（預設）、`n` 拒絕、不加參數顯示目前狀態 |
- root 的訊息無法拒絕；root 預設不接收訊息。user 要傳給 root，雙方都要是 `mesg y`。
- Debian／新版 Ubuntu 從 2024 年底起已經**移除** `write` 和 `mesg`，用 apt 也裝不回來。觀念照講義學，實作可以改用 root 直接寫到對方終端機：`echo "Hello" > /dev/pts/2`（先用 `w` 查終端機編號）。
