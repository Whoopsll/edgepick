# EdgePick 边缘优选

独立 Cloudflare Worker 管理配置、任务、历史和订阅。页面仅保留来源、国家、每国数量、最低速度、延迟上限和北京时间的每日维护设置。下载地址固定为 50 MB 分段请求，采样、重试、并发和资源上限由后端统一固定。Go Agent 在家中服务器主动领取任务，固定候选 IP 和原始端口完成测量。

## 当前功能

- 中文响应式管理页，支持来源刷新、国家选择、配置校验和保存。
- 全量优选、每日维护、指定替换、取消任务、删除和 IP 黑名单。
- 健康节点长期保留，维护只检查 HTTPS。新候选先按 TCP 延迟排序，分批串行下载，按速度分档及延迟选择。
- 保存后立即裁减国家和数量，旧配置及过期租约无法覆盖新结果。
- 30 天历史，含测量明细、实际节点变动、下载字节数和失败原因，支持分页和筛选。
- 标准 Base64 占位 VLESS 订阅，兼容原 Worker 的生成器读取格式。

## 部署 Worker

需要 Node.js 22 或更高版本、Cloudflare 账户和可用的 Worker 自定义域名。

```powershell
cd edgepick/worker
npm ci
npx wrangler login
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put AGENT_TOKEN
npm run deploy
```

管理密码与 Agent Token 应使用不同的随机值，Token 至少 24 字符。部署配置会创建名为 CONTROL 的独立 SQLite Durable Object。在 Cloudflare 控制台为 Worker 添加 HTTPS 自定义域名。

打开 `https://你的域名/setting` 登录。将该域名填入原 Worker 的“优选订阅生成器”设置，无需填写管理密码或 Token。

## 部署 Docker Agent

小服务器统一使用 `~/l-long/edgepick/`，Compose、Dockerfile、`.env`、源码和 `data/` 均在该目录。复制 `.env.example` 为 `.env`，填入 Worker HTTPS 地址及与 Worker Secret 相同的 Agent Token。`EDGEPICK_UID` 和 `EDGEPICK_GID` 应与宿主机 `id -u`、`id -g` 一致，此服务器均为 1000。

```sh
cd ~/l-long/edgepick
mkdir -p data
sudo docker compose up -d --build
sudo docker compose logs -f edgepick
```

不映射端口。宿主机 `./data` 绑定到容器 `/data`，保存来源缓存、服务器标识和待提交结果，可从项目目录直接备份。运行镜像包含证书和时区数据，Compose 默认以宿主机 UID/GID 1000 运行。资源上限固定为 200 个候选、30 分钟、10000 MB。最低下载速度初始为空，需填写后才能测速。

Agent 约每 10 秒领取一次任务，每 20 秒续租，租约有效期为 120 秒。在线任务与定时任务互斥。每日维护时间按网页时区执行，任务和当天调度去重保存在 Worker 中，Agent 重启不会补跑多天历史任务。

首次进入页面会请求刷新来源，需等待 Agent 连接并完成下载。选择国家、填写最低速度并保存，随后点击“立即优选”。全量优选会消耗流量，启动前查看候选数和设置的资源上限。

## 本地验证

### 服务器当前运行方式

当前服务器已配置 [1ms 镜像源](https://1ms.run/guide/docker)。大镜像下载出现停滞时，可以使用 `Dockerfile.runtime` 和 `compose.runtime.yaml` 打包已编译的程序。该方式需要先把 Linux amd64 静态程序放到 `dist/edgepick-linux-amd64`，并在服务器准备证书和时区文件。

```sh
mkdir -p .runtime/zoneinfo
cp /etc/ssl/certs/ca-certificates.crt .runtime/ca-certificates.crt
cp -R /usr/share/zoneinfo/. .runtime/zoneinfo/
chmod 755 dist/edgepick-linux-amd64
sudo docker compose -f compose.yaml -f compose.runtime.yaml up -d --build
```

服务器的 `.env` 已设置 `COMPOSE_FILE=compose.yaml:compose.runtime.yaml`，日常管理继续使用上面的简短 Compose 命令。更新程序时需先重新编译并替换静态程序，再重新构建运行镜像。最新状态见 `DEPLOYMENT.md`。

Go 模块使用标准库，无第三方运行依赖。

```sh
cd edgepick/agent
go test ./...
go vet ./...
CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -buildvcs=false -trimpath -o ../dist/edgepick-linux-amd64 .
```

```sh
cd edgepick/worker
npm ci
npm test
npm run check
```

在 Worker 目录启动本机联调服务，以下凭据仅用于本地测试。

```sh
npx wrangler dev --local --port 8787 --var ADMIN_PASSWORD:local-test-password --var AGENT_TOKEN:local-test-agent-token-123456789
```

另一个终端在相同目录运行 `node scripts/smoke.mjs`，验证真实 Durable Object 的登录、配置、领取、发布、幂等、即时移除和历史查询。该脚本会更新本地开发数据库。

`node scripts/ui-smoke.mjs` 使用本机 Chrome 验证页面并截图，Windows 默认使用标准 Chrome 安装路径。其他环境通过 `CHROME_PATH` 指定浏览器可执行文件，无需下载额外浏览器。

## 测量与失败处理

若任务显示“未发布”，详情会分别显示本轮结果和保留的订阅。下载速度低于门槛的样本仍显示实际 Mbps。只有通过 TCP 延迟检查的候选标记为“初筛通过”，不会直接标为健康。对于系统能够明确识别的单一物理 IPv4 出口，如果链路协商速率已经低于最低速度门槛，会提前报告 `uplink_below_min_speed`，应检查网线及上游端口后再运行。

候选仅接受公网 IP。来源请求会解析 DNS 并过滤非公网地址，禁止重定向，最多读取 4 MiB。成功解析的来源独立缓存 7 天，使用缓存时显示原时间和失败原因。

来源支持原有独立国家字段，也支持 `IP:端口#HK` 和 `IP:端口#JP [高速 by Jz 12M]`。按备注开头的两位大写国家码分类，保留 IP 和原始端口，后面的说明不影响分类。三位字母标签及相互冲突的国家标记不会被猜测归类。

测量拨号强制使用候选 IP 和端口，Host、TLS SNI 和证书校验使用配置 URL 的域名。默认健康探针校验 trace 内容，也可选择仅校验 HTTPS 200。下载地址必须直接返回二进制内容，拒绝重定向、错误页和过短采样。

速度按实际响应体读取字节及采样时间换算为十进制 Mbps。每个 IP 默认采样 10 秒，默认下载请求为 50 MB，单次读完后继续串行请求以覆盖整个窗口，下载并发始终为 1。进入下载流程前预检查测速地址，单候选出现 403 时复查测速源，源正常则跳过该候选。每个任务前后均检查独立解析的健康探针，整体网络或探针异常时保留原订阅。达到资源上限时允许整组发布已完成样本，未复核的原节点继续保留并标记。

空快照返回 HTTP 503。原 Worker 会把该响应转换为 `127.0.0.1:1234` 错误提示项，这是已有读取逻辑的行为。

## 验证范围

本地测试覆盖固定目标拨号、TLS SNI、证书拒绝、下载时间窗口、取消、速度换算、全批择优、只补位失效国家、版本隔离、认证及原 Worker 实际解析函数。还完成了 Cloudflare 本地运行时联调和桌面、手机宽度的浏览器验证。

Worker 已部署至 <https://edgepick.gegewu.dpdns.org/setting>，管理认证和 Agent 认证已通过线上验证。小服务器已安装 Docker 与 Compose，部署文件和环境配置位于 `~/l-long/edgepick/`。Agent 容器已通过本地打包运行，已连接 Worker 并完成来源刷新，正式候选测速尚未执行。最新状态见 `DEPLOYMENT.md`。仓库未提交或推送。
