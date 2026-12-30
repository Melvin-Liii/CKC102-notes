---
title: "K8s模擬器-kind(知道就好)"
date: 2026-12-30
tags: [學習筆記, Kubernetes, K8s]
---

kind = **K**ubernetes **IN** **D**ocker：用 Docker container 當 K8s 的節點，一台電腦就能快速架出多節點叢集（講義 Lab10）。

## 安裝與建立叢集

```bash
wget http://60.249.194.183:9999/tibame/k8s1/kind_setup.tgz   # 從老師的伺服器下載 kind 安裝包
tar zxvf kind_setup.tgz                                       # 解壓縮；z = gzip，x = 解開，v = 顯示過程，f = 指定檔案
cd kind_setup ; cp -av kind /usr/local/bin                    # 進資料夾，把 kind 複製到 /usr/local/bin，之後在哪都能直接打 kind（; = 做完接著做下一個）
source <(kind completion bash)                                # 開啟 kind 指令的 Tab 自動補完（只在目前終端機有效）
kind create cluster --config kind-three-node-cluster.yaml     # 照設定檔建立 1 個 master + 2 個 worker 的叢集
kubectl get nodes                                             # 確認 3 個節點都是 Ready
```

## 老師省略的步驟：安裝 kubectl

講義第 2、3 步，在下載後、解壓縮前執行。老師省略是因為 master 已經用 `runk8s-1.24.sh` 裝好 kubectl；換一台還沒有 kubectl 的主機才需要做。

```bash
cat <<EOF > /etc/yum.repos.d/kubernetes.repo   # 建立 K8s 套件庫設定檔，下面到 EOF 為止的內容會寫進這個檔案
[kubernetes]
name=Kubernetes
baseurl=https://pkgs.k8s.io/core:/stable:/v1.24/rpm/
enabled=1
gpgcheck=1
gpgkey=https://pkgs.k8s.io/core:/stable:/v1.24/rpm/repodata/repomd.xml.key
EOF
yum install kubectl-1.24.0 -y                  # 安裝 1.24.0 版的 kubectl（要跟 kind 建的叢集版本一致）
```

- `cat <<EOF > 檔案`：把下面幾行一直到 `EOF` 的內容寫進指定的檔案；中間那幾行不能加 # 說明，否則也會被寫進去
- 講義 PDF 裡 gpgkey 的網址被斷成兩行，要接回同一行：`.../repodata/repomd.xml.key`

## 切換叢集

kind 建好後會自動把 kubectl 切到 kind 的叢集（kind-kind），這時 `kubectl get nodes` 看到的是 kind-control-plane、kind-worker、kind-worker2，不是原本的 master、node1、node2。

```bash
kubectl config get-contexts                               # 列出可以操作的所有叢集，打 * 的是目前在用的
kubectl config use-context kubernetes-admin@kubernetes    # 切回原本 kubeadm 架的叢集（名稱以上一行列出的為準）
kubectl config use-context kind-kind                      # 切到 kind 的叢集
```

## 其他常用指令

```bash
kind get clusters      # 列出目前有哪些 kind 叢集
kind delete cluster    # 刪除叢集
```

## 注意事項

- kind 用 Docker container 當節點，執行前 Docker 要正常在跑（`systemctl status docker` 是 active）
- YAML 裡的 `kind: Pod` 是「資源種類」，跟 kind 這個工具無關
