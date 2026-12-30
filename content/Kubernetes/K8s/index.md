---
title: "K8s"
date: 2026-12-30
tags: [學習筆記, Kubernetes, K8s]
---

## 三種架 K8s 的方式

| 方式 | 節點是什麼 | 適合 |
| --- | --- | --- |
| kubeadm（Vagrant 架的那套） | 真的 VM 或實體機 | 最接近正式環境 |
| minikube（Lab7） | 單一 VM 或 container | 個人學習、快速練習 |
| kind（Lab10） | Docker container，可多節點 | 快速測試多節點叢集 |

## K8s 叢集架構

![[Kubernetes/assets/k8s_architecture_v2.svg]]

K8s 叢集架構：master 管理，節點跑 container

重點：所有元件都透過 **API Server** 溝通，彼此不直接聯絡；只有 API Server 能讀寫 etcd。

| 指令 | 管什麼 | 什麼時候用 |
| --- | --- | --- |
| kubectl | 整個 K8s 叢集（跟 API Server 講話） | 日常部署、查看、刪除 pod |
| nerdctl | 一台節點上的 containerd（用法跟 docker 指令一樣） | 某台節點有問題時除錯；用它開的 container K8s 不會管 |

## master（控制平面）

| 元件 | 負責什麼 | VMware 類比 |
| --- | --- | --- |
| API Server | 唯一窗口（6443 port），kubectl 和所有元件都透過它的 REST API 操作叢集 | vCenter 的管理介面 |
| etcd | 存放叢集所有狀態的資料庫；壞掉可用備份還原整個叢集 | vCenter 的資料庫 |
| Controller Manager | 比對預期狀態和實際狀態，不一樣就自動修正（自癒） | HA |
| Scheduler | 幫新的 pod 挑一台最適合的節點（只決定放哪，不負責跑） | DRS |

## 工作節點（node1、node2）

| 元件 | 負責什麼 | VMware 類比 |
| --- | --- | --- |
| kubelet | 工地主任：接收 master 的指令、叫 runtime 跑 container、每 10 秒回報狀態、做健康檢查 | ESXi 上的 vCenter 代理程式 |
| kube-proxy | 網路總機：把送到 Service 的流量轉給後面的 pod，並平均分攤（負載平衡） | 負載平衡器 |
| containerd | container runtime，真正把 container 跑起來（K8s 1.24 起不經過 Docker） | ESXi 本身 |
| pod | K8s 裡跑 container 的最小單位，同一個 pod 裡的 container 共用一個 IP | ESXi 上的 VM |

## 建立 pod 的流程（以「我要 3 個 webserver」為例）

1. 你下 `kubectl apply`，API Server 收下需求寫進 etcd
2. Controller Manager 發現「應該 3 個、現在 0 個」，要求建立 pod
3. Scheduler 幫每個 pod 挑節點，寫回 etcd
4. 該節點的 kubelet 看到分配給自己的 pod，叫 containerd 下載 image、啟動 container
5. kube-proxy 讓別人可以透過 Service 連到這些 pod
6. 之後 pod 掛了，Controller Manager 會自動補一個

1. [[Kubernetes/K8s/K8s模擬器-minikube(知道就好)|K8s模擬器-minikube(知道就好)]]
2. [[Kubernetes/K8s/K8s模擬器-kind(知道就好)|K8s模擬器-kind(知道就好)]]
3. [[Kubernetes/K8s/Vagrant|Vagrant]]
