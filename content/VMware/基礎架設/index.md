---
title: "基礎架設"
date: 2026-12-30
tags: [學習筆記, VMware, 基礎架設]
---

**AD** 是帳號管理中心，負責管理網域裡的使用者帳號、密碼、電腦和權限，裝了 AD 的伺服器叫網域控制站（DC）。

**DNS** 跟 AD 裝在同一台，用來把名稱轉成 IP（A 紀錄，正向查找），或把 IP 轉回名稱（PTR 紀錄，反向查找）。  
**ESXi** 是實際跑虛擬機的 Hypervisor，負責把實體的 CPU、記憶體、儲存和網路分配給虛擬機使用。  
**vCenter** 則是集中管理兩台 ESXi，vMotion、DRS、HA 這些功能也要透過它才能使用。

**AD、ESXi 和 vCenter 的虛擬網卡都接在我們建立的虛擬網路（假設是 VMnet13）上，虛擬網卡和虛擬網路都是 VMware Workstation Pro 提供的。**

1. [[VMware/基礎架設/前置作業環境設定(含虛擬網卡)|前置作業環境設定(含虛擬網卡)]]
2. [[VMware/基礎架設/AD DNS|AD/DNS]]
3. [[VMware/基礎架設/ESXi|ESXi(Version6.X)]]
4. [[VMware/基礎架設/vCenter|vCenter(Version6.X)]]
