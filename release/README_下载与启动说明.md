# OMEGA PROTOCOL 网页游玩包：下载与启动

完整游玩包约 194 MB，为避免大附件下载超时，已拆分为 5 个文件。请将以下文件全部下载到**同一个空文件夹**：

1. `OMEGA-PROTOCOL-Web-Play-v1.0.0.zip.part001`
2. `OMEGA-PROTOCOL-Web-Play-v1.0.0.zip.part002`
3. `OMEGA-PROTOCOL-Web-Play-v1.0.0.zip.part003`
4. `OMEGA-PROTOCOL-Web-Play-v1.0.0.zip.part004`
5. `OMEGA-PROTOCOL-Web-Play-v1.0.0.zip.part005`
6. `COMBINE_OMEGA_PLAY_PACKAGE_WINDOWS.bat`

然后双击 `COMBINE_OMEGA_PLAY_PACKAGE_WINDOWS.bat`。它会在同一目录生成完整的：

```text
OMEGA-PROTOCOL-Web-Play-v1.0.0.zip
```

解压该 ZIP 后，双击其中的 `START_WINDOWS.bat`，浏览器会自动打开 `http://localhost:8787`，即可游玩。

> `START_WINDOWS.bat` 需要电脑安装 Python 3。如果没有 Python，可将解压后的文件夹直接上传到 Netlify、Cloudflare Pages、GitHub Pages 或 Vercel，其他人即可通过网页链接游玩。

## 完整性校验

全部 5 个分卷合并后，最终 ZIP 的 SHA-256 应为：

```text
F4B6EE814432B4A1A8B465A439FFAD80709872AEE530AAA0B486FEFED54015B8
```
