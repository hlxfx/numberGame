# CloudBase 群局

仅适用于 PostgreSQL 模式。使用独立的试玩环境，在部署前确认套餐、剩余资源点和浏览器可用的公开 Publishable Key。不要把管理 API Key、SecretKey 或 CLI 登录凭证写入网页。

1. 在空环境执行 rooms.sql 一次。它新建独立房间表和 RPC，禁止匿名角色直接读写表。每局最多 50 个浏览器身份。同一浏览器清理存储或换设备后会被视为新玩家。
2. 在 docs/cloud-config.js 中把 roomConfig 配置成包含 env 与 publishable 的对象，使用环境 ID 和供前端公开的 Publishable Key。保持 null 时继续使用房主在线模式。按需要在控制台允许 hlxfx.github.io 访问。
3. 验证 RPC 的匿名读取、重复提交和到期揭晓。只有通过验证才发布 docs。入口为 #cloud- 后接 32 位十六进制房间编号。旧 #room- 链接由原联机逻辑处理。

截止时间由数据库确定。最后一票提交后无需页面保持连接。到点或满员时 RPC 返回排序后的所有数字，前端使用同一结算规则展示。未满员且未到期时只返回人数、剩余毫秒数和本人答案。房间截止 7 天后不可访问，后续创建房间时每次清理最多 10 个过期房间。没有后台通知或微信消息推送。

本地回归依赖 @electric-sql/pglite 和 playwright，浏览器测试使用 Edge。执行 node cloudbase/test.cjs 验证数据库规则，添加 --browser 参数可在 127.0.0.1 使用两个独立会话验证房主离开后再打开链接。测试用本地 PostgreSQL 引擎，不会消耗腾讯云资源点。
