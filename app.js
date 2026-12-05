/**
 * 资料站逻辑 —— 原生 JS，无框架、无构建。
 * 分层：FileType（类型识别）→ Store（数据与查询）→ Capacity（容量统计）
 *       → Appearance（标题/签名/壁纸/主题）→ UI（渲染）→ 事件绑定。
 * 设置读写交给 settings.js（localStorage + IndexedDB）。
 */
(function () {
  "use strict";

  /* ---------------- FileType：根据扩展名决定预览方式 --------------- */
  const FileType = {
    rules: {
      pdf: { label: "PDF", preview: "pdf" },
      doc: { label: "DOC", preview: "none" },
      docx: { label: "DOC", preview: "none" },
      xls: { label: "XLS", preview: "none" },
      xlsx: { label: "XLS", preview: "none" },
      ppt: { label: "PPT", preview: "none" },
      pptx: { label: "PPT", preview: "none" },
      md: { label: "MD", preview: "text" },
      txt: { label: "TXT", preview: "text" },
      png: { label: "图片", preview: "image" },
      jpg: { label: "图片", preview: "image" },
      jpeg: { label: "图片", preview: "image" },
      gif: { label: "图片", preview: "image" },
      webp: { label: "图片", preview: "image" },
      svg: { label: "图片", preview: "image" },
      zip: { label: "ZIP", preview: "none" },
      rar: { label: "RAR", preview: "none" },
    },
    of(file) {
      const ext = (file || "").split("?")[0].split(".").pop().toLowerCase();
      return this.rules[ext] || { label: ext.toUpperCase() || "文件", preview: "none" };
    },
  };

  /* ---------------- Store：数据读取与查询 ---------------- */
  const Store = {
    all: [],
    state: { query: "", category: "", tag: "", sort: "date-desc" },

    load() {
      const raw = window.RESOURCES || [];
      this.all = raw
        .filter((r) => r && r.title && r.file)
        .map((r) => ({
          title: String(r.title),
          desc: r.desc ? String(r.desc) : "",
          file: String(r.file),
          category: r.category ? String(r.category) : "未分类",
          tags: Array.isArray(r.tags) ? r.tags.map(String) : [],
          date: r.date ? String(r.date) : "",
          size: parseSize(r.size),
        }));
      return this.all;
    },

    categories() {
      const set = new Set(this.all.map((r) => r.category));
      return Array.from(set).sort((a, b) => a.localeCompare(b, "zh-CN"));
    },

    tags() {
      const counts = new Map();
      this.all.forEach((r) => r.tags.forEach((t) => counts.set(t, (counts.get(t) || 0) + 1)));
      return Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "zh-CN"));
    },

    query() {
      const { query, category, tag, sort } = this.state;
      const q = query.trim().toLowerCase();
      let list = this.all.filter((r) => {
        if (category && r.category !== category) return false;
        if (tag && !r.tags.includes(tag)) return false;
        if (q) {
          const hay = [r.title, r.desc, r.category, ...r.tags].join(" ").toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
      const byDate = (a, b) => (a.date || "").localeCompare(b.date || "");
      const byTitle = (a, b) => a.title.localeCompare(b.title, "zh-CN");
      switch (sort) {
        case "date-asc": list.sort(byDate); break;
        case "title-asc": list.sort(byTitle); break;
        case "title-desc": list.sort((a, b) => -byTitle(a, b)); break;
        default: list.sort((a, b) => -byDate(a, b));
      }
      return list;
    },

    hasFilter() {
      const s = this.state;
      return !!(s.query || s.category || s.tag);
    },

    reset() {
      this.state.query = "";
      this.state.category = "";
      this.state.tag = "";
    },
  };

  /* ---------------- 工具：尺寸解析与格式化 ---------------- */
  function parseSize(v) {
    if (typeof v === "number" && isFinite(v) && v >= 0) return v;
    if (typeof v !== "string") return 0;
    const m = v.trim().match(/^([\d.]+)\s*(B|KB|MB|GB|TB)?$/i);
    if (!m) return 0;
    const n = parseFloat(m[1]);
    const unit = (m[2] || "B").toUpperCase();
    const factor = { B: 1, KB: 1024, MB: 1048576, GB: 1073741824, TB: 1099511627776 }[unit] || 1;
    return Math.round(n * factor);
  }

  function formatSize(bytes) {
    if (!bytes || bytes <= 0) return "0 B";
    const units = ["B", "KB", "MB", "GB", "TB"];
    const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
    const v = bytes / Math.pow(1024, i);
    return (i === 0 ? Math.round(v) : v.toFixed(v < 10 ? 1 : 0)) + " " + units[i];
  }

  /* ---------------- Capacity：容量统计（始终统计全部资料） --------------- */
  const Capacity = {
    render() {
      const all = Store.all;
      const groups = new Map();
      let total = 0, known = 0;
      all.forEach((r) => {
        groups.set(r.category, (groups.get(r.category) || 0) + r.size);
        if (r.size > 0) known += 1;
        total += r.size;
      });
      const bars = UI.el("capacityBars");
      const totalEl = UI.el("capacityTotal");
      const note = UI.el("capacityNote");

      if (!all.length) {
        bars.innerHTML = "";
        totalEl.textContent = "";
        note.hidden = true;
        return;
      }

      totalEl.textContent = formatSize(total);
      const rows = Array.from(groups.entries())
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "zh-CN"));
      const max = Math.max.apply(null, rows.map((r) => r[1]).concat([1]));
      bars.innerHTML = rows.map(([cat, bytes]) => `
        <div class="cap-row">
          <span class="cap-label" title="${UI.esc(cat)}">${UI.esc(cat)}</span>
          <span class="cap-track"><span class="cap-fill" style="width:${Math.max(0, (bytes / max) * 100).toFixed(1)}%"></span></span>
          <span class="cap-value">${formatSize(bytes)}</span>
        </div>`).join("");

      const missing = all.length - known;
      note.hidden = missing === 0;
      if (missing > 0) {
        note.textContent = `有 ${missing} 份资料未填 size，未计入统计。`;
      }
    },
  };

  /* ---------------- Appearance：标题 / 签名 / 壁纸 / 主题 --------------- */
  const Appearance = {
    imageUrl: null,
    wallpaperToken: 0,

    applyTheme(theme) {
      document.documentElement.classList.toggle("dark", theme === "dark");
      const t = UI.el("themeToggle");
      if (t) t.textContent = theme === "dark" ? "切浅色" : "切深色";
    },

    applyText(prefs) {
      document.title = prefs.title;
      UI.el("siteTitle").textContent = prefs.title;
      UI.el("siteSignature").textContent = prefs.signature;
      UI.el("siteSignature").hidden = !prefs.signature;
    },

    applyWallpaper(prefs) {
      const body = document.body;
      const w = prefs.wallpaper || { kind: "none" };
      const token = ++this.wallpaperToken; // 防止旧的异步读取覆盖新选择
      if (this.imageUrl) { URL.revokeObjectURL(this.imageUrl); this.imageUrl = null; }

      const set = (css) => {
        const active = !!css && css !== "none";
        body.style.setProperty("--wallpaper-image", active ? css : "none");
        body.classList.toggle("has-wallpaper", active);
      };

      if (w.kind === "preset" && w.css) {
        set(w.css);
      } else if (w.kind === "upload") {
        window.Settings.getImage().then((blob) => {
          if (token !== this.wallpaperToken) return; // 已切换其它壁纸，丢弃旧结果
          if (blob) {
            this.imageUrl = URL.createObjectURL(blob);
            set(`url("${this.imageUrl}")`);
          } else {
            set("none"); // 图片丢失（清理数据/换设备）→ 自动回退无壁纸
          }
        });
      } else {
        set("none");
      }
    },

    apply() {
      const prefs = window.Settings.get();
      this.applyTheme(prefs.theme);
      this.applyText(prefs);
      this.applyWallpaper(prefs);
      return prefs;
    },
  };

  /* ---------------- UI：渲染 ---------------- */
  const UI = {
    el(id) { return document.getElementById(id); },
    esc(s) {
      return String(s).replace(/[&<>"']/g, (c) =>
        ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
      );
    },

    renderChips() {
      const cats = this.el("categoryFilters");
      const tags = this.el("tagFilters");
      cats.innerHTML = ["", ...Store.categories()]
        .map((c) => {
          const active = Store.state.category === c;
          return `<button class="chip${active ? " is-active" : ""}" type="button" data-category="${this.esc(c)}">${c ? this.esc(c) : "全部"}</button>`;
        })
        .join("");
      tags.innerHTML = ["", ...Store.tags().map((t) => t[0])]
        .map((t) => {
          const active = Store.state.tag === t;
          return `<button class="chip chip-tag${active ? " is-active" : ""}" type="button" data-tag="${this.esc(t)}">${t ? "# " + this.esc(t) : "全部"}</button>`;
        })
        .join("");
    },

    render() {
      const list = Store.query();
      const grid = this.el("grid");
      const empty = this.el("empty");

      grid.innerHTML = list
        .map((r) => {
          const ft = FileType.of(r.file);
          return `
          <article class="card" data-file="${this.esc(r.file)}" data-title="${this.esc(r.title)}">
            <div class="card-top">
              <span class="file-type">${this.esc(ft.label)}</span>
            </div>
            <h3 class="card-title" title="${this.esc(r.title)}">${this.esc(r.title)}</h3>
            <p class="card-desc">${r.desc ? this.esc(r.desc) : "—"}</p>
            <div class="card-tags">
              ${r.tags.map((t) => `<span class="tag"># ${this.esc(t)}</span>`).join("")}
            </div>
            <div class="card-foot">
              <span class="card-cat">${this.esc(r.category)}${r.size ? " · " + formatSize(r.size) : ""}</span>
              <span class="card-actions">
                ${ft.preview !== "none" ? `<button class="mini-btn" type="button" data-preview="${this.esc(r.file)}">预览</button>` : ""}
                <a class="mini-btn" href="${this.esc(r.file)}" download>下载</a>
              </span>
            </div>
          </article>`;
        })
        .join("");

      empty.hidden = list.length !== 0;
      grid.hidden = list.length === 0;

      this.el("resultCount").textContent = `显示 ${list.length} / ${Store.all.length} 份资料`;
      this.el("clearFilters").hidden = !Store.hasFilter();
      this.el("footerCount").textContent = String(Store.all.length);
      this.renderChips();
      Capacity.render();
    },

    openPreview(file, title) {
      const ft = FileType.of(file);
      const body = this.el("previewBody");
      const dl = this.el("previewDownload");
      this.el("previewTitle").textContent = title;
      dl.href = file;
      dl.setAttribute("download", "");

      if (ft.preview === "image") {
        body.innerHTML = `<img class="preview-image" src="${this.esc(file)}" alt="${this.esc(title)}" />`;
      } else if (ft.preview === "pdf") {
        body.innerHTML = `<iframe class="preview-frame" src="${this.esc(file)}" title="${this.esc(title)}"></iframe>`;
      } else if (ft.preview === "text") {
        body.innerHTML = `<pre class="preview-text" id="previewText">加载中…</pre>`;
        fetch(file)
          .then((res) => { if (!res.ok) throw new Error(); return res.text(); })
          .then((txt) => { this.el("previewText").textContent = txt; })
          .catch(() => { this.el("previewText").textContent = "无法读取内容（本地直接打开文件时浏览器可能限制读取，部署后正常）。请使用下载查看。"; });
      } else {
        body.innerHTML = `<div class="preview-note"><p>这类文件浏览器无法直接预览。</p><p>请点击右下角「下载文件」用本地软件打开。</p></div>`;
      }

      const modal = this.el("preview");
      modal.hidden = false;
      document.body.classList.add("modal-open");
      modal.querySelector("[data-close]").focus();
    },

    closePreview() {
      this.el("preview").hidden = true;
      if (this.el("settings").hidden) document.body.classList.remove("modal-open");
    },
  };

  /* ---------------- 设置面板 ---------------- */
  const Panel = {
    msg(text) { UI.el("settingsMsg").textContent = text || ""; },

    renderChoices(prefs) {
      const box = UI.el("wallpaperChoices");
      const opts = [{ id: "none", name: "默认", css: "" }].concat(window.Settings.presets());
      box.innerHTML = opts.map((p) => {
        const active = prefs.wallpaper.kind === "preset" && prefs.wallpaper.id === p.id ||
                       (p.id === "none" && prefs.wallpaper.kind === "none");
        const preview = p.id === "none" ? "var(--bg)" : p.css;
        return `<button class="wallpaper-choice${active ? " is-active" : ""}" type="button"
          data-wallpaper-id="${UI.esc(p.id)}" data-wallpaper-css="${UI.esc(p.css)}"
          data-wallpaper-name="${UI.esc(p.name)}" aria-pressed="${active}">
          <span class="wallpaper-swatch" style="background:${preview}"></span>
          <span>${UI.esc(p.name)}</span>
        </button>`;
      }).join("") + (prefs.wallpaper.kind === "upload"
        ? `<button class="wallpaper-choice is-active" type="button" data-wallpaper-upload aria-pressed="true">
             <span class="wallpaper-swatch" id="uploadSwatch"></span><span>我的图片</span>
           </button>` : "");
      if (prefs.wallpaper.kind === "upload") this.showUploadSwatch();
    },

    showUploadSwatch() {
      window.Settings.getImage().then((blob) => {
        const el = UI.el("uploadSwatch");
        if (!el) return;
        if (blob) el.style.backgroundImage = `url("${URL.createObjectURL(blob)}")`;
        else el.style.background = "var(--line)";
      });
    },

    fill() {
      const prefs = window.Settings.get();
      UI.el("settingTitle").value = prefs.title;
      UI.el("settingSignature").value = prefs.signature;
      UI.el("wallpaperClear").hidden = prefs.wallpaper.kind !== "upload";
      this.renderChoices(prefs);
      this.msg("");
    },

    open() {
      this.fill();
      UI.el("settings").hidden = false;
      document.body.classList.add("modal-open");
      UI.el("settingTitle").focus();
    },

    close() {
      UI.el("settings").hidden = true;
      if (UI.el("preview").hidden) document.body.classList.remove("modal-open");
    },

    saveText() {
      const prefs = window.Settings.patch({
        title: UI.el("settingTitle").value.trim().slice(0, 80) || "我的资料站",
        signature: UI.el("settingSignature").value.trim().slice(0, 200),
      });
      Appearance.applyText(prefs);
      this.msg("标题和签名已保存（仅本机）");
    },

    choose(id, css, name) {
      if (id === "none") {
        const prefs = window.Settings.patch({ wallpaper: { kind: "none", id: "", name: "", css: "" } });
        Appearance.applyWallpaper(prefs);
      } else {
        const prefs = window.Settings.patch({ wallpaper: { kind: "preset", id: id, name: name, css: css } });
        Appearance.applyWallpaper(prefs);
      }
      this.fill();
    },

    async upload(file) {
      if (!file) return;
      if (!/^image\//.test(file.type)) { this.msg("请选择图片文件"); return; }
      if (file.size > window.Settings.MAX_IMAGE_BYTES) { this.msg("图片超过 5MB，请换一张"); return; }
      try {
        await window.Settings.saveImage(file);
        const prefs = window.Settings.patch({ wallpaper: { kind: "upload", id: "upload", name: "我的图片", css: "" } });
        Appearance.applyWallpaper(prefs);
        this.fill();
        this.msg("壁纸已设置（仅本机）");
      } catch (e) {
        this.msg("保存失败：浏览器可能禁用了本地存储");
      }
    },

    async exportFile() {
      const data = await window.Settings.exportAll();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "站点设置.json";
      a.click();
      URL.revokeObjectURL(url);
      this.msg("设置已导出为 JSON 文件");
    },

    async importFile(file) {
      if (!file) return;
      try {
        const text = await file.text();
        await window.Settings.importAll(JSON.parse(text));
        Appearance.apply();
        this.fill();
        this.msg("设置已导入并生效");
      } catch (e) {
        this.msg("导入失败：" + (e && e.message ? e.message : "文件格式不对"));
      }
    },
  };

  /* ---------------- 事件绑定 ---------------- */
  function bind() {
    const search = UI.el("search");
    let timer;
    search.addEventListener("input", () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        Store.state.query = search.value;
        UI.render();
      }, 120);
    });

    UI.el("sort").addEventListener("change", (e) => {
      Store.state.sort = e.target.value;
      UI.render();
    });

    UI.el("categoryFilters").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-category]");
      if (!btn) return;
      Store.state.category = btn.dataset.category;
      UI.render();
    });

    UI.el("tagFilters").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-tag]");
      if (!btn) return;
      Store.state.tag = btn.dataset.tag;
      UI.render();
    });

    function clear() {
      Store.reset();
      search.value = "";
      UI.render();
    }
    UI.el("clearFilters").addEventListener("click", clear);
    UI.el("empty").addEventListener("click", (e) => { if (e.target.hasAttribute("data-clear")) clear(); });

    UI.el("grid").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-preview]");
      if (!btn) return;
      const card = btn.closest(".card");
      UI.openPreview(btn.dataset.preview, card.dataset.title);
    });

    const preview = UI.el("preview");
    preview.addEventListener("click", (e) => { if (e.target.hasAttribute("data-close")) UI.closePreview(); });
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (!UI.el("settings").hidden) Panel.close();
      else if (!preview.hidden) UI.closePreview();
    });

    UI.el("themeToggle").addEventListener("click", () => {
      const prefs = window.Settings.patch({ theme: document.documentElement.classList.contains("dark") ? "light" : "dark" });
      Appearance.applyTheme(prefs.theme);
    });

    // 设置面板
    UI.el("settingsOpen").addEventListener("click", () => Panel.open());
    UI.el("settingsClose").addEventListener("click", () => Panel.close());
    UI.el("settings").addEventListener("click", (e) => {
      if (e.target.hasAttribute("data-close-settings")) Panel.close();
    });
    UI.el("settingTitle").addEventListener("change", () => Panel.saveText());
    UI.el("settingSignature").addEventListener("change", () => Panel.saveText());
    UI.el("wallpaperChoices").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-wallpaper-id]");
      if (btn) Panel.choose(btn.dataset.wallpaperId, btn.dataset.wallpaperCss, btn.dataset.wallpaperName);
    });
    UI.el("wallpaperFile").addEventListener("change", (e) => {
      Panel.upload(e.target.files[0]);
      e.target.value = "";
    });
    UI.el("wallpaperClear").addEventListener("click", async () => {
      await window.Settings.clearImage();
      const prefs = window.Settings.patch({ wallpaper: { kind: "none", id: "", name: "", css: "" } });
      Appearance.applyWallpaper(prefs);
      Panel.fill();
      Panel.msg("已移除上传的壁纸");
    });
    UI.el("exportSettings").addEventListener("click", () => Panel.exportFile());
    UI.el("importSettings").addEventListener("change", (e) => {
      Panel.importFile(e.target.files[0]);
      e.target.value = "";
    });
    UI.el("resetSettings").addEventListener("click", async () => {
      await window.Settings.clearImage();
      window.Settings.reset();
      Appearance.apply();
      Panel.fill();
      Panel.msg("已恢复站点默认设置");
    });
  }

  /* ---------------- 启动 ---------------- */
  Store.load();
  bind();
  Appearance.apply();
  UI.render();
})();
