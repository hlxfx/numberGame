# 别跟我想的一样！

[腾讯云试玩入口](https://numbergame-d9g2t4gzub1ec9854-1572238753.tcloudbaseapp.com/) 支持所有游戏模式，分享链接统一使用腾讯云根网址。旧 GitHub Pages 地址保留兼容。双击 docs/index.html 可本地试玩单人模式。

## 群内试玩

- 三轮挑战结束后点击「发同一套题给朋友」。好友独立挑战相同模拟对手，按总分比较。每轮冠军 3 分，其他唯一数字 1 分，撞车 0 分。
- 默契测试答完五题后复制链接，好友答完即可看到对比，可截图发回。
- 真人群局直接在腾讯云页面内开始。房主选 1、5 或 10 分钟并提交数字，复制邀请链接发到群里即可关闭网页。每个浏览器身份限投一次，截止或满 50 人自动揭晓，7 天内可用原链接看结果。旧房间按原规则处理。
- 无账号、广告或统计服务。邀请链接须保留 # 及其后的全部内容。

## 代码

docs/game.js 包含独立规则和挑战编解码，docs/app.js 管理网页交互、链接与本地存储。迁移微信小程序时可复用规则，替换浏览器接口。安装 Playwright 且本机有 Edge 时，可运行 node smoke.cjs 进行界面回归。

## 云端试玩

免费环境目前无法添加外部安全域名，GitHub Pages 的新群局入口会跳转到同一项目的腾讯云托管页面。前端公开配置只使用 Publishable Key，记录和投票由 CloudBase PostgreSQL 处理。腾讯云发布使用 node cloudbase/build.cjs，输出临时目录路径。用 tcb hosting deploy 将该目录分别部署到 / 和 /numbergame，勿使用 --prune。旧 GitHub Pages 由 main 分支 docs 目录发布。详见 cloudbase/README.md。

旧版 #room- 链接仍使用 MQTT.js 5.18.1（许可见 docs/mqtt.LICENSE.md）经 EMQX 转发，旧房间仍需房主在线。
