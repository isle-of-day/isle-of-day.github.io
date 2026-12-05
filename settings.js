/**
 * 设置层 —— 原生 JS，无框架、无构建。
 * 职责：读写访客的本地设置（标题/签名/主题/壁纸），以及上传壁纸的图片存储。
 * 存什么：
 *   - 文本设置 → localStorage（小数据，读写同步）
 *   - 上传壁纸 → IndexedDB（图片是大数据，localStorage 装不下）
 * 所有写入都包 try/catch：浏览器配额满或隐私模式禁用存储时，降级为「本次会话有效」。
 */
(function () {
  "use strict";

  var PREF_KEY = "site-prefs-v2";
  var DB_NAME = "site-wallpaper";
  var DB_STORE = "images";
  var IMAGE_KEY = "current";
  var MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB

  var memory = {}; // localStorage 不可用时的兜底
  var dbPromise = null;

  function defaults() {
    var s = window.SITE_SETTINGS || {};
    return {
      title: s.title || "我的资料站",
      signature: s.signature || "",
      theme: "light",
      wallpaper: { kind: "none", id: "", name: "", css: "" },
    };
  }

  function safeGet() {
    try {
      var raw = localStorage.getItem(PREF_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return { ...memory };
    }
  }

  function safeSet(obj) {
    memory = obj;
    try {
      localStorage.setItem(PREF_KEY, JSON.stringify(obj));
      return true;
    } catch (e) {
      return false; // 隐私模式/配额满：仍保存在内存，刷新失效
    }
  }

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      try {
        var req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = function () {
          var db = req.result;
          if (!db.objectStoreNames.contains(DB_STORE)) db.createObjectStore(DB_STORE);
        };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { reject(req.error); };
      } catch (e) {
        reject(e);
      }
    });
    return dbPromise;
  }

  var Settings = {
    MAX_IMAGE_BYTES: MAX_IMAGE_BYTES,

    get: function () {
      var base = defaults();
      var saved = safeGet() || {};
      // 逐字段合并，坏数据不会影响其它字段
      if (typeof saved.title === "string") base.title = saved.title;
      if (typeof saved.signature === "string") base.signature = saved.signature;
      if (saved.theme === "dark" || saved.theme === "light") base.theme = saved.theme;
      if (saved.wallpaper && typeof saved.wallpaper === "object") {
        var w = saved.wallpaper;
        if (w.kind === "preset" || w.kind === "upload" || w.kind === "none") {
          base.wallpaper = {
            kind: w.kind,
            id: String(w.id || ""),
            name: String(w.name || ""),
            css: String(w.css || ""),
          };
        }
      }
      return base;
    },

    patch: function (part) {
      var next = { ...this.get(), ...part };
      safeSet(next);
      return next;
    },

    reset: function () {
      safeSet(defaults());
      return this.get();
    },

    presets: function () {
      var list = (window.SITE_SETTINGS || {}).wallpapers || [];
      return Array.isArray(list) ? list.filter(function (p) { return p && p.id && p.css; }) : [];
    },

    // IndexedDB：只保留一张上传壁纸（后来者覆盖）
    saveImage: function (blob) {
      return openDB().then(function (db) {
        return new Promise(function (resolve, reject) {
          var tx = db.transaction(DB_STORE, "readwrite");
          tx.objectStore(DB_STORE).put(blob, IMAGE_KEY);
          tx.oncomplete = function () { resolve(); };
          tx.onerror = function () { reject(tx.error); };
        });
      });
    },

    getImage: function () {
      return openDB().then(function (db) {
        return new Promise(function (resolve, reject) {
          var req = db.transaction(DB_STORE, "readonly").objectStore(DB_STORE).get(IMAGE_KEY);
          req.onsuccess = function () { resolve(req.result || null); };
          req.onerror = function () { reject(req.error); };
        });
      }).catch(function () { return null; });
    },

    clearImage: function () {
      return openDB().then(function (db) {
        return new Promise(function (resolve) {
          var tx = db.transaction(DB_STORE, "readwrite");
          tx.objectStore(DB_STORE).delete(IMAGE_KEY);
          tx.oncomplete = resolve;
          tx.onerror = resolve;
        });
      }).catch(function () {});
    },

    // 导出：文本设置 + 壁纸 data URL，一个 JSON 文件带走
    exportAll: function () {
      var prefs = this.get();
      return this.getImage().then(function (blob) {
        return new Promise(function (resolve) {
          if (!blob) return resolve({ app: "personal-files-site", version: 1, prefs: prefs, image: null });
          var reader = new FileReader();
          reader.onload = function () {
            resolve({ app: "personal-files-site", version: 1, prefs: prefs, image: { dataUrl: reader.result } });
          };
          reader.onerror = function () {
            resolve({ app: "personal-files-site", version: 1, prefs: prefs, image: null });
          };
          reader.readAsDataURL(blob);
        });
      });
    },

    // 导入：校验结构 → 写回设置与壁纸
    importAll: function (data) {
      if (!data || data.app !== "personal-files-site" || typeof data.prefs !== "object") {
        return Promise.reject(new Error("文件格式不对"));
      }
      var self = this;
      var p = data.prefs;
      var patch = {};
      if (typeof p.title === "string") patch.title = p.title.slice(0, 80);
      if (typeof p.signature === "string") patch.signature = p.signature.slice(0, 200);
      if (p.theme === "dark" || p.theme === "light") patch.theme = p.theme;
      if (p.wallpaper && typeof p.wallpaper === "object") patch.wallpaper = {
        kind: ["none", "preset", "upload"].indexOf(p.wallpaper.kind) >= 0 ? p.wallpaper.kind : "none",
        id: String(p.wallpaper.id || "").slice(0, 40),
        name: String(p.wallpaper.name || "").slice(0, 40),
        css: String(p.wallpaper.css || "").slice(0, 300),
      };
      self.patch(patch);

      if (!data.image || typeof data.image.dataUrl !== "string" ||
          data.image.dataUrl.indexOf("data:image/") !== 0) {
        return self.clearImage();
      }
      return new Promise(function (resolve, reject) {
        fetch(data.image.dataUrl)
          .then(function (r) { return r.blob(); })
          .then(function (blob) {
            if (blob.size > MAX_IMAGE_BYTES) return reject(new Error("图片超过 5MB"));
            return self.saveImage(blob);
          })
          .then(resolve, reject);
      });
    },
  };

  window.Settings = Settings;
})();
