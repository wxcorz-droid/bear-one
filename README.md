# 熊仔 Studio · Bear One

日常管理、夜唱手记和点歌台。使用 HTTPS 或 localhost 从根目录运行。入口支持 #daily、#night、#songs。三个模块随仓库一起发布，切换时保留已加载的页面。

## 记录与升级

沿用旧版存储键。同一来源和浏览器空间中的修改也可能反映到旧版。先从原版分别导出备份，独立主屏幕 App 可能需要手动恢复。不要将备份提交到 GitHub。

公共界面修改 design.css 和 shell.js。业务分别维护 daily、night 和 songs。增加模块时同步维护 modules 和 sw.js 的 assets。每次发布递增 cacheName 版本，关闭所有旧页面后重新进入。回滚也使用新版本号。测试使用单独来源，避免改动实际数据。