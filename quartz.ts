import * as ExternalPlugin from "./.quartz/plugins"
import { loadQuartzConfig, loadQuartzLayout } from "./quartz/plugins/loader/config-loader"
import { slugifyFilePath } from "./quartz/util/path"

// ── 筆記順序：照 Notion 的學習順序排 ──────────────────────────────
// 新增筆記時，在這裡加一行「"資料夾/檔名": 第幾個」（同一層裡的順序；資料夾不用寫 /index）
// 沒列到的筆記會排在同一層的最後面，照標題排
const ORDER: Record<string, number> = {"Kubernetes/Container":1,"Kubernetes/Docker":2,"Kubernetes/K8s":3,"Kali Linux/Scapy 封包製作、查看、修改、發送":1,"Kali Linux/內部、外部網段主機偵測":2,"Kali Linux/TCP、防火牆、UDP偵測":3,"Kali Linux/殭屍掃描TCP":4,"Kali Linux/網路攻擊模式":5,"Kali Linux/後門與漏洞":6,"Kali Linux/中間人攻擊":7,"Kali Linux/帳號密碼安全、破解":8,"Linux Basic/環境安裝：Linux server、Cent OS":1,"Linux Basic/終端機、目錄、基本指令":2,"Linux Basic/檔案管理瀏覽、資料統計、轉向、管線":3,"Linux Basic/文字編輯器":4,"Linux Basic/網路探測及管理套件":5,"Linux Basic/三種套件安裝方式":6,"Linux Basic/四種權限":7,"Linux Basic/帳號與群組":8,"Linux Basic/身分切換與授權":9,"Linux Basic/磁碟":10,"Linux Basic/開機流程":11,"Linux Basic/SWAP、系統查詢、日誌與程序管理":12,"Linux Basic/登入驗證與 Shell 工作環境":13,"Linux Basic/Linux 網路工具：連線、傳輸與檢測":14,"AWS/Cloudformation":1,"Linux Shell Script/常用基礎指令":1,"Linux Shell Script/變數、工作控制":2,"Linux Shell Script/輸入輸出導向、三種引號、條件式指令":3,"Linux Shell Script/什麼是Shell Script":4,"Linux Shell Script/字數計算、刪除、替換、切片":5,"Linux Shell Script/陣列變數":6,"Linux Shell Script/shell呼叫":7,"Linux Server/防火牆、Client 1 與 2 Setting":1,"Linux Server/DHCP Server isc-dhcp-server":2,"Linux Server/DNS Server Bind9":3,"Linux Server/Web Server nginx、php":4,"Linux Server/正規表示式":5,"Linux Server/封鎖惡意連線：Fail2ban":6,"Linux Server/Log 分析：GoAccess":7,"Linux Server/無標題":8,"VMware/概念與架構":1,"VMware/基礎架設":2,"VMware/Virtual Network":3,"VMware/LAB完整架構":4,"Cisco Packet Tracer/IOS":1,"Cisco Packet Tracer/Switch":2,"Cisco Packet Tracer/VLAN":3,"Cisco Packet Tracer/Routing":4,"Cisco Packet Tracer/ACL":5,"Cisco Packet Tracer/NAT":6,"Cisco Packet Tracer/VPN":7,"Cisco Packet Tracer/LAB實作":8,"Kubernetes/K8s/K8s模擬器-minikube(知道就好)":1,"Kubernetes/K8s/K8s模擬器-kind(知道就好)":2,"Kubernetes/K8s/Vagrant":3,"Kubernetes/Docker/wordpress架設":1,"Kubernetes/Docker/客製映像檔":2,"Cisco Packet Tracer/Routing/OSPF":1,"Cisco Packet Tracer/LAB實作/所有的show":1,"Linux Server/無標題/設定網路上的芳鄰並掛載、帳號權限":1,"Linux Server/無標題/設置RAID並掛載為ftp area":2,"VMware/基礎架設/前置作業環境設定(含虛擬網卡)":1,"VMware/基礎架設/AD DNS":2,"VMware/基礎架設/ESXi":3,"VMware/基礎架設/vCenter":4,"VMware/Virtual Network/vSwitch":1,"VMware/Virtual Network/硬碟":2,"VMware/Virtual Network/vMotion":3,"Linux Basic/磁碟/分割":1,"Linux Basic/磁碟/格式化":2,"Linux Basic/磁碟/掛載":3,"Linux Basic/磁碟/LVM2":4,"Kali Linux/中間人攻擊/Scapy":1,"Kali Linux/中間人攻擊/arpspoof":2,"Kali Linux/中間人攻擊/Ettercap":3,"Kali Linux/帳號密碼安全、破解/字典":1,"Kali Linux/帳號密碼安全、破解/THC Hydra":2,"Kali Linux/帳號密碼安全、破解/John-The-Ripper":3,"Kali Linux/帳號密碼安全、破解/Hashcat":4,"Kali Linux/後門與漏洞/Ingreslock 與 vsftpd":1,"Kali Linux/後門與漏洞/自開後門":2,"Kali Linux/網路攻擊模式/PING死":1,"Kali Linux/網路攻擊模式/ARP斷網":2,"Kali Linux/網路攻擊模式/DNS放大攻擊":3,"Kali Linux/網路攻擊模式/DHCP阻斷":4,"Kali Linux/網路攻擊模式/TCP洪水攻擊":5,"網路概論":1,"VMware":2,"Cisco Packet Tracer":3,"Linux Basic":4,"Linux Shell Script":5,"Linux Server":6,"Kali Linux":7,"Kubernetes":8,"AWS":9,"Trivy":10,"PostgreSQL":11,"Prometheus":12,"Git":13,"DevOps":14,"網路概論/網路組成與分類":1,"網路概論/OSI與TCP-IP模型":2,"網路概論/乙太網路與無線網路":3,"網路概論/IP封包與路由":4,"網路概論/IPv4表頭與分片":5,"網路概論/IP位址與子網計算":6,"網路概論/Ping與ICMP":7,"網路概論/TCP與UDP":8,"網路概論/UDP":9,"網路概論/TCP":10,"網路概論/Port與協定總表":11,"網路概論/網路問題排除":12,"網路概論/應用層協定":13,"網路概論/Wireshark過濾指令":14,"Git/Git概念與四個區域":1,"Git/終端機常用指令":2,"Git/clone與設定身分":3,"Git/建立新版本":4,"Git/切換版本與push":5,"Git/分支建立切換合併":6,"Git/衝突解決":7,"Git/刪除分支":8,"Git/Gitflow分支模型":9,"Git/revert-reset-rebase":10,"DevOps/Git指令整理":1,"DevOps/Git版本樹狀流程圖":2,"AWS/AWS主控台實作":2,"Kubernetes/Docker/Docker一條龍":3,"Prometheus/Prometheus一條龍":1}

// 左側目錄（這段會被轉成文字丟到瀏覽器執行，所以把 ORDER 直接寫進函式裡）
ExternalPlugin.Explorer({
  sortFn: new Function(
    "a",
    "b",
    `const O = ${JSON.stringify(ORDER)};
    const pa = ((a.data && a.data.filePath) || "").replace(/(\\/index)?\\.md$/, "");
    const pb = ((b.data && b.data.filePath) || "").replace(/(\\/index)?\\.md$/, "");
    const ra = O[pa] ?? (a.isFolder ? 5000 : 9000);
    const rb = O[pb] ?? (b.isFolder ? 5000 : 9000);
    if (ra !== rb) return ra - rb;
    return a.displayName.localeCompare(b.displayName, undefined, { numeric: true, sensitivity: "base" });`,
  ) as (a: any, b: any) => number,
})

// 資料夾頁下面的「這個資料夾裡有…」清單
const SLUG_ORDER: Record<string, number> = {}
for (const [path, n] of Object.entries(ORDER)) {
  SLUG_ORDER[slugifyFilePath(`${path}.md` as any)] = n
  SLUG_ORDER[slugifyFilePath(`${path}/index.md` as any)] = n
}
ExternalPlugin.FolderPage({
  sort: (f1: any, f2: any) => {
    const r1 = SLUG_ORDER[f1.slug] ?? 9000
    const r2 = SLUG_ORDER[f2.slug] ?? 9000
    if (r1 !== r2) return r1 - r2
    const t1 = f1.frontmatter?.title ?? f1.slug ?? ""
    const t2 = f2.frontmatter?.title ?? f2.slug ?? ""
    return t1.localeCompare(t2, undefined, { numeric: true, sensitivity: "base" })
  },
})

const config = await loadQuartzConfig()
export default config
export const layout = await loadQuartzLayout()
