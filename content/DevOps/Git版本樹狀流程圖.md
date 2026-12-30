---
title: Git 版本樹狀流程圖
date: 2026-12-17
tags: [學習筆記, DevOps, Git]
---

由上而下＝時間順序；每個節點＝一筆 commit，右邊是產生／處理它的指令。圖分上下兩半。

回到指令筆記：[[DevOps/Git指令整理|Git 指令整理]]

**上半：CKC102-notes**（個人部落格，1-1～5-2＋收尾）
- 藍：main（網站）
- 綠：newver1（5-1，已合併）
- 紅：mistake1（5-2，已刪除）
- 黃點：GitHub 網頁上的 commit

**下半：team-blog-directory**（小組協作，6-1、6-2；Gou935 組長＋Melvin）
- 藍：main
- 綠：add-Melvin、紫：add-Gou935（6-1，改不同檔案 → 沒衝突）
- 青：fix-Melvin、橘：add-Gou935-2（6-2，同一處 → 衝突）

![[Git版本樹狀流程圖-20261217.svg]]
