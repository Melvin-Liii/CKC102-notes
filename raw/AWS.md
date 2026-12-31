1.預算管理&權限
2.開發：把程式碼從Github拉到codespace，並用git log看一下commit版次
3.docker化
4.S3(Simple storage service)：AWS 的雲端檔案倉庫，可以把它想成一個雲端硬碟
  上傳資料(object)到雲端，建立一個資料庫(bucket)，存放在裡面
  搜尋bucket location, bucket種類, 資料備份, 


費用計算：檔案大小、存取頻率
    
成本標籤
    儲存成本、操作成本

資料加密
    像房東有每位租客的鑰匙，一般是不會隨便開的，但技術上他可以開每間房門。對於企業來說這是不安全的(企業有機房就要符合標準ISO27001)，為了符合標準，金鑰不能在別人(房東)手上。
     S3 standard：鑰匙在房東(AWS)手上，門鎖從來沒換過，前租客可能還可以開。
     S3-KMS-PKMS：鑰匙跟金鑰是我們自己換的。管理也在企業自己手上。
     S3-client：
資料保護
    要有資料復原方案：Version1,2,3,4,5



5.環境打造

VPC：公司自己的一整個私有網路，例如 10.0.0.0/16
網際網路閘道（IGW）VPC 對外的那台邊界路由器
可用區域（AZ）同一個城市裡的不同機房。分兩個機房放，一個壞了另一個還在
安全群組套在主機上的防火牆，類似 ACL，決定哪些埠可以連進來

6.部屬上雲端
7.雲端監控
8.行為監控
9.

考題：
公司在台北，伺服器應該要在台北，S3應該也要掛台北，但我們現在預設S3在雪梨，EC2跟S3要連線要國際流量費用


AWS的VPC
     定義一個最大的網路環境：network
    Gateway  AWS叫internet gateway
    subnet網段
    樓層告示牌：route，AWS叫route table
    只能去特定樓層的門禁卡：NACL network control list
    樓層的保全系統：EC2 虛擬機的防火牆-Security group
    進到家裡：虛擬機EC2
完整流程：internet gateway -> network -> route table -> NACL -> subnet -> SG -> EC2
過route table後，進NACL前會經過一個流量紀錄：
    AWS預設不做流量紀錄，因為一天訪問的IP太多了，但我們要找駭客，所以要開。
    VPC flow logs
通過NACL到達公網段security group：
私網段：
    要連外面要NAT gateway
    因為S3不在VPC內，但私網段在VPC內，私網伺服器要連S3要特別出公網繞一圈，想要直接從VPC直連S3就要開VPC endpoint。
    實務上：企業會有需求封包不想出內網。
VPC間內網串接：要跟其他廠的VPC串接怎麼辦
    pearing connection
    實務上應用：跟第三方合作公司串接
組織內VPC共享：VPC sharing
    一家公司如果有很多不同的app散落在各處，要如何整合？ VPC sharing


機器規格：
	t3：表示應用場景。
		t系列：只有有訪問者時才會醒，沒人就休眠
	還有其他很多系列都有自己的功能：x,I,G,P等等

EBS：
	硬碟空間越大，讀寫能力越強->缺點：綑綁銷售，很多公司為了高效能買很大的空間浪費錢

Tag：
	帳務：allocation cost by tag

	權限：

彈性外部IP：Elaster IP


即興LAB：開通AWS config

到目前總共在幹嘛
在AWS account先設了預算
因為塞了很多案子所以成本很難估算，為了好估算先對各項目貼項目標籤
後來又探討關於專案的成員和權限
接著是Data的部分
資料的權限保護
那程式要怎麼步道雲端上呢？要先有網路環境的規劃，網路環境包含生產用的網路環境和開發測試用的網路環境，Default BBC不要用，不然之後會串不起來。
接著要把軟體部屬到兩個環境，在兩個環境內建伺服器。
那軟體要怎麼部屬上去？一連串的git版本控制指令
	1.專案初始化 git init
	2.數值保護 gitignore
	3.自動化部屬安裝 github action
	4.處裡分支問題：git add加進暫存區 -> git commit封裝區域 ->git push 推到遠端
	5.推到main上
	6.同仁要開發要先抓整條下來後開分支去修改：git clone , git pull
	7.改好後他要發上來要先發PR，等同意
	8.合併到main裡面：git merge
	9.我要把最新版本的分支抓下來：git fetch, git pull
	10.抓下來後發現有衝突，要解決
	11.解決後就近到測試(docker)、封裝、儲存(docker hub)、部屬
	12.部屬到本地端後資源的監控：prometheus

建好後兩個伺服器之間的關係，以及資料庫S3，要怎麼連線，牽掣到EC2權限的問題。
現在可以給人用了，那有人用就會有問題，我要怎麼知道有問題：Cloudwatch，蒐集了軟硬體了問題，軟體可以做量化Filter分析放到Dahboard
那我要怎麼記錄這些問題：cloudtrail，可以從這邊做復盤的動作。

