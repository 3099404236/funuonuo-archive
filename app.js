/* ================================================================
   弗糯糯全收集站 · FuNuoNuo Archive Interactive App
   ================================================================ */

(function () {
  const STORAGE_KEYS = {
    theme: "fn_archive_theme",
    rua: "fn_archive_rua_count",
    favs: "fn_archive_favorites_v1",
    custom: "fn_archive_custom_items_v1"
  };

  // localStorage 可能被禁用（隐私模式）或数据损坏：读写都不能让整页脚本崩掉
  const store = {
    get(key) {
      try { return localStorage.getItem(key); } catch (e) { return null; }
    },
    set(key, value) {
      try { localStorage.setItem(key, value); } catch (e) { /* 存不了就算了，页面照常用 */ }
    },
    getList(key) {
      try {
        const v = JSON.parse(localStorage.getItem(key) || "[]");
        return Array.isArray(v) ? v : [];
      } catch (e) {
        return [];
      }
    }
  };

  const VIDEO_PAGE_SIZE = window.matchMedia("(max-width: 600px)").matches ? 6 : 12;

  const state = {
    theme: store.get(STORAGE_KEYS.theme) || "mochi",
    ruaCount: parseInt(store.get(STORAGE_KEYS.rua) || "0", 10) || 0,
    favs: store.getList(STORAGE_KEYS.favs),
    customItems: store.getList(STORAGE_KEYS.custom),
    videoLimit: VIDEO_PAGE_SIZE,
    videoCat: "全部",
    videoQuery: "",
    artCat: "全部",
    artQuery: "",
    stickerCat: "全部",
    portalCat: "全部",
    lightboxIndex: 0,
    filteredArts: []
  };

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  // ---------- Toast ----------
  let toastTimer = null;
  function showToast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2300);
  }

  // ---------- Theme ----------
  function applyTheme(t) {
    state.theme = t;
    document.documentElement.setAttribute("data-theme", t);
    store.set(STORAGE_KEYS.theme, t);
    $("#themeToggleBtn").textContent = t === "mochi" ? "🌙 彼岸夜曲" : "🍡 软糯白昼";
  }

  $("#themeToggleBtn").addEventListener("click", () => {
    applyTheme(state.theme === "mochi" ? "requiem" : "mochi");
    showToast(state.theme === "mochi" ? "已切换到「软糯白昼」主题 🍡" : "已切换到「彼岸夜曲」主题 🌺");
  });
  applyTheme(state.theme);

  // ---------- Falling Spider-Lily Petals ----------
  function initPetals() {
    const canvas = $("#petalCanvas");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      canvas.style.display = "none";
      return;
    }
    const ctx = canvas.getContext("2d");
    let w, h;
    const resize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const petals = Array.from({ length: 24 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      size: 4 + Math.random() * 6,
      vx: -0.35 - Math.random() * 0.55,
      vy: 0.45 + Math.random() * 0.85,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.03,
      alpha: 0.25 + Math.random() * 0.4
    }));

    function tick() {
      ctx.clearRect(0, 0, w, h);
      const dark = state.theme === "requiem";
      for (const p of petals) {
        p.x += p.vx + Math.sin(p.y * 0.012) * 0.35;
        p.y += p.vy;
        p.rot += p.vrot;
        if (p.y > h + 20) { p.y = -20; p.x = Math.random() * (w + 120); }
        if (p.x < -30) { p.x = w + 20; }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = dark ? "#ff5c7c" : "#d93b5c";
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 1.4, p.size * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      requestAnimationFrame(tick);
    }
    tick();
  }
  initPetals();

  // ---------- Rua & Quotes ----------
  let mascotTimer = null;
  function triggerRua(fromMascot = false) {
    state.ruaCount += 1;
    store.set(STORAGE_KEYS.rua, String(state.ruaCount));
    $("#ruaCount").textContent = state.ruaCount;

    const sprite = $("#heroSprite");
    sprite.classList.remove("squish");
    void sprite.offsetWidth;
    sprite.classList.add("squish");

    const q = window.FN_DATA.quotes[Math.floor(Math.random() * window.FN_DATA.quotes.length)];
    $("#heroQuoteText").textContent = q;

    const mt = $("#mascotToast");
    mt.textContent = q;
    mt.classList.add("show");
    clearTimeout(mascotTimer);
    mascotTimer = setTimeout(() => mt.classList.remove("show"), 3200);

    if (!fromMascot) {
      showToast(`Rua 了一下糯糯！(第 ${state.ruaCount} 次 ✨)`);
    }
  }

  $("#ruaCount").textContent = state.ruaCount;
  $("#ruaHeroBtn").addEventListener("click", () => triggerRua(false));
  $("#floatSticker1").addEventListener("click", () => triggerRua(false));
  $("#floatSticker2").addEventListener("click", () => triggerRua(false));
  $("#mascotBtn").addEventListener("click", () => triggerRua(true));

  // ---------- Data Accessors (Built-in + User Custom) ----------
  function getAllVideos() {
    const customVids = state.customItems.filter((x) => x.kind === "video");
    return [...customVids, ...window.FN_DATA.videos];
  }
  function getAllArts() {
    const customArts = state.customItems.filter((x) => x.kind === "art");
    return [...customArts, ...window.FN_DATA.artworks];
  }
  function getAllPortals() {
    const customPortals = state.customItems.filter((x) => x.kind === "portal");
    return [...customPortals, ...window.FN_DATA.externalPortals];
  }

  function updateStats() {
    $("#statVideos").textContent = `${getAllVideos().length}+`;
    $("#statArts").textContent = String(getAllArts().length);
    $("#statStickers").textContent = String(window.FN_DATA.stickers.length);
    $("#statPortals").textContent = String(getAllPortals().length);
    $("#favCountBadge").textContent = String(state.favs.length);
    $("#customCount").textContent = String(state.customItems.length);
  }

  // ---------- Favorites ----------
  function isFav(id) {
    return state.favs.some((f) => f.id === id);
  }

  function toggleFav(item) {
    const idx = state.favs.findIndex((f) => f.id === item.id);
    if (idx >= 0) {
      state.favs.splice(idx, 1);
      showToast("已移出收藏夹");
    } else {
      state.favs.unshift(item);
      showToast(`已收藏「${item.title}」♥`);
    }
    store.set(STORAGE_KEYS.favs, JSON.stringify(state.favs));
    updateStats();
    renderVideos();
    renderArts();
    renderStickers();
  }

  function openFavModal() {
    const body = $("#favModalBody");
    if (!state.favs.length) {
      body.innerHTML = `<p style="color:var(--text-muted); text-align:center; padding:24px 0;">收藏夹还是空的哦～点击任意视频、画作或表情包上的 ♥ 即可收藏！</p>`;
    } else {
      body.innerHTML = state.favs.map((f) => `
        <div class="custom-item">
          <div style="min-width:0;">
            <div style="font-weight:700; font-size:0.9rem; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(f.title)}</div>
            <div style="font-size:0.76rem; color:var(--text-faint);">${escapeHtml(f.kindLabel)} · ${escapeHtml(f.sub || "")}</div>
          </div>
          <div style="display:flex; gap:6px; flex-shrink:0;">
            <a class="mini-btn primary" href="${escapeAttr(f.url)}" target="_blank" rel="noopener">打开 ↗</a>
            <button class="mini-btn" type="button" data-remove-fav="${escapeAttr(f.id)}">移除</button>
          </div>
        </div>
      `).join("");
      body.querySelectorAll("[data-remove-fav]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-remove-fav");
          state.favs = state.favs.filter((x) => x.id !== id);
          store.set(STORAGE_KEYS.favs, JSON.stringify(state.favs));
          updateStats();
          renderVideos();
          renderArts();
          renderStickers();
          openFavModal();
        });
      });
    }
    $("#favModal").classList.add("open");
  }

  $("#openFavBtn").addEventListener("click", openFavModal);
  $("#closeFavModal").addEventListener("click", () => $("#favModal").classList.remove("open"));

  // ---------- Escape Helpers ----------
  function escapeHtml(s) {
    return String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function escapeAttr(s) {
    return escapeHtml(s);
  }

  // ---------- Section 1: Timeline ----------
  function renderTimeline() {
    $("#timelineList").innerHTML = window.FN_DATA.timeline.map((t) => `
      <div class="timeline-card">
        <div class="timeline-top">
          <span class="tl-date">${escapeHtml(t.date)}</span>
          <span class="tl-badge">${escapeHtml(t.badge)}</span>
        </div>
        <h4>${escapeHtml(t.title)}</h4>
        <p>${escapeHtml(t.desc)}</p>
      </div>
    `).join("");
  }
  renderTimeline();

  // Origin watch buttons
  const openOriginVideo = () => {
    const v = window.FN_DATA.videos.find((x) => x.id === "v-origin-bili") || window.FN_DATA.videos[0];
    if (v) openVideoPlayer(v);
  };
  $("#watchOriginBtn").addEventListener("click", openOriginVideo);
  $("#originPlayTrigger").addEventListener("click", openOriginVideo);

  // ---------- Hero Fat/Slim Mode Toggle ----------
  function setHeroMode(mode) {
    const sprite = $("#heroSprite");
    const fatBtn = $("#heroModeFat");
    const slimBtn = $("#heroModeSlim");
    if (mode === "fat") {
      sprite.src = "assets/fat/fat_belly_plush.webp";
      sprite.alt = "胖胖大肚毛绒肥糯糯";
      sprite.classList.add("hero-sprite-plush");
      fatBtn.classList.add("active");
      slimBtn.classList.remove("active");
      $("#heroQuoteText").textContent = "糯糯胖得起不来了！快 rua 一下 Q 弹小肚子~";
    } else {
      sprite.src = "assets/hero/phrolova_sprite.webp";
      sprite.alt = "原版弗洛洛立绘";
      sprite.classList.remove("hero-sprite-plush");
      slimBtn.classList.add("active");
      fatBtn.classList.remove("active");
      $("#heroQuoteText").textContent = "“不如坐下来，听我把这首完整的曲子演奏完成。”";
    }
  }
  $("#heroModeFat")?.addEventListener("click", () => { setHeroMode("fat"); showToast("已切换成圆滚滚「胖胖肥糯糯」🍡"); });
  $("#heroModeSlim")?.addEventListener("click", () => { setHeroMode("slim"); showToast("已切换回高冷「原版弗洛洛」🌺"); });

  // ---------- Featured Fat Nuonuo Showcase ----------
  function renderFatShowcase() {
    const grid = $("#fatShowcaseGrid");
    if (!grid || !window.FN_DATA.fatShowcase) return;
    grid.innerHTML = window.FN_DATA.fatShowcase.map((f) => `
      <article class="fat-card">
        <div class="fat-media" data-fat-preview="${escapeAttr(f.id)}">
          <img src="${escapeAttr(f.src)}" alt="${escapeAttr(f.title)}" loading="lazy" />
          <span class="gif-pill">${escapeHtml(f.badge)}</span>
        </div>
        <div class="fat-card-body">
          <h3>${escapeHtml(f.title)}</h3>
          <p>${escapeHtml(f.desc)}</p>
          <div class="card-actions" style="margin-top:6px; padding-top:8px;">
            <a class="mini-btn primary" href="${escapeAttr(f.src)}" download>⬇ 保存</a>
            <button type="button" class="mini-btn" data-fat-meme="${escapeAttr(f.src)}">去配字</button>
            <a class="mini-btn" href="${escapeAttr(f.sourceUrl)}" target="_blank" rel="noopener" style="margin-left:auto;">原出处 ↗</a>
          </div>
        </div>
      </article>
    `).join("");

    grid.querySelectorAll("[data-fat-preview]").forEach((el) => {
      el.addEventListener("click", () => {
        const f = window.FN_DATA.fatShowcase.find((x) => x.id === el.getAttribute("data-fat-preview"));
        if (!f) return;
        $("#lightboxTitle").textContent = f.title;
        $("#lightboxImg").src = f.src;
        $("#lightboxArtist").textContent = f.desc;
        $("#lightboxTags").innerHTML = `<span class="mini-tag">#${escapeHtml(f.badge)}</span><span class="mini-tag">#肥糯糯</span>`;
        $("#lbDownloadBtn").href = f.src;
        $("#lbSourceBtn").href = f.sourceUrl;
        $("#lightboxModal").classList.add("open");
      });
    });

    grid.querySelectorAll("[data-fat-meme]").forEach((btn) => {
      btn.addEventListener("click", () => {
        $("#memeBgSelect").value = btn.getAttribute("data-fat-meme");
        drawMeme();
        $("#memeStudio").scrollIntoView({ behavior: "smooth", block: "center" });
        showToast("已带入肥糯糯底图，快配字整活吧 🍡");
      });
    });
  }
  renderFatShowcase();

  $("#jumpFatVideosBtn")?.addEventListener("click", () => {
    state.videoCat = "肥糯糯专区";
    state.videoLimit = VIDEO_PAGE_SIZE;
    renderVideoFilters();
    renderVideos();
    $("#videos").scrollIntoView({ behavior: "smooth", block: "start" });
    showToast("已筛选「肥糯糯专区」全部 9 部精选视频 🎬");
  });

  // ---------- Section 2: Videos ----------
  const VIDEO_CATS = ["全部", "肥糯糯专区", "起源经典", "软糯治愈", "日常小剧场", "MMD与动画", "表情包合集", "官方与联动"];

  function renderVideoFilters() {
    $("#videoFilters").innerHTML = VIDEO_CATS.map((c) => `
      <button type="button" class="chip ${state.videoCat === c ? "active" : ""}" data-vcat="${c}">${c}</button>
    `).join("");
    $$("#videoFilters .chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.videoCat = btn.getAttribute("data-vcat");
        state.videoLimit = VIDEO_PAGE_SIZE;
        renderVideoFilters();
        renderVideos();
      });
    });
  }

  function renderVideos() {
    const q = state.videoQuery.trim().toLowerCase();
    const list = getAllVideos().filter((v) => {
      const catOk = state.videoCat === "全部" || v.category === state.videoCat;
      const qOk = !q || [v.title, v.author, v.bvid, v.desc, v.category].join(" ").toLowerCase().includes(q);
      return catOk && qOk;
    });

    const grid = $("#videoGrid");
    if (!list.length) {
      grid.innerHTML = `<p style="color:var(--text-muted); grid-column:1/-1; text-align:center; padding:32px;">没有搜到匹配的弗糯糯视频，换个关键词试试吧～</p>`;
      updateVideoMore(0, 0);
      return;
    }

    const shown = list.slice(0, state.videoLimit);
    updateVideoMore(shown.length, list.length);

    grid.innerHTML = shown.map((v) => {
      const saved = isFav(v.id);
      const badgeText = v.bvid ? v.bvid : (v.ytId ? "YouTube" : "外链直达");
      return `
        <article class="video-card">
          <div class="video-cover" data-play-vid="${escapeAttr(v.id)}">
            <img src="${escapeAttr(v.cover)}" alt="${escapeAttr(v.title)}" loading="lazy" />
            <div class="cover-top-tags">
              <span class="cat-badge">${escapeHtml(v.category)}</span>
              <span class="bv-tag">${escapeHtml(badgeText)}</span>
            </div>
            <div class="play-circle" aria-hidden="true">▶</div>
          </div>
          <div class="video-body">
            <h3 class="video-title" title="${escapeAttr(v.title)}">${escapeHtml(v.title)}</h3>
            <div class="video-meta">
              <span>👤 ${escapeHtml(v.author || "二创作者")}</span>
              <span>${escapeHtml(v.date || "")}</span>
            </div>
            <p class="video-desc">${escapeHtml(v.desc || "")}</p>
            <div class="card-actions">
              <button type="button" class="mini-btn primary" data-play-vid="${escapeAttr(v.id)}">▶ 站内看</button>
              <a class="mini-btn" href="${escapeAttr(v.url)}" target="_blank" rel="noopener">原站 ↗</a>
              ${v.bvid ? `<button type="button" class="mini-btn" data-copy-bv="${escapeAttr(v.bvid)}">复制BV</button>` : ""}
              <button type="button" class="mini-btn fav ${saved ? "saved" : ""}" style="margin-left:auto;" data-fav-vid="${escapeAttr(v.id)}">${saved ? "♥" : "♡"}</button>
            </div>
          </div>
        </article>
      `;
    }).join("");

    grid.querySelectorAll("[data-play-vid]").forEach((el) => {
      el.addEventListener("click", () => {
        const v = getAllVideos().find((x) => x.id === el.getAttribute("data-play-vid"));
        if (v) openVideoPlayer(v);
      });
    });

    grid.querySelectorAll("[data-copy-bv]").forEach((el) => {
      el.addEventListener("click", () => {
        const bv = el.getAttribute("data-copy-bv");
        navigator.clipboard?.writeText(bv);
        showToast(`已复制 ${bv} 到剪贴板`);
      });
    });

    grid.querySelectorAll("[data-fav-vid]").forEach((el) => {
      el.addEventListener("click", () => {
        const v = getAllVideos().find((x) => x.id === el.getAttribute("data-fav-vid"));
        if (v) toggleFav({ id: v.id, title: v.title, kindLabel: "🎬 视频", sub: v.author, url: v.url });
      });
    });
  }

  function updateVideoMore(shownCount, total) {
    const btn = $("#videoMoreBtn");
    if (!btn) return;
    const rest = total - shownCount;
    btn.hidden = rest <= 0;
    btn.textContent = `加载更多视频（还有 ${rest} 部）`;
  }

  $("#videoMoreBtn")?.addEventListener("click", () => {
    state.videoLimit += VIDEO_PAGE_SIZE;
    renderVideos();
  });

  function openVideoPlayer(v) {
    $("#videoModalTitle").textContent = v.title;
    $("#videoModalMeta").textContent = `作者：${v.author || "未知"} · 分类：${v.category}${v.bvid ? " · " + v.bvid : ""}`;
    $("#videoModalExtLink").href = v.url;

    const wrap = $("#videoPlayerWrap");
    if (v.bvid) {
      wrap.innerHTML = `<iframe class="player-frame" src="https://player.bilibili.com/player.html?isOutside=true&bvid=${encodeURIComponent(v.bvid)}&p=1&high_quality=1&danmaku=0&autoplay=0" scrolling="no" border="0" frameborder="no" framespacing="0" allowfullscreen="true" allow="autoplay; fullscreen; encrypted-media"></iframe>`;
    } else if (v.ytId) {
      wrap.innerHTML = `<iframe class="player-frame" src="https://www.youtube.com/embed/${encodeURIComponent(v.ytId)}" frameborder="0" allowfullscreen allow="autoplay; fullscreen"></iframe>`;
    } else {
      wrap.innerHTML = `
        <div style="padding:36px 20px; text-align:center; background:var(--bg-soft); border-radius:14px;">
          <p style="margin:0 0 14px; color:var(--text-muted);">该链接为短链或站外直链，请直接点击下方按钮跳转原站观看！</p>
          <a class="btn btn-primary" href="${escapeAttr(v.url)}" target="_blank" rel="noopener">立即前往观看 ↗</a>
        </div>
      `;
    }
    $("#videoModal").classList.add("open");
  }

  function closeVideoModal() {
    $("#videoModal").classList.remove("open");
    $("#videoPlayerWrap").innerHTML = "";
  }
  $("#closeVideoModal").addEventListener("click", closeVideoModal);
  $("#videoSearch").addEventListener("input", (e) => {
    state.videoQuery = e.target.value;
    state.videoLimit = VIDEO_PAGE_SIZE;
    renderVideos();
  });

  // ---------- Section 3: Gallery & Lightbox ----------
  const ART_CATS = ["全部", "画师同人", "官方插画", "四格漫画与设定"];

  function renderArtFilters() {
    $("#artFilters").innerHTML = ART_CATS.map((c) => `
      <button type="button" class="chip ${state.artCat === c ? "active" : ""}" data-acat="${c}">${c}</button>
    `).join("");
    $$("#artFilters .chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.artCat = btn.getAttribute("data-acat");
        renderArtFilters();
        renderArts();
      });
    });
  }

  function renderArts() {
    const q = state.artQuery.trim().toLowerCase();
    const list = getAllArts().filter((a) => {
      const catOk = state.artCat === "全部" || a.category === state.artCat;
      const qOk = !q || [a.title, a.artist, a.category, ...(a.tags || [])].join(" ").toLowerCase().includes(q);
      return catOk && qOk;
    });
    state.filteredArts = list;

    const grid = $("#artGrid");
    if (!list.length) {
      grid.innerHTML = `<p style="color:var(--text-muted); text-align:center; padding:32px;">没有匹配的画作哦～</p>`;
      return;
    }

    grid.innerHTML = list.map((a, idx) => {
      const saved = isFav(a.id);
      return `
        <figure class="art-card" style="margin:0 0 18px;">
          <div class="art-img-wrap" data-lb-idx="${idx}">
            <img src="${escapeAttr(a.src)}" alt="${escapeAttr(a.title)}" loading="lazy" />
          </div>
          <figcaption class="art-info">
            <h3 class="art-title">${escapeHtml(a.title)}</h3>
            <div class="art-artist">🖌️ ${escapeHtml(a.artist || "匿名画师")}</div>
            <div class="tag-row">
              ${(a.tags || []).map((t) => `<span class="mini-tag">#${escapeHtml(t)}</span>`).join("")}
            </div>
            <div class="card-actions" style="margin-top:4px; padding-top:8px;">
              <button type="button" class="mini-btn primary" data-lb-idx="${idx}">🔍 大图</button>
              <a class="mini-btn" href="${escapeAttr(a.src)}" download>⬇ 保存</a>
              <a class="mini-btn" href="${escapeAttr(a.sourceUrl)}" target="_blank" rel="noopener">出处 ↗</a>
              <button type="button" class="mini-btn fav ${saved ? "saved" : ""}" style="margin-left:auto;" data-fav-art="${escapeAttr(a.id)}">${saved ? "♥" : "♡"}</button>
            </div>
          </figcaption>
        </figure>
      `;
    }).join("");

    grid.querySelectorAll("[data-lb-idx]").forEach((el) => {
      el.addEventListener("click", () => openLightbox(parseInt(el.getAttribute("data-lb-idx"), 10)));
    });
    grid.querySelectorAll("[data-fav-art]").forEach((el) => {
      el.addEventListener("click", () => {
        const a = getAllArts().find((x) => x.id === el.getAttribute("data-fav-art"));
        if (a) toggleFav({ id: a.id, title: a.title, kindLabel: "🎨 画作", sub: a.artist, url: a.sourceUrl });
      });
    });
  }

  function openLightbox(idx) {
    if (!state.filteredArts.length) return;
    state.lightboxIndex = (idx + state.filteredArts.length) % state.filteredArts.length;
    const a = state.filteredArts[state.lightboxIndex];
    $("#lightboxTitle").textContent = `${a.title} (${state.lightboxIndex + 1}/${state.filteredArts.length})`;
    $("#lightboxImg").src = a.src;
    $("#lightboxImg").alt = a.title;
    $("#lightboxArtist").textContent = `画师 / 来源：${a.artist}`;
    $("#lightboxTags").innerHTML = (a.tags || []).map((t) => `<span class="mini-tag">#${escapeHtml(t)}</span>`).join("");
    $("#lbDownloadBtn").href = a.src;
    $("#lbSourceBtn").href = a.sourceUrl;
    $("#lightboxModal").classList.add("open");
  }

  $("#closeLightbox").addEventListener("click", () => $("#lightboxModal").classList.remove("open"));
  $("#lbPrevBtn").addEventListener("click", () => openLightbox(state.lightboxIndex - 1));
  $("#lbNextBtn").addEventListener("click", () => openLightbox(state.lightboxIndex + 1));
  $("#artSearch").addEventListener("input", (e) => {
    state.artQuery = e.target.value;
    renderArts();
  });

  // ---------- Section 4: Stickers & Meme Studio ----------
  const STICKER_CATS = ["全部", "肥糯糯本体", "官方动图 GIF", "Q版二创", "菲比联动"];

  function renderStickerFilters() {
    $("#stickerFilters").innerHTML = STICKER_CATS.map((c) => `
      <button type="button" class="chip ${state.stickerCat === c ? "active" : ""}" data-scat="${c}">${c}</button>
    `).join("");
    $$("#stickerFilters .chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.stickerCat = btn.getAttribute("data-scat");
        renderStickerFilters();
        renderStickers();
      });
    });
  }

  function renderStickers() {
    const list = window.FN_DATA.stickers.filter((s) => {
      if (state.stickerCat === "全部") return true;
      if (state.stickerCat === "肥糯糯本体") return s.type === "fat";
      if (state.stickerCat === "官方动图 GIF") return s.type === "gif";
      if (state.stickerCat === "Q版二创") return s.type === "chibi";
      if (state.stickerCat === "菲比联动") return s.type === "phoebe";
      return true;
    });

    const grid = $("#stickerGrid");
    grid.innerHTML = list.map((s) => {
      const saved = isFav(s.id);
      return `
        <div class="sticker-card">
          <div class="sticker-stage" data-preview-st="${escapeAttr(s.id)}">
            <img src="${escapeAttr(s.src)}" alt="${escapeAttr(s.title)}" loading="lazy" />
            <span class="gif-pill">${s.type === "gif" ? "GIF 动图" : escapeHtml(s.tag)}</span>
          </div>
          <div>
            <h3 class="sticker-name">${escapeHtml(s.title)}</h3>
            <p class="sticker-caption">${escapeHtml(s.caption)}</p>
          </div>
          <div class="card-actions" style="margin-top:auto; padding-top:8px;">
            <a class="mini-btn primary" href="${escapeAttr(s.src)}" download>⬇ 下载</a>
            <button type="button" class="mini-btn" data-meme-st="${escapeAttr(s.src)}">配字</button>
            <button type="button" class="mini-btn fav ${saved ? "saved" : ""}" style="margin-left:auto;" data-fav-st="${escapeAttr(s.id)}">${saved ? "♥" : "♡"}</button>
          </div>
        </div>
      `;
    }).join("");

    grid.querySelectorAll("[data-meme-st]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const src = btn.getAttribute("data-meme-st");
        $("#memeBgSelect").value = src;
        drawMeme();
        $("#memeStudio").scrollIntoView({ behavior: "smooth", block: "center" });
        showToast("已带入表情包配字器，快写梗吧！");
      });
    });

    grid.querySelectorAll("[data-preview-st]").forEach((el) => {
      el.addEventListener("click", () => {
        const s = window.FN_DATA.stickers.find((x) => x.id === el.getAttribute("data-preview-st"));
        if (!s) return;
        $("#lightboxTitle").textContent = s.title;
        $("#lightboxImg").src = s.src;
        $("#lightboxArtist").textContent = s.caption;
        $("#lightboxTags").innerHTML = `<span class="mini-tag">#${escapeHtml(s.tag)}</span>`;
        $("#lbDownloadBtn").href = s.src;
        $("#lbSourceBtn").href = s.sourceUrl;
        $("#lightboxModal").classList.add("open");
      });
    });

    grid.querySelectorAll("[data-fav-st]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const s = window.FN_DATA.stickers.find((x) => x.id === btn.getAttribute("data-fav-st"));
        if (s) toggleFav({ id: s.id, title: s.title, kindLabel: "😂 表情包", sub: s.tag, url: s.sourceUrl });
      });
    });
  }

  // ---------- Meme Caption Maker ----------
  const MEME_PRESETS = [
    ["糯糯胖得起不来了", "小肚子太Q弹了！"],
    ["把硬币交上来！", "煎饼炒饭给你做好的"],
    ["肥王争霸赛冠军", "吃播再胖三斤"],
    ["弗糯糯出击！", "快给我做蜜饼"],
    ["就跟老己对着干", "今天也要软糯糯"],
    ["菲比啾比别跑", "烤串帽子是我的"],
    ["忘记一只糯糯", "需要多久？永远不会！"]
  ];

  let memeImgCache = {};
  function initMemeStudio() {
    const sel = $("#memeBgSelect");
    const choices = [
      ...window.FN_DATA.stickers.map((s) => ({ label: `【表情】${s.title}`, src: s.src })),
      { label: "【起源】赤鬼《反转世界》名场面", src: "assets/videos/origin_akaoni.webp" },
      { label: "【立绘】弗洛洛全身立绘", src: "assets/hero/phrolova_sprite.webp" }
    ];
    sel.innerHTML = choices.map((c) => `<option value="${escapeAttr(c.src)}">${escapeHtml(c.label)}</option>`).join("");
    sel.value = "assets/fat/fat_belly_plush.webp";

    $("#memePresets").innerHTML = MEME_PRESETS.map((p, i) => `
      <button type="button" class="mini-btn" data-preset="${i}">${escapeHtml(p[0])}</button>
    `).join("");

    $$("#memePresets [data-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = MEME_PRESETS[parseInt(btn.getAttribute("data-preset"), 10)];
        $("#memeTopText").value = p[0];
        $("#memeBottomText").value = p[1];
        drawMeme();
      });
    });

    ["memeBgSelect", "memeTopText", "memeBottomText", "memeColor", "memeSize"].forEach((id) => {
      $("#" + id).addEventListener("input", drawMeme);
      $("#" + id).addEventListener("change", drawMeme);
    });

    $("#randomMemeBtn").addEventListener("click", () => {
      const randChoice = choices[Math.floor(Math.random() * choices.length)];
      const randPreset = MEME_PRESETS[Math.floor(Math.random() * MEME_PRESETS.length)];
      sel.value = randChoice.src;
      $("#memeTopText").value = randPreset[0];
      $("#memeBottomText").value = randPreset[1];
      drawMeme();
      showToast("随机整活完成 🎲");
    });

    $("#downloadMemeBtn").addEventListener("click", () => {
      const canvas = $("#memeCanvas");
      try {
        const url = canvas.toDataURL("image/png");
        const a = document.createElement("a");
        a.href = url;
        a.download = `funuonuo-meme-${Date.now()}.png`;
        a.click();
        showToast("已导出高清弗糯糯表情包 PNG 🎉");
      } catch (err) {
        showToast("导出失败：请通过网址打开本页再导出（直接双击本地 HTML 文件时浏览器会禁止导出）");
      }
    });

    drawMeme();
  }

  function drawMeme() {
    const canvas = $("#memeCanvas");
    const ctx = canvas.getContext("2d");
    const src = $("#memeBgSelect").value;
    const topText = $("#memeTopText").value.trim();
    const bottomText = $("#memeBottomText").value.trim();
    const color = $("#memeColor").value;
    const size = parseInt($("#memeSize").value, 10);

    const renderWithImg = (img) => {
      ctx.clearRect(0, 0, 600, 600);
      // Warm soft backdrop
      const grad = ctx.createLinearGradient(0, 0, 600, 600);
      grad.addColorStop(0, "#fff5f7");
      grad.addColorStop(1, "#fbdce4");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 600, 600);

      // Cover/contain fit cleanly
      const scale = Math.max(600 / img.width, 600 / img.height);
      const isSquare = Math.abs(img.width - img.height) < 40;
      const drawScale = isSquare ? Math.min(540 / img.width, 540 / img.height) : scale;
      const dw = img.width * drawScale;
      const dh = img.height * drawScale;
      ctx.drawImage(img, (600 - dw) / 2, (600 - dh) / 2, dw, dh);

      // Text styling
      ctx.font = `900 ${size}px "Noto Sans SC", "Microsoft YaHei", sans-serif`;
      ctx.textAlign = "center";
      ctx.lineJoin = "round";
      ctx.lineWidth = Math.max(8, size * 0.19);
      ctx.strokeStyle = color === "#ff8ea5" ? "#5e0e22" : "#1c0b11";
      ctx.fillStyle = color;

      if (topText) {
        ctx.textBaseline = "top";
        ctx.strokeText(topText, 300, 26, 560);
        ctx.fillText(topText, 300, 26, 560);
      }
      if (bottomText) {
        ctx.textBaseline = "bottom";
        ctx.strokeText(bottomText, 300, 574, 560);
        ctx.fillText(bottomText, 300, 574, 560);
      }
    };

    if (memeImgCache[src] && memeImgCache[src].complete) {
      renderWithImg(memeImgCache[src]);
    } else {
      const img = new Image();
      img.onload = () => {
        memeImgCache[src] = img;
        renderWithImg(img);
      };
      img.src = src;
    }
  }

  // ---------- Section 5: External Portals ----------
  const PORTAL_CATS = ["全部", "表情包宝库", "同人画廊", "二创同人站", "官方图鉴", "百科考据", "实时追踪"];

  function renderPortalFilters() {
    $("#portalFilters").innerHTML = PORTAL_CATS.map((c) => `
      <button type="button" class="chip ${state.portalCat === c ? "active" : ""}" data-pcat="${c}">${c}</button>
    `).join("");
    $$("#portalFilters .chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.portalCat = btn.getAttribute("data-pcat");
        renderPortalFilters();
        renderPortals();
      });
    });
  }

  function renderPortals() {
    const list = getAllPortals().filter((p) => state.portalCat === "全部" || p.category === state.portalCat);
    $("#portalGrid").innerHTML = list.map((p) => `
      <a class="portal-card" href="${escapeAttr(p.url)}" target="_blank" rel="noopener">
        <div class="portal-top">
          <span class="portal-cat">${escapeHtml(p.category)}</span>
          <span class="portal-badge">${escapeHtml(p.badge || "精选")}</span>
        </div>
        <h3>${escapeHtml(p.name)}</h3>
        <p>${escapeHtml(p.desc)}</p>
        <span class="portal-link-foot">前往站点 ↗</span>
      </a>
    `).join("");
  }

  // ---------- Section 6: Custom Submissions ----------
  function renderCustomList() {
    const wrap = $("#customList");
    if (!state.customItems.length) {
      wrap.innerHTML = `<p style="color:var(--text-faint); font-size:0.86rem;">你还没有手动补充收录哦～在左侧粘贴一个 B站 BV 号、图片直链或二创网站链接试试！</p>`;
      return;
    }
    wrap.innerHTML = state.customItems.map((item) => `
      <div class="custom-item">
        <div style="min-width:0;">
          <div style="font-weight:700; font-size:0.88rem; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(item.title || item.name)}</div>
          <div style="font-size:0.75rem; color:var(--text-faint);">${item.kind === "video" ? "🎬 视频" : item.kind === "art" ? "🎨 画作" : "🧭 站点"} · ${escapeHtml(item.author || item.artist || "手动收录")}</div>
        </div>
        <button class="mini-btn" type="button" data-del-custom="${escapeAttr(item.id)}">删除</button>
      </div>
    `).join("");

    wrap.querySelectorAll("[data-del-custom]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-custom");
        state.customItems = state.customItems.filter((x) => x.id !== id);
        store.set(STORAGE_KEYS.custom, JSON.stringify(state.customItems));
        updateStats();
        renderCustomList();
        renderVideos();
        renderArts();
        renderPortals();
        showToast("已删除该条自定义收录");
      });
    });
  }

  $("#customSubmitForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const kind = $("#subType").value;
    const title = $("#subTitle").value.trim();
    const author = $("#subAuthor").value.trim() || "我的收藏";
    let rawUrl = $("#subUrl").value.trim();
    if (!title || !rawUrl) return;

    const id = "custom-" + Date.now();
    let item;
    if (kind === "video") {
      const bvMatch = rawUrl.match(/BV[0-9A-Za-z]+/i);
      const bvid = bvMatch ? bvMatch[0] : "";
      const url = bvid && !rawUrl.startsWith("http") ? `https://www.bilibili.com/video/${bvid}/` : rawUrl;
      item = {
        id,
        kind: "video",
        bvid,
        platform: bvid ? "bilibili" : "link",
        title,
        author,
        date: new Date().toISOString().slice(0, 10),
        category: "软糯治愈",
        cover: "assets/stickers/official_chibi.webp",
        url,
        desc: "由你手动收录的弗糯糯精选视频！"
      };
    } else if (kind === "art") {
      item = {
        id,
        kind: "art",
        title,
        artist: author,
        category: "画师同人",
        src: rawUrl,
        sourceUrl: rawUrl,
        tags: ["我的收录"]
      };
    } else {
      item = {
        id,
        kind: "portal",
        name: title,
        category: "二创同人站",
        badge: "私人收录",
        desc: `由 ${author} 补充的弗糯糯宝藏站点。`,
        url: rawUrl
      };
    }

    state.customItems.unshift(item);
    store.set(STORAGE_KEYS.custom, JSON.stringify(state.customItems));
    e.target.reset();
    updateStats();
    renderCustomList();
    renderVideos();
    renderArts();
    renderPortals();
    showToast(`已将「${title}」收录进弗糯糯馆 ✨`);
  });

  $("#exportDataBtn").addEventListener("click", () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      ruaCount: state.ruaCount,
      favorites: state.favs,
      customItems: state.customItems
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "funuonuo-my-archive.json";
    a.click();
    URL.revokeObjectURL(url);
    showToast("已导出你的弗糯糯收藏备份 JSON 📦");
  });

  // ---------- Global Modal Dismiss & Keyboard ----------
  $$(".modal").forEach((m) => {
    m.addEventListener("click", (e) => {
      if (e.target === m) {
        if (m.id === "videoModal") closeVideoModal();
        else m.classList.remove("open");
      }
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeVideoModal();
      $("#lightboxModal").classList.remove("open");
      $("#favModal").classList.remove("open");
    } else if ($("#lightboxModal").classList.contains("open")) {
      if (e.key === "ArrowLeft") openLightbox(state.lightboxIndex - 1);
      if (e.key === "ArrowRight") openLightbox(state.lightboxIndex + 1);
    }
  });

  // ---------- Init Render ----------
  renderVideoFilters();
  renderVideos();
  renderArtFilters();
  renderArts();
  renderStickerFilters();
  renderStickers();
  initMemeStudio();
  renderPortalFilters();
  renderPortals();
  renderCustomList();
  updateStats();
})();
