# OMEGA PROTOCOL — 网页游玩包

这是已经完成生产构建的独立网页版本。请**不要直接双击 `index.html`**，因为游戏需要通过本地或在线 HTTP 服务读取章节、对话和图片资源。

## Windows：一键启动

如果电脑已安装 Python，请双击 `START_WINDOWS.bat`。脚本会启动本地服务，并自动在浏览器打开：

```text
http://localhost:8787
```

保持弹出的命令行窗口开启即可游玩；关闭该窗口会停止游戏服务。

> 如果 Windows 没有 Python，请使用下方“在线发布”方式，或安装 Python 3 后重新双击启动脚本。

## macOS / Linux：本地启动

在本文件夹内执行：

```bash
python3 -m http.server 8787
```

然后访问 `http://localhost:8787`。

## 在线发布：让任何人通过链接游玩

本文件夹可直接部署到任意静态网站托管服务，例如 Netlify、Cloudflare Pages、GitHub Pages 或 Vercel。

将**本文件夹内的所有文件**上传/部署为网站根目录即可；部署后访问平台生成的 URL。不要把 `OMEGA-PROTOCOL-Web-Play` 外层文件夹再额外嵌套一层，以免资源路径错误。

| 部署方式 | 上传内容 | 构建命令 | 发布目录 |
|---|---|---|---|
| Netlify Drop | 本文件夹全部内容 | 无 | 根目录 |
| Cloudflare Pages | 本文件夹全部内容 | 无 | 根目录 |
| GitHub Pages | 本文件夹全部内容 | 无 | 仓库根目录 |
| Vercel Static | 本文件夹全部内容 | 无 | 根目录 |

## 版本内容

本发布包包含完整 21 章剧情、29 个谜题工作台、所有背景/角色资源、存档逻辑和浏览器端音效。建议使用最新版 Chrome、Edge 或 Firefox，以获得最佳体验。

> 如浏览器缓存了旧样式或脚本，请使用 **Ctrl+F5** 强制刷新。
