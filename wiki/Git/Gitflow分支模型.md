---
title: Gitflow 分支模型
aliases: [常用分支名稱與Gitflow, Gitflow, master, develop, feature, release, hotfix]
tags: [類型/概念, 課程/Git, 主題/版本控管]
source: https://app.notion.com/p/3d7ccd4416208033a00dd037052f8e90
updated: 2026-12-14
description: Gitflow 五種分支：master、develop、feature、release、hotfix 的用途與合併方向。
---

## 整體流程
**feature（開發）→ develop（整合）→ release（最後測試收尾）→ master（正式上線）**
上線後出包 → 另外開 **hotfix** 緊急處理

```mermaid
flowchart LR
  F[feature/功能名稱] -->|完成後合併| D[develop]
  D -->|準備出版本| R[release]
  R -->|測試通過| M[master]
  R -.->|測試期間的修改| D
  M -->|上線後出包| H[hotfix]
  H --> M
  H -.-> D
```

| 分支 | 從哪切出 | 用途 | 合併到 |
|---|---|---|---|
| **master** | — | 正式上線、穩定版本；**不可以**直接 commit | — |
| **develop** | master | 所有新功能的整合基礎；通常也不直接 commit | release |
| **feature** | develop | 開發單一新功能，命名 `feature/功能名稱` | develop |
| **release** | develop | 上線前**最後測試與收尾**，不開發新功能；問題直接在這修 | master＋develop |
| **hotfix** | master | 上線後緊急修復 | master＋develop |

- 合併進 master 的那一刻，就等於正式發布
- release 和 hotfix 都要**同時合併回 develop**，避免問題再發生

## 相關
- [[分支建立切換合併]]
- [[衝突解決]]
