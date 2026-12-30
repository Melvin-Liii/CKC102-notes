---
title: "環境安裝：Linux server, Cent OS"
date: 2026-12-30
tags: [學習筆記, Linux Basic]
---

**CentOS** 及**Ubuntu**安裝好之後的初始操作。

## 一、測試網路

```bash
ping 8.8.8.8          # 測試能不能連到外網（8.8.8.8 是 Google 的 DNS）
ping -c 4 8.8.8.8     # 只送 4 次就自動停止
ip a                  # 查看這台機器的 IP 位址
```

- Linux 的 `ping` 會**一直跑不會自己停**，這點和 Windows 不一樣（Windows 預設送 4 次就停）。
- 按 **`Ctrl + C`** 會**中止**指令，ping 停下來後會印出統計結果（送了幾個封包、遺失幾個）。

## 二、幫 root 設定密碼

1. 用 **user** 登入，輸入 user 的密碼（123）。
2. 輸入 `sudo passwd root`。
3. 輸入 **root 的新密碼**（123456），共要輸入兩次。

**畫面範例**

```bash
[user@centos ~]$ sudo passwd root
[sudo] password for user:         ← 先輸入 user 自己的密碼（123）
New password:                     ← 輸入 root 的新密碼（123456）
Retype new password:              ← 再輸入一次確認
passwd: all authentication tokens updated successfully.
```

**★ sudo 是什麼**

- **sudo = superuser do**：用最高管理者（root）的權限，執行**這一個指令**。
- 一般使用者直接打 `passwd root` 會被拒絕，加上 `sudo` 才有權限。
- sudo 問的是**自己（user）的密碼**，不是 root 的密碼。
- 只有被加進管理者群組的使用者才能用 sudo（CentOS 是 `wheel` 群組，Ubuntu 是 `sudo` 群組）。
- 其他常見用法：`sudo dnf install vim`（安裝軟體）、`sudo reboot`（重新開機）。

## 三、Ubuntu Server

Ubuntu 安裝完也是一樣的步驟，差別在：

|  | CentOS | Ubuntu |
| --- | --- | --- |
| 提示字元長相 | `[user@centos ~]$` | `user@ubuntu:~$` |
| root 預設狀態 | 安裝時可以直接設定 root 密碼 | root **預設停用**，一定要用 `sudo passwd root` 設密碼後才能用 |
| 能用 sudo 的群組 | `wheel` | `sudo` |
| 安裝軟體 | `sudo dnf install …` | `sudo apt install …` |
