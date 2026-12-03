# 注意事项汇总（个人资料站）

部署前、维护中、扩展时该知道的事。操作细节见根目录 `README.md`，设计取舍见 `decisions-personal-files-site.md`。

## 一、部署前必看

1. **仓库必须公开**：GitHub Pages 免费版只对公开仓库开放。公开意味着任何人可访问、搜索引擎可抓取。
2. **只放可公开文件**：提交进仓库的文件对全网可见，且**会永久留在 git 历史里**——之后删除文件，别人仍可从历史记录取回。证件、合同、客户资料、密钥一律不要放。
3. **仓库名决定网址**：你的用户站要叫 `isle-of-day.github.io`，网址是 `https://isle-of-day.github.io`。若叫别的名字，网址会变成 `https://isle-of-day.github.io/仓库名`。
4. **别漏 `.nojekyll`**：它是隐藏文件，上传时要一起带上；漏了会让 Pages 用 Jekyll 处理，部分文件被跳过。
5. **发布源选 main 分支的 /(root)**：站点文件在根目录，选错目录会 404。首次部署需等 1–2 分钟生效。

## 二、容量与访问

- 官方限制（2026-12-03 核实）：源仓库建议 ≤1GB、发布站点 ≤1GB、带宽软限 100GB/月、每小时 10 次构建软限、部署超 10 分钟超时。你的几十份中小文件完全够用。
  来源：https://docs.github.com/zh/pages/getting-started-with-github-pages/github-pages-limits
- **大文件别进仓库**：单个文件建议 <100MB。视频、安装包、数据集请放网盘/对象存储，在清单的 `file` 字段写完整网址做外链。
- **国内访问偏慢**：github.io 在中国大陆速度不稳定，这是普遍现象，不是配置错误。可选优化顺序：
  1. 绑定自定义域名（Settings → Pages → Custom domain），国内访问通常更稳；
  2. 域名前置 CDN（如 Cloudflare）；
  3. 需要备案和更快速度时，把站点文件同步一份到国内对象存储静态托管。
  这些都**不需要改本站文件结构**，随时可加。
- **隐私**：GitHub 会记录访客 IP 用于安全目的。本站无任何统计脚本，不收集用户数据。

## 三、日常维护

- 加资料 = 拖文件进 `assets/` + 在 `data/resources.js` 加一条 + 刷新。不用装软件、不用构建。
- 改完 `npm test` 跑一遍浏览器冒烟测试（14 项），控制台报错即失败。
- 文件名可用中文；个别浏览器下载乱码时改成英文。
- 清单里 `title` 和 `file` 必填，其余可省。写错引号/逗号会导致整页空白——F12 看控制台报错。
- 部署后网站自动更新，通常几分钟内生效；没更新就强制刷新（Ctrl+F5）。

## 四、功能扩展路径

代码已分层，加功能不用推倒重来：

| 想做的事 | 改哪里 |
|---|---|
| 换配色 / 多主题 | `styles.css` 顶部 CSS 变量 |
| 改卡片内容 | `app.js` → `UI.render()` 模板 |
| 支持新文件类型预览 | `app.js` → `FileType.rules` 加一行 |
| 加新筛选维度 | `Store.state` 加字段 + `Store.query()` 加判断 |
| 加访问统计 / 评论 | `index.html` 底部加第三方脚本，不动现有结构 |

**扩展的边界**：想要「访客在网页上传文件」「登录可见」「在线协作」时，GitHub Pages 的纯静态架构做不到，需要接后端服务（如 Supabase、Cloudflare R2），那属于另一个项目了。

## 五、这次流程留下的东西

- `docs/decisions-personal-files-site.md`：需求拷打与技术选型的完整决策记录（D1–D13）。
- `tests/smoke.mjs`：真浏览器冒烟测试，`npm test` 运行。
- `tests/shots.mjs`：桌面/手机截图工具，`npm run shots` 运行。
- `tests/screenshots/`：de-slop 前后对比图与各功能截图。
- `AGENTS.md`：末尾追加了本站维护约定，原 skills 仓库规则已标注为不适用本站。
