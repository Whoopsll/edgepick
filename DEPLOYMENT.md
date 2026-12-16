# 当前部署

2026-12-16 已发布精简设置页。50 MB 下载地址、采样、重试、并发、补位批次、资源上限和北京时间均由 Worker 后端固定，页面只保留日常业务设置。单元测试和线上桌面、手机浏览器验证通过，升级前后订阅仍为原有 9 个节点，最低速度保持 30 Mbps。

本次 Worker 已上线，本地源码及说明已更新。同步服务器源码副本时，Tailscale 地址和已知局域网地址的 SSH 均无法连接，因此服务器副本尚未同步此次仅涉及 Worker 的改动。Agent 本轮无需升级。

Worker 管理页面为 <https://edgepick.gegewu.dpdns.org/setting>。

现有 Worker 的“优选订阅生成器”填写 `edgepick.gegewu.dpdns.org`。

Cloudflare 已部署独立的 `edgepick` Worker 和 `CONTROL` Durable Object，并配置了管理密码和 Agent Token。默认 `workers.dev` 地址保留，小服务器使用自定义域名。

小服务器部署目录为 `/home/l-long/l-long/edgepick/`，`.env` 已配置自定义域名和对应的 Agent Token，权限为 0600。

管理密码保存在开发电脑 `E:\practice\EdgePick\.tools\edgepick-secrets.json` 的 `ADMIN_PASSWORD` 字段，凭据文件已被 Git 忽略。Agent Token 独立于管理密码。

Docker 已配置 1ms 镜像源 `https://docker.1ms.run`，测试镜像已成功拉取并运行。源码构建的大镜像下载仍有停滞，目前 Agent 使用已验证的 Linux amd64 静态程序、本机证书和时区数据，通过 `Dockerfile.runtime` 本地打包并运行。

运行配置由 `compose.yaml` 和 `compose.runtime.yaml` 合并，服务器 `.env` 中的 `COMPOSE_FILE` 已指向这两个文件。因此在项目目录直接使用 `sudo docker compose ps`、`sudo docker compose logs -f edgepick` 或 `sudo docker compose up -d --build` 即可。

容器已连接 Worker 并完成首次来源刷新，未启动正式测速。用户可在管理页选择国家并填写最低速度，再启动优选。运行数据位于 `data/`，UID/GID 为 1000，已验证服务器账户可直接读取。
