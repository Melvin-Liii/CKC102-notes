---
title: "Linux 網路工具：連線、傳輸與檢測"
date: 2026-12-30
tags: [學習筆記, Linux Basic]
---

> [!note]
> **這一課的架構**：工具很多，但只有兩大類。
> - **用網路做事**（一～三）：瀏覽網頁、遠端連線、上傳下載
> - **檢查網路**（四～八）：測試通不通、查名稱、抓封包、看 Port、看流量
> 大多數工具**預設沒有安裝**，用 `apt install 套件名` 安裝。各服務的 Port 號碼統一看 [[網路概論/Port與協定總表|Port 與協定總表]]。

## 一、網頁瀏覽工具：lynx、w3m

網頁瀏覽器分成**純文字型**和**圖形型**（Firefox、Chrome 這類）。終端機裡用的是純文字型：

| 工具 | 用法 | 操作 |
| --- | --- | --- |
| **lynx** | `lynx 網址或IP` | ↑↓ 在連結間跳、→ 或 Enter 進入連結、← 上一頁、g 輸入新網址、q 離開 |
| **w3m**（WWW wo miru，日文「看網頁」） | `w3m 網址或IP` | 方向鍵自由移動游標、Tab 下一個連結、Enter 進入、B 上一頁、U 輸入新網址、q 離開 |
- 只顯示文字，**不支援圖片、多媒體、JavaScript**。
- Google 搜尋現在需要 JavaScript，用文字瀏覽器打開會顯示「瀏覽器已不受支援」。練習可以改用 `lite.duckduckgo.com`、`zh.wikipedia.org`、`info.cern.ch`。

## 二、遠端連線工具：ssh、telnet、PuTTY

| 工具 | 加密 | 用法與說明 |
| --- | --- | --- |
| **ssh**（Secure Shell） | ✓ | `ssh 帳號@IP`，例 `ssh user@192.168.0.100`
不寫帳號就用目前的帳號：`ssh 192.168.0.100`  
登入後只執行一個指令就結束：`ssh user@192.168.0.100 cat /etc/hostname` |
| **telnet**（Teletype Network） | ✗ | `telnet 網址或IP Port`，例 `telnet 192.168.0.100 21`
帳號密碼以**明文**傳送，現在多用來**測試某個 Port 有沒有開**，或登入網路設備 |
| **PuTTY** | ✓ | Windows 上的 SSH 連線程式（PieTTY 是中文顯示較好的改良版，MTPuTTY 是多分頁版） |

> [!important]
> **分辨重點**：ssh 加密、telnet 不加密。

- 遇到 `Connection timed out`：先用 `hostname -I` 確認 IP 有沒有打錯。
- 遇到 `Connection refused`：對方主機沒有開 SSH 服務，或連到了錯的位址（例如 `127.0.1.1` 是 Ubuntu 指向自己的位址，從別台連不到）。

## 三、上傳與下載工具：ftp、sftp、lftp、wget、scp

| 工具 | 加密 | 類型 | 用法 |
| --- | --- | --- | --- |
| **ftp**（File Transfer Protocol） | ✗ | 對話式 | `ftp 網址或IP`，匿名登入帳號 `anonymous` |
| **sftp**（SSH File Transfer Protocol） | ✓（走 SSH） | 對話式 | `sftp 帳號@網址或IP`，內部指令和 ftp 差不多 |
| **lftp** | 視協定 | 對話式（整合型） | 支援 FTP、SFTP、HTTP 等，可用 Tab 補完 |
| **wget**（World Wide Web get） | 視協定 | 非對話式 | `wget 完整網址`，例 `wget https://xxx.com/file.iso`；`-c` 中斷後續傳 |
| **scp**（Secure Copy） | ✓（走 SSH） | 非對話式 | `scp 來源 目的`，像 cp 一樣在兩台主機間複製 |

**▍ftp 內部指令（進入 ftp> 之後）**

| 指令 | 作用在 | 功能 |
| --- | --- | --- |
| `ls`、`cd`、`pwd` | 遠端 | 列出、切換、顯示**遠端伺服器**的目錄 |
| `get` / `mget *` | 遠端 → 本機 | 下載一個／多個檔案（get 只能抓檔案，抓資料夾要先 cd 進去再 mget） |
| `put` / `mput` | 本機 → 遠端 | 上傳一個／多個檔案 |
| `lcd`、`!pwd` | 本機 | 切換、顯示**本機**目錄（l = local，! = 執行本機指令） |
| `bye` / `quit` | – | 離開 |
- 下載的檔案會存到**執行 ftp 時所在的本機目錄**，用 `!pwd` 查。
- 閒置太久連線會被切斷，出現 `Not connected.`，用 `open 位址` 重新連線。

**▍scp 用法**

```bash
scp 來源 目的                                    # 最後一個是目的地，前面都是來源
scp ~/testfile user@192.168.0.100:~/testfile    # 上傳
scp user@192.168.0.100:~/testfile ./            # 下載到目前資料夾
scp -pr user@192.168.0.100:~/testdir/ ~/        # 下載整個資料夾（-r 遞迴、-p 保留屬性）
```

- 有 `帳號@主機:` 開頭的是**遠端**，沒有的是**本機**。同樣是 `~`，前面有沒有 `主機:` 指的是不同台電腦。

**▍用 root 帳號 ssh／scp 的設定**

> [!warning]
> Ubuntu 預設**不允許 root 用密碼透過 SSH 登入**（`PermitRootLogin prohibit-password`）。這時就算密碼正確，日誌也會記成 `Failed password`，因為 SSH 會故意把錯誤密碼交給 PAM，不讓攻擊者知道 root 根本不能登入。

要開放的話，在**被連的那台主機**上操作：

```bash
sudo grep -rn PermitRootLogin /etc/ssh/     # 找出設定寫在哪個檔案
sudo vim /etc/ssh/sshd_config               # 改成 PermitRootLogin yes，前面不能有 #
sudo systemctl restart ssh                  # 重啟才會生效
sudo sshd -T | grep -i permitrootlogin      # 確認實際生效的值是 yes
```

- 要改的是 `sshd_config`（伺服器端，d = daemon），不是 `ssh_config`（用戶端）。
- `/etc/ssh/sshd_config.d/` 裡的檔案會**先被讀到**，同一個設定以第一次出現的為準，所以那裡的設定會蓋掉 `sshd_config`。
- root 本身要有密碼（`sudo passwd -S root` 第二欄是 P）。注意 `sudo -i` 輸入的是自己的密碼，`su -` 和 `ssh root@` 才是 root 的密碼。
- 練習用的虛擬機才建議開放；平常改用一般帳號連線比較安全。

## 四、網路測試工具：ping、tracepath、traceroute

| 工具 | 用途 | 用法 |
| --- | --- | --- |
| **ping** | 測試主機**通不通**、回應時間（使用 ICMP） | `ping -c 4 8.8.8.8`（`-c` 次數，不加會一直 ping，用 Ctrl+C 停） |
| **tracepath** | 列出到目的地**經過的每個路由器**，不需要 root | `tracepath -n 168.95.1.1`（`-n` 不解析名稱） |
| **traceroute** | 同上，但可以選協定 | `traceroute -n 168.95.1.1`；`-I` 用 ICMP、`-T` 用 TCP（防火牆擋 ICMP 時比較容易穿過） |

## 五、名稱查詢工具：host、nslookup、whois

**DNS 伺服器**就像查號台：電腦只認 IP，每次輸入網址都要先問 DNS 伺服器「這個網址的 IP 是多少？」

| 工具 | 用法 | 說明 |
| --- | --- | --- |
| **host** | `host [選項] 網址或IP [指定DNS]`
例 `host www.yahoo.com`、`host 8.8.8.8`、`host www.yahoo.com 1.1.1.1` | 輸入網址 → 查 IP（正查）；輸入 IP → 查名稱（反查）  
`-a` 較完整、`-v` 詳細 |
| **nslookup**（name server lookup） | `nslookup 網址或IP [指定DNS]` | 功能同 host；只打 `nslookup` 會進入互動模式，可用 `server 1.1.1.1` 換 DNS，`exit` 離開 |
| **whois**（who is） | `whois google.com | less` | 查網域或 IP 的**註冊資料**（擁有者、註冊商、日期） |
- **指定 DNS**：最後的 IP 是「這次要去問哪一台 DNS 伺服器」。不寫就問系統預設的（`/etc/resolv.conf`）。常見公共 DNS：`1.1.1.1`（Cloudflare）、`8.8.8.8`（Google）、`168.95.1.1`（中華電信）。用途：網站連不上時換一家問，分辨是預設 DNS 有問題還是網站本身掛了。
- **要查的名稱**：就是瀏覽器網址列上的網址。`host` 不認品牌名，一定要完整網域，例如 `google.com`；查不到會顯示 `NXDOMAIN`（網域不存在）。
- 輸出出現 `is an alias for`：代表這個名稱是別名（CNAME），真正的名稱在後面，IP 在下一行。
- 反查回來的名稱常常跟網址不同（例如 8.8.8.8 反查是 `dns.google`），因為那是 IP 擁有者另外設定的機器名稱。

## 六、封包顯示工具：tcpdump

**tcpdump** 抓取並顯示經過網卡的封包，**需要 root**。功能和 Wireshark 相同（檔案格式互通），差別是 tcpdump 是指令介面，適合伺服器；Wireshark 是圖形介面，分析功能較強。

```bash
tcpdump [選項] [過濾條件]
tcpdump -n udp port 53                    # 邊抓邊顯示 DNS 封包
tcpdump -w /tmp/dns.pcap udp port 53      # 存成檔案（-w = write），不顯示在螢幕
tcpdump -n -r /tmp/dns.pcap               # 讀取封包檔（-r = read）
```

| 選項 | 功能 |
| --- | --- |
| `-w 檔名`／`-r 檔名` | 寫入／讀取封包檔 |
| `-n` | 不解析名稱，直接顯示 IP |
| `-i 網卡` | 指定網路介面（`ip a` 查名稱，如 ens33、enp2s0） |
| `-c 數量` | 抓滿幾個封包就自動停止 |
| `-Z root` | 不降低權限，遇到 `Couldn't change ownership of savefile` 時使用 |

**▍演練步驟**

1. root 視窗**先**開始抓：`tcpdump -w /tmp/dns.pcap udp port 53`，出現 `listening on ...` 後不要動。
2. 另一個視窗製造 DNS 查詢：`host www.google.com 8.8.8.8`。要**指定外部 DNS**，否則 Ubuntu 會先問本機的 `127.0.0.53`，流量不經過網卡就抓不到。另一個視窗用一般使用者也可以。
3. 等 1～2 秒，回 root 視窗按 Ctrl+C（太快停止，封包可能還沒寫進檔案）。
4. 讀取：`tcpdump -n -r /tmp/dns.pcap`，會看到 `A? www.google.com.`（查詢）和回傳的 IP（回應）。

> [!warning] 注意事項
> - 只寫檔名、沒寫路徑時，檔案存在**執行 tcpdump 時所在的目錄**。
> - Ubuntu 用 AppArmor 限制 tcpdump 只能讀寫副檔名是 `.pcap`、`.pcapng`、`.cap` 的檔案，或 `/tmp` 底下的檔案；其他檔名會出現 `Permission denied`。
> - 封包檔是**二進位格式**，用 cat 只會看到亂碼，要用 `tcpdump -r` 讀，或傳到電腦用 Wireshark 開。
> - `ping` 不會產生 DNS 封包（直接給 IP、用的是 ICMP）；要抓 ping 的封包，過濾條件改成 `icmp`。

## 七、網路掃描工具：ss、netstat、nmap

| 工具 | 掃誰 | 回答的問題 |
| --- | --- | --- |
| **ss**（socket statistics）／**netstat**（network statistics） | **自己**（在本機裡面看） | 我開了哪些 Port？有哪些連線？是哪個程式？ |
| **nmap**（network mapper） | **別人**（從外面掃） | 那台主機對外開了哪些 Port、跑什麼服務、什麼作業系統？ |
- ss 是取代 netstat 的新工具，選項幾乎一樣；新版 Ubuntu 預設只有 ss，netstat 要另裝 `net-tools`。**熟 ss 就好**。
- 同一台主機，ss 看到在 LISTEN 的 Port，nmap 從外面不一定掃得到（可能只開給 127.0.0.1，或被防火牆擋）。「服務有沒有在跑」看 ss，「外面連不連得到」看 nmap。

**▍ss -antlp**

| 選項 | 意思 |
| --- | --- |
| `-a` | 所有連線 |
| `-n` | 直接顯示數字（IP、Port） |
| `-t` | 只看 TCP（`-u` 只看 UDP） |
| `-l` | 只看 LISTEN（正在等待連線） |
| `-p` | 顯示是哪個程式 |

```
State   Recv-Q  Send-Q  Local Address:Port   Peer Address:Port  Process
LISTEN  0       4096          0.0.0.0:22          0.0.0.0:*     users:(("sshd",pid=1001,fd=3))
LISTEN  0       511         127.0.0.1:3306        0.0.0.0:*     users:(("mysqld",pid=1200,fd=20))
```

| 欄位 | 意思 |
| --- | --- |
| **State** | 連線狀態：LISTEN = 等待連線、ESTABLISHED = 已建立連線 |
| **Local Address:Port** | **我方**的 IP 和 Port |
| **Peer Address:Port** | **對方**的 IP 和 Port。LISTEN 時還沒有人連進來，所以顯示 `*`；連線建立後才會出現對方的位址 |
| **Process** | 哪個程式在使用、PID 多少 |

**Local Address 的 IP 怎麼看**

- `0.0.0.0:22`、`[::]:22`、`*:22`：所有網卡都接受連線，**外面連得到**。
- `127.0.0.1:3306`：**只有本機自己**能連，外面連不到。
- netstat 的欄位名稱不同：`Foreign Address` = 對方、`PID/Program name` = 程式。
- 找出誰佔用某個 Port：`ss -antlp | grep :80`

**▍nmap**

```bash
nmap [選項] 主機名稱或IP
```

| 選項 | 功能 |
| --- | --- |
| `-p` | 指定掃描的 Port 範圍，例 `nmap -p 20-80 192.168.0.100` |
| `-O` | 偵測**作業系統** |
| `-sn` | 只看主機在不在（ping 掃描），不掃 Port，例 `nmap -sn 192.168.0.1-100` |
| `-sV` | 偵測服務與**版本** |
| `-A` | 全面掃描：Port、服務版本、作業系統等 |
- 不加選項（`nmap IP`）會掃**最常見的 1000 個 Port**
- 可以掃整個網段：`nmap -sn 192.168.0.0/24`（找出網段裡有哪些設備在線上）
- `-O` 要 root 才能用

**結果怎麼看**

```
PORT   STATE   SERVICE
22/tcp open    ssh
80/tcp closed  http
```

| STATE | 意思 |
| --- | --- |
| `open` | 有服務在聽，連得到 |
| `closed` | 主機有回應，但這個 Port 沒有服務 |
| `filtered` | 被防火牆擋住，不知道有沒有開 |

**實務常見用法**

- 確認自己的伺服器對外只開了該開的 Port：`nmap 自己的IP`
- 找網段裡有哪些設備：`nmap -sn 192.168.0.0/24`
- 查服務版本是不是太舊、有漏洞：`nmap -sV IP`

> [!warning]
> nmap 只能掃**自己的主機或有授權的網路**，未經同意掃描他人主機可能違法。

## 八、網路監看工具：pktstat、iftop、bmon

三個都是**即時監看網路流量**，差別在分類的角度：

| 工具 | 依什麼分類 | 回答的問題 |
| --- | --- | --- |
| **pktstat**（packet statistics） | **服務** | 流量是哪種服務在用？（HTTP、DNS、SSH…） |
| **iftop**（interface top） | **連線兩端的主機** | 網路版的 top：流量是**誰跟誰**之間在傳？ |
| **bmon**（bandwidth monitor） | **網路介面** | 這張網卡總共進出多少？有統計與圖表 |

> [!tip]
> **比喻**（監看高速公路車流）：pktstat 依**車種**統計、iftop 依**起點和終點**統計、bmon 只看**總車流量**畫成圖表。
> 實務上只熟一個的話選 **iftop**，排查「誰在狂吃頻寬」最有用。

**▍iftop 畫面怎麼看**

```
ubuntu2604ios   =>  192.168.28.1     1.66Kb  1.49Kb  4.52Kb
                <=                    416b    291b   4.41Kb
```

- `=>` 本機送出去的流量、`<=` 從對方收進來的流量。
- 右邊三個數字：最近 **2 秒、10 秒、40 秒**的平均速率，單位是 bit（Kb = kilobits/秒）。
- 判斷連線「現在」有沒有在傳，看**第一欄（2 秒）**。程式停掉後，連線會留在清單上直到 40 秒平均也變 0 才消失。
- 最上面是流量刻度尺，最下面 TX = 送出、RX = 收到、TOTAL = 合計，cum = 累計、peak = 最高峰。
- 常用按鍵：`n` 切換主機名稱／IP、`p` 顯示 Port、`t` 切換顯示方式、`q` 離開。
- 常用寫法：`iftop -n -i ens33`（`-n` 不反查名稱、`-i` 指定網卡）。

**▍其他**

- **speedometer**：用圖形顯示網卡傳輸速度，`speedometer -r ens33 -t ens33`（`-r` 接收、`-t` 傳送），也能看檔案下載進度。
- **iperf3**：測兩台主機之間的實際頻寬，一台 `iperf3 -s` 當伺服器，另一台 `iperf3 -c 伺服器IP` 測試。
- 這類工具畫面較寬，終端機視窗太小時會顯示不完整。
