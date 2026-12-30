---
title: "Cloudformation"
date: 2026-12-30
tags: [學習筆記, AWS]
---

> [!tip] 建立 → 安全修改 → 加權限和主機 → 部署前檢查 → 接手舊資源
> IaC = Infrastructure as Code（基礎設施即程式碼）：用設定檔來建立和管理基礎設施的概念，CloudFormation 是 AWS 實現這個概念的工具。

![[AWS/assets/cloudformation-architecture.svg]]

CloudFormation 大架構圖：從寫範本到接手舊資源

## 1. 建立：用設定檔建出 VPC 和 S3

寫一份 YAML，交給 CloudFormation，它會建立一個堆疊，裡面有 VPC、S3 等資源。

| 名詞 | 意思 |
| --- | --- |
| Template 範本 | 設計圖，寫「最後要長什麼樣子」，不是寫步驟（宣告式） |
| Stack 堆疊 | 照範本建出來的一整組資源，一起建立、更新、刪除。建立失敗預設全部退回（Rollback） |
| Resource 資源 | 堆疊裡的每一項，例如 VPC、子網路、S3 |

**範本的三個重要區塊**

```yaml
Parameters:                    # 參數：建立時可以填的變數
  ProjectName:
    Type: String               # 這裡的 Type 是資料類型
    Default: course-site

Resources:                     # 資源：要建的東西，唯一必填的區塊
  AppVPC:                      # 自己取的名稱，不能重複
    Type: AWS::EC2::VPC        # 資源類型，固定格式 AWS::服務::資源
    Properties:                # 資源的設定，等於主控台填的欄位
      CidrBlock: 10.0.0.0/16
  PublicSubnet:
    Type: AWS::EC2::Subnet
    Properties:
      VpcId: !Ref AppVPC       # 引用 VPC，所以會先建 VPC 再建子網路
      CidrBlock: 10.0.1.0/24

Outputs:                       # 輸出：建完後要顯示的資料
  VpcId:
    Value: !Ref AppVPC
```

YAML 靠縮排分層，只能用空白，不能用 Tab。

**常用語法**

| 語法 | 用途 | 例子 |
| --- | --- | --- |
| `!Ref` | 拿預設值，通常是 ID；用在參數就拿參數的值 | `!Ref WebInstance` → 執行個體 ID |
| `!GetAtt` | 拿指定的屬性 | `!GetAtt WebInstance.PublicIp` → 公有 IP |
| `!Sub` | 把變數塞進字串 | `!Sub "${ProjectName}-vpc"` → course-site-vpc |
| `DependsOn` | 沒有直接引用時，手動指定先後 | IGW 掛上 VPC 後，才建對外路由 |

**子網路怎樣才算「公有」**

關鍵是路由：路由表有 `0.0.0.0/0 → IGW`，而且關聯到這個子網路。主機另外還要有公有 IP，安全群組也要開放 port，外面才連得進來。

## 2. 安全修改：Change Set 和 Drift

改之前用變更集預覽，改之後用 Drift 檢查有沒有人偷改。

**變更集流程**：改範本 → 建立變更集（只預覽，沒有改）→ 看動作和取代 → 執行變更集（這時才真的改）

| 欄位 | 怎麼看 |
| --- | --- |
| 動作 | `Add` 新增、`Modify` 修改、`Remove` 移除 |
| 取代 `False` | 原地修改。例：開啟 S3 版本控制 |
| 取代 `True` | 建新的、換掉舊的，ID 會變，資料可能不見。例：改 VPC 網段 |
| 取代 `Conditional` | 要看實際情況，執行前先查清楚 |

> [!warning]
> 一定要上傳**整份**範本。新範本少寫了某個資源，會被當成不要了而刪除。上傳時要選「取代現有範本」，不然用的還是舊的。

**Drift（漂移）**

- **意思**：實際的資源跟範本寫的不一樣，通常是有人直接去主控台改
- 要自己按「偵測漂移」才會檢查，偵測只找差異，不會自動修
- **狀態**：堆疊 `DRIFTED`、資源 `MODIFIED`（被改）或 `DELETED`（被刪），一致是 `IN_SYNC`
- **處理**：手動改錯就把資源改回來；手動改的才對，就把範本改成一致。改完要重新偵測
- **限制**：不是每種資源都支援。這堂課 10 項資源只列出 8 項

## 3. 加上權限和主機

EC2 要讀 S3，就把 IAM Role 裝進 InstanceProfile，再掛到 EC2。

**為什麼用 Role**：金鑰寫在主機裡，外洩就完了。用 Role 的話，AWS 會自動給臨時憑證。

```yaml
AppRole:
  Type: AWS::IAM::Role                      # 權限內容
  Properties:
    AssumeRolePolicyDocument:               # 信任政策：「誰」可以用這個角色
      Version: "2012-10-17"
      Statement:
        - Effect: Allow
          Principal:
            Service: ec2.amazonaws.com      # 只有 EC2 可以用
          Action: sts:AssumeRole
    ManagedPolicyArns:                      # 權限政策：可以「做什麼」
      - arn:aws:iam::aws:policy/AmazonS3ReadOnlyAccess   # 只能讀 S3
AppInstanceProfile:
  Type: AWS::IAM::InstanceProfile           # 證件套，寫在同一份 YAML 裡
  Properties:
    Roles:
      - !Ref AppRole                        # 把 Role 裝進來
WebInstance:
  Type: AWS::EC2::Instance
  Properties:
    ImageId: !Ref LatestAmiId               # 用 SSM 參數自動查最新 AMI，換區域也能用
    IamInstanceProfile: !Ref AppInstanceProfile   # 掛 InstanceProfile，不能直接掛 Role
    UserData: ...                           # 第一次開機自動執行的腳本
```

- 主控台建 EC2 用的 Role 時，InstanceProfile 會自動建好；寫範本要自己寫
- 部署時要勾選 IAM 確認，也就是 `CAPABILITY_IAM`，它不是寫在範本裡。範本有自己指定 IAM 名稱時，要用 `CAPABILITY_NAMED_IAM`
- **最小權限**：`AmazonS3ReadOnlyAccess` 可以讀所有 S3，實務上會限制只能讀特定的儲存貯體

## 4. 部署前檢查：cfn-lint

部署前先看設定檔有沒有寫錯，它不會建立或修改任何資源。

```bash
cfn-lint v2_typo.yaml            # 報 E1020：引用了不存在的名稱（PublicSubnt 少一個 e）；155:7 是第 155 行、第 7 個字元
cfn-lint v2_with_role_ec2.yaml   # 沒有任何輸出就是通過
```

| 抓得到 | 抓不到 |
| --- | --- |
| 名稱拼錯、欄位或 Type 寫錯、漏填必填欄位 | 架構設計錯誤、帳號權限不足、S3 名稱被別人用掉 |

## 5. 接手舊資源：IaC 產生器

前輩手動建的資源沒有紀錄，就掃描現有資源，反推出 YAML 設定檔。S3 只是這次的例子。

**流程**：掃描（選特定類型）→ 用標籤找，篩選勾選 → 產生 YAML（這是草稿）→ 整理（改名、cfn-lint）→ 匯入堆疊，開始納管

- 已經由堆疊管理的不能勾，避免兩份範本管同一個資源
- 範本預設帶 `DeletionPolicy: Retain`：刪堆疊時保留資源，避免誤刪舊資料
- **限制**：只看得到 AWS 層的設定，看不到 EC2 裡裝了什麼、S3 裡有什麼檔案

## 6. 收尾刪除

1. 刪掉 IaC 產生器的範本
2. 刪掉手動建的 S3，它不屬於堆疊，要自己刪
3. 先清空堆疊裡的 S3（含歷史版本），不然刪堆疊會失敗
4. 刪除堆疊，13 項資源一次刪掉

| DeletionPolicy | 刪堆疊時 |
| --- | --- |
| `Delete` | 資源一起刪，多數資源的預設 |
| `Retain` | 保留資源 |
| `Snapshot` | 先做快照再刪，EBS、RDS 這類才支援 |

## 7. 考前速記

| 看到這種情境 | 答案 |
| --- | --- |
| 更新前想知道會不會重建資源 | Change Set |
| 想知道有沒有人手動改過資源 | Drift Detection |
| EC2 要存取 S3，又不能放金鑰 | IAM Role（用 InstanceProfile 掛上） |
| 部署含有 IAM 的範本被擋下 | 加上 `CAPABILITY_IAM` |
| 刪堆疊時要保留資料庫或 S3 | `DeletionPolicy: Retain` |
| 同一份範本要部署到多個帳號、多個區域 | StackSets（課堂沒教，常考） |
| 一個堆疊要用另一個堆疊的輸出 | Export ＋ `!ImportValue`（課堂沒教，常考） |

| 堆疊狀態 | 意思 |
| --- | --- |
| `CREATE_COMPLETE`／`UPDATE_COMPLETE` | 建立或更新成功 |
| `ROLLBACK_COMPLETE` | 建立失敗，已經退回。這個堆疊只能刪掉重建 |
| `UPDATE_ROLLBACK_COMPLETE` | 更新失敗，已退回更新前的狀態，堆疊還能用 |
| `DELETE_FAILED` | 有資源刪不掉，常見原因是 S3 沒有清空 |
