/**
 * 资料站逻辑 —— 原生 JS，无框架、无构建。
 * 分层：FileType（类型识别）→ Store（数据与查询）→ UI（渲染）→ 事件绑定。
 * 以后要加功能（如统计、收藏），在对应层加即可，不必推倒重来。
 */
(function () {
  "use strict";

  /* ---------------- FileType：根据扩展名决定图标与预览方式 --------------- */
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
              <span class="card-cat">${this.esc(r.category)}</span>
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
      document.body.classList.remove("modal-open");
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

    const modal = UI.el("preview");
    modal.addEventListener("click", (e) => { if (e.target.hasAttribute("data-close")) UI.closePreview(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !modal.hidden) UI.closePreview(); });

    const toggle = UI.el("themeToggle");
    const saved = localStorage.getItem("site-theme");
    if (saved === "dark") document.documentElement.classList.add("dark");
    const syncLabel = () => {
      toggle.textContent = document.documentElement.classList.contains("dark") ? "切浅色" : "切深色";
    };
    syncLabel();
    toggle.addEventListener("click", () => {
      const dark = document.documentElement.classList.toggle("dark");
      localStorage.setItem("site-theme", dark ? "dark" : "light");
      syncLabel();
    });
  }

  /* ---------------- 启动 ---------------- */
  Store.load();
  bind();
  UI.render();
})();
