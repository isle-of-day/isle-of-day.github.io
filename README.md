# 我的资料站

一个零依赖、零构建的静态资料站：分类、搜索、标签筛选、排序、预览、下载，
外加容量统计、网站标题/签名自定义、壁纸切换（预设 + 上传）和设置导入导出。
托管在 GitHub Pages 上，完全免费；日常维护只需要「拖文件 + 改一行清单」。

---

## 一、它是怎么工作的

```
web-page/
├── index.html          页面骨架（一般不用改）
├── styles.css          样式（想换配色改这里顶部变量）
├── app.js              逻辑：类型识别 / 查询 / 容量 / 渲染（一般不用改）
├── settings.js         设置读写层：localStorage + IndexedDB（一般不用改）
├── data/
│   └── resources.js    ★ 资料清单 + 站点默认标题签名/壁纸（你日常唯一要改的文件）
├── assets/             ★ 把你的文件拖进这里
├── docs/               决策记录（设计时留下的，不影响网站）
└── .nojekyll           让 GitHub Pages 原样发布，别删
```

浏览器打开时，`app.js` 读取 `data/resources.js` 里的清单，自动生成所有卡片、分类和标签。
所以你不用手写 HTML——**改清单就等于改网站**。

---

## 二、日常维护：加一份资料（30 秒）

1. **拖文件**：把 PDF / Word / Markdown / 图片等拖进 `assets/` 文件夹。
2. **加一行**：用记事本打开 `data/resources.js`，在数组里加一条：

```js
{
  title: "文件名或标题",
  desc: "一句话说明这份资料是什么",
  file: "assets/你的文件.pdf",
  category: "工作资料",
  tags: ["报告", "2026"],
  date: "2026-12-03",
  size: 2400000,
},
```

3. **保存、刷新网页**。完成。

字段规则：

| 字段 | 必填 | 说明 |
|------|------|------|
| `title` | 是 | 卡片标题 |
| `desc` | 是 | 描述，可留空字符串 `""` |
| `file` | 是 | 相对路径 `assets/xxx.pdf`；也可写完整网址 `https://...` 做外链 |
| `category` | 否 | 分类名，同名自动归组；不写则归到「未分类」 |
| `tags` | 否 | 标签数组，如 `["报告", "重要"]` |
| `date` | 否 | `YYYY-MM-DD`，用于「最新在前」排序 |
| `size` | 否 | 文件大小，用于顶部容量统计。填字节数（如 `2400000`）或带单位（如 `"2.4 MB"` / `"800 KB"`）|

删除资料 = 删掉对应那几条 + （可选）删掉 `assets/` 里的文件。
改标题/描述 = 直接改那一行文字。

### 改站点标题、签名、壁纸

点页面右上角 **站点设置**：

- **标题 / 签名**：改完立即生效，只在你自己的浏览器里生效。
- 想让**所有访客**看到新标题，改 `data/resources.js` 顶部的 `SITE_SETTINGS.title` / `signature` 并重新上传。
- **壁纸**：内置几种预设（CSS 渐变，不占仓库体积），也可上传自己的图片（≤5MB，存在你浏览器里）。
  上传的图**不会进 GitHub 仓库**，别人看不到，换设备也看不到。
- **设置备份**：点「导出设置」得到一个 JSON 文件；换电脑后用「导入设置」还原（含上传的壁纸）。
- **恢复默认**：清掉你自己改的所有内容，回到站点默认状态。

> 这些个性化设置存在浏览器本地（文本用 localStorage，图片用 IndexedDB）。
> 清理浏览器数据、换浏览器或换设备都会丢——重要设置记得导出备份。
> 浏览器在磁盘紧张时可能清除本地数据；常访问的站点极少发生。

---

## 三、本地预览

直接双击 `index.html` 用浏览器打开就能看到基本效果。

> 注意：浏览器出于安全限制，本地 `file://` 方式下 **Markdown 等文本预览可能失败**，PDF/图片预览也可能因浏览器而异。
> 下载链接、搜索、筛选、排序在本地都能正常工作。要看完整效果，请按下面部署到 GitHub Pages。

---

## 四、部署到 GitHub Pages（一次性，约 5 分钟）

### 第 1 步：建仓库

1. 打开 <https://github.com>，登录，点右上角 **+ → New repository**。
2. **Repository name** 填：`isle-of-day.github.io`
   （这是你的用户名对应的仓库名，不要写错，否则网址会变）
3. **Public** 保持选中（GitHub Pages 免费版要求公开仓库）。
4. **不要**勾选 "Add a README file" 等任何初始化选项——我们本地已经有文件了。
5. 点 **Create repository**。

### 第 2 步：上传文件

在仓库页面点 **uploading an existing file**，把这个文件夹里的**全部文件和文件夹**拖进去
（包括 `.nojekyll`、`data/`、`assets/`、`docs/`），点 **Commit changes**。

> `.nojekyll` 是隐藏文件，Windows 下需要在文件管理器「查看」里勾选「显示隐藏的项目」才能看到。
> 漏了它也不会致命，但建议一起上传。

以后每次改完文件，重复这一步（或直接用 GitHub Desktop / `git push`）即可，**网站几分钟内自动更新**。

### 第 3 步：开启 Pages

1. 仓库页面顶部点 **Settings**。
2. 左侧点 **Pages**。
3. **Build and deployment** 下：
   - Source 选 **Deploy from a branch**
   - Branch 选 **main**，文件夹选 **/(root)**
4. 点 **Save**。
5. 等 1–2 分钟，刷新页面，顶部会出现访问地址：
   `https://isle-of-day.github.io`

搞定。以后只要往仓库传文件，网站自动更新。

---

## 五、常见问题

**Q：为什么搜不到 / 页面是空的？**
检查 `data/resources.js` 里 `title` 和 `file` 是否都写了（这两个必填）。
按 F12 打开浏览器控制台，红色报错通常是清单里的引号或逗号写错了。

**Q：文件名带中文能用吗？**
能。GitHub Pages 支持中文路径。如果个别浏览器下载时乱码，把文件名改成英文即可。

**Q：能放视频、大压缩包吗？**
不建议。GitHub 单文件建议小于 100MB、仓库建议小于 1GB（本站几十份文件完全够用）。
大文件请放网盘，然后在清单里把 `file` 写成网盘链接做外链。

**Q：我想让某些人才能看怎么办？**
GitHub Pages 免费版是公开托管，没有登录功能。敏感资料不要放进来。
确实需要权限，得换带鉴权的方案（如 Supabase / Cloudflare Access），那超出了本站范围。

**Q：国内打开 github.io 很慢？**
这是已知情况。可选优化：买一个域名，在仓库 Settings → Pages → Custom domain 里绑定，
再把域名解析到 GitHub Pages；或把站点文件同步一份到国内对象存储/Gitee Pages 做加速。
这些都不影响本站文件结构，随时可加。

---

## 六、以后想加功能怎么办

代码已按层分好，加功能不用推倒重来：

- **换配色 / 加多主题**：改 `styles.css` 顶部的 CSS 变量。
- **改卡片显示内容**：`app.js` 里 `UI.render()` 的卡片模板。
- **加文件类型支持**：`app.js` 里 `FileType.rules` 加一行。
- **加新筛选维度**：`Store.state` 加字段 + `Store.query()` 加判断。
- **加壁纸预设**：`data/resources.js` 的 `SITE_SETTINGS.wallpapers` 加一条（CSS 背景值）。
- **改容量统计口径**：`app.js` 里 `Capacity.render()`（当前按分类汇总，不含网站代码）。
- **加访问统计 / 评论**：需接第三方服务，在 `index.html` 底部加脚本即可，不影响现有结构。

每次改动前，建议先在 `docs/decisions-features-v2.md` 记一句「为什么改」，方便日后回溯。
第一期的原始决策见 `docs/decisions-personal-files-site.md`。
