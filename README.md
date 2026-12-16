# porxy — Clash/Mihomo 代理规则与网关管理

我自己用的两件代理小工具，跟 IP 优选测速是两回事（那个在 [cfSpeedtestTool](https://github.com/wulaxy/cfSpeedtestTool)）。

## mihomo-override/porxy_rule.js

FlClash / Mihomo 的覆写脚本。导入为覆写后，它会改写订阅生成的配置：

- 嗅探还原域名、拦 Google QUIC、广告拦截、国内直连规则集（联网下载定期更新）
- 自动整理节点、生成自选节点/谷歌服务/游戏平台/开发工具/流媒体/AI/Telegram 等策略组
- DNS 防泄漏相关设置（关 IPv6、dns-hijack、strict-route 等）

开关都在文件顶部的 `SETTINGS` 里，改完在 FlClash 里重新应用配置生效。脚本本身不含节点和订阅，节点来自你自己的订阅。

## gateway-tool/ProxyManager.bat

代理网关管理器，单文件双击即用。自动找当前网关、把系统代理指到网关上的代理端口（默认 7890），网关变了能同步更新，省得每次手动改系统代理设置。
