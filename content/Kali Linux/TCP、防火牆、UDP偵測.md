---
title: "TCP,防火牆,UDP偵測"
date: 2026-12-30
tags: [學習筆記, Kali Linux]
---

三種偵測都是對目標發 TCP／UDP 封包，再看**回什麼旗標或 ICMP** 判斷。目標多在外網，所以都用 `sr`（Layer 3）。

## TCP 服務偵測（送 SYN，看回應旗標）

判斷：回 **SA**（SYN+ACK）＝ port 開；回 **RA**（RST+ACK）＝ port 關。用 `flags="S"` 是半開掃描（不完成三方交握，較隱密）。

**1：哪些 TCP 常見服務（port）於 168.95.1.1 開啟**

```python
target = "168.95.1.1"
tport = [21, 22, 80, 53, 443, 8080, 5900]
askTcp = IP(dst=target)/TCP(sport=2468, dport=tport, flags="S")
ans, unans = sr(askTcp, timeout=5, inter=0, verbose=0)
ans.show()
```

- `tport = [...]`：指定要掃的常見服務 port 清單
- `askTcp = ...flags="S"`：送 SYN；`sport=2468` 是固定來源 port
- `sr(...)`：L3 發＋收；`ans.show()` 看哪些 port 回 SA（＝開）

**2：[www.coolpc.com.tw](http://www.coolpc.com.tw) 有哪些 TCP 服務**

```python
target = "www.coolpc.com.tw"
tport = (1, 1024)
askTcp = IP(dst=target)/TCP(sport=RandShort(), dport=tport, flags="S")
ans, unans = sr(askTcp, timeout=5, inter=0, verbose=0)
ans.show()
```

- 跟題目1的差別：`target` 用網域名稱；`tport=(1, 1024)` 掃整段 well-known ports；`sport=RandShort()` 來源 port 隨機（較不易被認出是掃描）

## 防火牆偵測（還沒三方交握時故意送 ACK，看有沒有回）

判斷：  
回 **R**（RST）＝ 沒防火牆（unfiltered）  
**沒回應**＝ 有防火牆（filtered，封包被吃掉）。這裡是測「有沒有被過濾」，不是測 port 開關。

**題目：偵測主機 192.168.0.200 是否有防火牆**

```python
target = "192.168.0.200"
tport = [80, 100, 443]
askFw = IP(dst=target)/TCP(dport=tport, flags="A")
ans, unans = sr(askFw, timeout=5, inter=0, verbose=0)
ans.show()
ans[0]
```

- `flags="A"`：送 ACK（沒建立連線就送 ACK 是不正常封包，用來試防火牆反應）
- 有回 **R** 的 port ＝ 沒被防火牆擋；沒回的（在 `unans`）＝ 被防火牆過濾
- `ans[0]`：抽第一組出來細看

## UDP 服務偵測（要夾帶資料）

判斷：回 **UDP** ＝ 開；回 **ICMP type3 code3**（port unreachable）＝ 關；**沒回**＝ open｜filtered（不確定，又慢）。

**題目：哪些 UDP 常見服務於 168.95.1.1 開啟**

```python
target = "168.95.1.1"
tport = (1, 128)
askUdp = IP(dst=target)/UDP(sport=RandShort(), dport=tport)/"TEST"
ans, unans = sr(askUdp, timeout=5, inter=0, verbose=0)
ans.show()
```

- 最後的 `/"TEST"` 是**夾帶的資料**
    - **為什麼要夾帶**：UDP 沒有連線握手，很多服務收到**空封包不會回應**，塞資料才比較可能逗出回應（理想上要塞該服務看得懂的資料，掃特定服務才準）。空的 UDP 常常什麼都掃不到。
- `sr(...)`：發＋收；`ans` 裡回 UDP 的＝開、回 ICMP 不可達的＝關；沒回的在 `unans`（open｜filtered）

> **三種偵測對照（背這個）**
> TCP 掃 port：送 **S** → 回 SA 開 ／ RA 關
> 防火牆：送 **A** → 回 R 沒防火牆 ／ 沒回 有防火牆
> UDP：送 **UDP＋資料** → 回 UDP 開 ／ 回 ICMP 不可達 關 ／ 沒回 不確定
