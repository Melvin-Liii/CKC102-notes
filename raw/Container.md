container就是虛擬機
container的生命週期
拉近container的image.(映象檔)
用container的image.(映象檔) 開container
連進去container: 管理者進入或使用者網路應用
檢測container
container會在本地端備份一個檔案(像VM機器的vmdk檔)



docker log <container ID>
docker exec -it web sh
exec :進container 開一個process
-it: 進交互模式
web:
sh:


docker pull marcelomusza/mulzatech-doom   # 名稱是「作者帳號/映像檔」，沒寫標籤＝latest
docker images                             # 確認有拉到
docker image inspect marcelomusza/mulzatech-doom --format '{{.Config.ExposedPorts}}' # 印出 map[80/tcp:{}] 就是 80
docker run -d --name doom -p 8082:80 marcelomusza/mulzatech-doom
#  --name doom   取名 doom
#  -p 8082:80    主機挑 8082（8080 被 web 佔走了），右邊填第 2 步查到的 port
docker ps        # doom 的 STATUS 是 Up
docker rm -f doom                          # 刪容器
docker rmi marcelomusza/mulzatech-doom     # 不玩了，連映像檔一起刪，省 Codespace 空間

docker run -d --name web -p 8080:80 -v "$PWD/site":/usr/share/nginx/html nginx
-v "HOST資料夾位置" :本地端位置
-v  "$PWD/site"  :  /usr/share/nginx/html
    主機的資料夾        容器裡的資料夾


主題3
3-1
透過docker file, 輸出成一張包起來的image, 裡面有nginx(網頁伺服器)和html檔，用這個整包的檔開一個container
透過docker file, 輸出成一張包起來的image：
docker build -t study-blog:v1 .(指令格式是?)
用作出來的映象檔去跑
ocker run -d --name blog -p 8080:8080 study-blog:v1
3-2
在某些硬體設備較低的情況下，image檔不能太大，所以映像檔要瘦身與加速
docker images study-blog   #看這包image多大
docker build -t study-blog:v1 .  #重新做一次image
新增.dockerignore，裡面輸入不想被包進image的檔案

新增 Dockerfile.site  這邊寫著檔案的設定，裡面打：(這段我完全不懂，需解釋)
FROM node:22-slim AS build 
WORKDIR /usr/src/app 
COPY package.json package-lock.json ./ 
RUN npm ci 
COPY . . 
RUN npx quartz build 
FROM nginx:alpine 
COPY --from=build /usr/src/app/public /usr/share/nginx/html

docker build -f Dockerfile.site -t study-blog:v2 .  用新建好的檔案設定在做一個image
docker images study-blog  看大小
docker run -d --name site -p 8081:80 study-blog:v2   重新安裝新的image檔

4-1
網頁註冊docker hub
docker login   用自己的帳號登入
docker tag study-blog:v2 你的帳號/study-blog:v2     貼上自己的帳號當收件地址(push的位置)
docker image 看一下有沒有多出一行
docker push 你的帳號/study-blog:v2   推上docker hub
docker run -d -p 8080:80 你的帳號/study-blog:v2    從ducker hub上面pull下來
docker logout  練完後登出

4-2





即興LAB
用docker取代昨天做github時的test跟build 產生新的image
丟到docker hub上面
再從本地電腦下載下來
開一個port讓使用者可以登入


