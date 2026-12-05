/**
 * ============================================================
 *  资料清单 + 站点默认设置 —— 这是你日常唯一需要改的文件
 * ============================================================
 *
 *  怎么加一份资料：
 *    1. 把文件拖进 assets/ 文件夹
 *    2. 在下面的数组里照着格式加一条，保存
 *    3. 刷新网页即可看到（不用装任何软件）
 *
 *  字段说明：
 *    title    标题（必填）
 *    desc     一句话描述（必填，可留空字符串）
 *    file     文件路径（必填，相对本网站根目录，如 assets/xx.pdf）
 *    category 分类（必填，可自由命名，同名自动归到一起）
 *    tags     标签数组（可省略，用于交叉筛选）
 *    date     日期 YYYY-MM-DD（可省略，用于按时间排序）
 *    size     文件大小（可省略，用于容量统计）
 *             - 推荐填字节数，如 2400000
 *             - 也可填带单位的字符串，如 "2.4 MB" / "800 KB" / "1.2 GB"
 *
 *  站点默认设置（下面 SITE_SETTINGS）：
 *    title     网站标题，所有访客默认看到
 *    signature 标题下的签名/一句话介绍
 *    访客可在网页「站点设置」里改自己的，改了只影响自己。
 *
 *  小提示：
 *    - 想外链到网盘？把 file 写成完整网址 https://... 即可
 *    - 不需要的字段直接删掉那一行，不会报错
 *    - 以 // 开头的行是注释，随便写备忘
 * ============================================================
 */

window.SITE_SETTINGS = {
  title: "我的资料站",
  signature: "分类 · 搜索 · 预览 · 下载",
  // 壁纸预设只在这里增删；每项 id/name/css 都要填，css 是任意 CSS 背景值
  wallpapers: [
    { id: "linen", name: "亚麻", css: "linear-gradient(135deg, #f5f1e8, #e7dfd2)" },
    { id: "mist", name: "晨雾", css: "linear-gradient(160deg, #e8eef0, #dbe5e8)" },
    { id: "moss", name: "苔绿", css: "linear-gradient(150deg, #e8efe7, #d9e4d8)" },
    { id: "dusk", name: "暮色", css: "linear-gradient(160deg, #3a3f4a, #22252c)" },
  ],
};

window.RESOURCES = [
  {
    title: "快速开始",
    desc: "如何加资料、如何部署到 isle-of-day.github.io。",
    file: "README.md",
    category: "使用说明",
    tags: ["指南", "维护"],
    date: "2026-12-03",
    size: 5867,
  },
  {
    title: "决策记录",
    desc: "本站为什么这样设计：需求、技术选型的来龙去脉。",
    file: "docs/decisions-personal-files-site.md",
    category: "使用说明",
    tags: ["设计", "记录"],
    date: "2026-12-03",
    size: 4062,
  },
  // ---- 下面是占位示例，展示不同分类/标签的写法 ----
  // 把 file 换成你自己的文件路径，删掉注释即可启用
  // {
  //   title: "项目会议纪要",
  //   desc: "2026 年 Q4 的几次会议要点整理。",
  //   file: "assets/会议纪要.pdf",
  //   category: "工作资料",
  //   tags: ["会议", "归档"],
  //   date: "2026-11-20",
  //   size: "2.4 MB",
  // },
];
