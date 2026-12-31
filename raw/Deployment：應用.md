Replicaset or ReplicationController(簡稱rc)：pod本身沒有自我修復的功能，要套用controller後才有這個功能
一個deployment掌管多個replicaset，一個replicaset掌管多個pods
replicaset定義副本數多少，如果不符合預期，就會進行自我修復
kubectl set image deployment nginx-web nginx=nginx:1.91 --record
nginx-web (deployment名稱)
nginx(container名稱)=nginx:1.91(image名稱)

滾動式更新：新的還沒建好舊的就不會刪，新的好了舊的就會自動刪掉。



configmap/secret
volume 可以掛載多個，但volume mount不支援掛載多個，它會自動把你刪到剩一個。
如果想掛載多個，要用projectd。


