---
title: "什麼是Shell Script"
date: 2026-12-30
tags: [學習筆記, Linux Shell Script]
---

## 一、什麼是 Shell Script？

- **一堆指令的集合**：把要連續執行的指令寫進同一個檔案，執行這個檔案就會依序執行裡面的指令。
- **內容要是能執行的指令**，不能亂寫。
- **不需要編譯**：shell 讀一行就直接執行一行（直譯）。
    - ss（shell script）本身就是**文字檔**，可以用 vim 打開來看、修改。
    - `shc` 套件可以把 ss 轉成 C 語言原始碼，再編譯成執行檔，別人就看不到原始內容。
- **script 裡可以放的東西**
    - 指令：內部指令、外部指令
    - 變數：自訂變數、環境變數
    - 程式控制：`if`、`case`、`for`、`while`、`until`
- **要有執行權限才能執行**：script 檔本身和裡面用到的指令都需要。

## 二、哪裡有 Script？

- 系統裡到處都有，例如 `/bin/`、`/etc/init.d/`、`/usr/bin/`。
- 找出系統所有的 script：

```bash
find / -name '*.sh'
```

> [!tip]
> `.sh` 是 script 常用的副檔名，但 Linux 的副檔名意義不大，沒有 `.sh` 結尾的 script 不會被找到。
> 樣式加引號是為了讓 find 自己比對，不要先被 bash 展開。

## 三、一個良好的 Shell Script 應該是怎樣？

```bash
#!/bin/bash
# ↑ 宣告用哪個 shell 執行（shebang）

# Description: 計算網路流量、封包錯誤統計      ← 說明作用及使用方法
# Write by 350 (weilin.jang@gmail.com)          ← 撰寫者或聯絡方式
# Version: v1.01 Fix filter problem.            ← 版本說明、概述改進之處
#          v1.00 Release

varServer="gateway.iii.org"     # 變數名稱要有意義、使用前先建立、註解說明用途
varPort="2359"                  # Remote host server port

# get Local IP address
varLocalIP=$(hostname -I | awk '{print $1}')

if [ -z "$varLocalIP" ] ; then  # 適當縮排、跳行，保持容易閱讀
    echo "IP is not set..."
    exit 1                      # 出錯時回傳非 0
fi

echo "Connect to server : $varServer"

exit 0                          # 結束碼：0 成功、非 0 失敗（用 echo $? 查看）
```

> [!warning]
> **`#!` 不是註解**：它叫 shebang，告訴系統要用哪個程式執行這個 script。
> - 一定要寫在**第一行的最開頭**，前面不能有空格或空行，否則會變回普通註解。
> - shebang 那一行**後面不能接註解**：寫成 `#!/bin/bash # 說明`，`# 說明` 會被當成參數交給 bash，script 會出錯。所以範例把說明放在第二行。
> - 除了 shebang 之外，其他以 `#` 開頭的都是註解，執行時會被忽略。

> [!tip] 跟講義範例不一樣的地方
> - 講義在「IP 沒設定」的錯誤情況用 `exit 0`，依慣例出錯應回傳非 0，這裡改成 `exit 1`。
> - 講義用 `ifconfig ... | awk '/inet addr/ ...'` 取 IP，是舊系統寫法；新版 Ubuntu 預設沒裝 ifconfig、輸出格式也不同，這裡改用 `hostname -I`。
> - 講義用反單引號做指令替換，這裡改用 `$( )`。
