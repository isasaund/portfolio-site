const sidebar = document.getElementById("sidebar");
const sidebarOverlay = document.getElementById("sidebar-overlay");
const sidebarToggle = document.querySelector(".sidebar-toggle");
const sidebarClose = document.querySelector(".sidebar-close");

function setSidebar(open) {
  if (!sidebar || !sidebarOverlay) return;
  sidebar.classList.toggle("open", open);
  sidebarOverlay.classList.toggle("open", open);
  sidebar.setAttribute("aria-hidden", open ? "false" : "true");
}

if (sidebarToggle) {
  sidebarToggle.addEventListener("click", () => setSidebar(!sidebar.classList.contains("open")));
}
if (sidebarClose) {
  sidebarClose.addEventListener("click", () => setSidebar(false));
}
if (sidebarOverlay) {
  sidebarOverlay.addEventListener("click", () => setSidebar(false));
}
if (sidebar) {
  sidebar.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setSidebar(false));
  });
}

function fitTitle() {
  const title = document.querySelector(".panel h1");
  if (!title) return;
  const parent = title.parentElement;
  const styles = getComputedStyle(parent);
  const width = parent.clientWidth - parseFloat(styles.paddingLeft) - parseFloat(styles.paddingRight);
  title.style.display = "inline-block";
  title.style.fontSize = "100px";
  const measured = title.getBoundingClientRect().width || 1;
  title.style.fontSize = `${(100 * width) / measured}px`;
}

fitTitle();
window.addEventListener("resize", fitTitle);
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(fitTitle);
}

function paintFilmGrain(canvas) {
  const width = Math.max(1, window.innerWidth);
  const height = Math.max(1, window.innerHeight);
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  const image = ctx.createImageData(width, height);
  const data = image.data;
  for (let i = 0; i < data.length; i += 4) {
    const value = Math.max(0, Math.min(255, 128 + (Math.random() - 0.5) * 96));
    data[i] = value;
    data[i + 1] = value;
    data[i + 2] = value;
    data[i + 3] = 120;
  }
  ctx.putImageData(image, 0, 0);
}

function ensureFilmGrain() {
  let canvas = document.querySelector(".film-grain");
  if (!canvas) {
    canvas = document.createElement("canvas");
    canvas.className = "film-grain";
    canvas.setAttribute("aria-hidden", "true");
    const host = document.body.classList.contains("work")
      ? document.body
      : document.querySelector(".shop-panel");
    if (!host) return null;
    host.appendChild(canvas);
  }
  return canvas;
}

function applyFilmGrain() {
  const canvas = ensureFilmGrain();
  if (!canvas) return;
  paintFilmGrain(canvas);
}

applyFilmGrain();
window.addEventListener("resize", applyFilmGrain);

const shop = document.getElementById("shop");
const panel = document.querySelector(".panel");

function archiveIsOpen() {
  return Boolean(shop && shop.classList.contains("is-open"));
}

let shopScrollLock = false;
let shopScrollLockTimer = 0;

function shopPanel() {
  return shop ? shop.querySelector(".shop-panel") : null;
}

function lockShopScroll() {
  shopScrollLock = true;
  window.clearTimeout(shopScrollLockTimer);
  shopScrollLockTimer = window.setTimeout(() => {
    shopScrollLock = false;
  }, 220);
}

function workBackgroundVideos() {
  return document.querySelectorAll(".work-bg");
}

function workBackgroundShouldPlay() {
  return document.body.classList.contains("work") || shopIsExpanded();
}

function drawWorkBackgroundCanvas(video) {
  const wrap = video.closest(".work-bg-wrap");
  const canvas = wrap && wrap.querySelector(".work-bg-canvas");
  if (!canvas || video.readyState < 2 || !video.videoWidth) return;
  const width = Math.max(1, wrap.clientWidth || window.innerWidth);
  const height = Math.max(1, wrap.clientHeight || window.innerHeight);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const pixelWidth = Math.round(width * dpr);
  const pixelHeight = Math.round(height * dpr);
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  const ctx = canvas.getContext("2d");
  const displayWidth = Math.max(width * (256 / 81), height * (16 / 9));
  const displayHeight = Math.max(width * (16 / 9), height);
  const scaleX = video.videoWidth / displayWidth;
  const scaleY = video.videoHeight / displayHeight;
  const sx = ((displayWidth - width) / 2) * scaleX;
  const sy = ((displayHeight - height) / 2) * scaleY;
  const sw = width * scaleX;
  const sh = height * scaleY;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.drawImage(video, sx, sy, sw, sh, 0, 0, width, height);
}

let workBackgroundDrawing = false;

function drawWorkBackgrounds() {
  workBackgroundVideos().forEach(drawWorkBackgroundCanvas);
  if (workBackgroundShouldPlay()) {
    window.requestAnimationFrame(drawWorkBackgrounds);
  } else {
    workBackgroundDrawing = false;
  }
}

function startWorkBackgroundDraw() {
  if (workBackgroundDrawing) return;
  workBackgroundDrawing = true;
  drawWorkBackgrounds();
}

function restartWorkBackground(video) {
  video.loop = true;
  video.currentTime = 0;
  if (workBackgroundShouldPlay()) {
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {});
    }
  }
}

function playWorkBackground() {
  workBackgroundVideos().forEach((video) => {
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.loop = true;
    video.setAttribute("loop", "");
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {
        window.setTimeout(() => {
          video.play().catch(() => {});
        }, 180);
      });
    }
  });
  startWorkBackgroundDraw();
}

function pauseWorkBackground() {
  workBackgroundVideos().forEach((video) => {
    video.pause();
    drawWorkBackgroundCanvas(video);
  });
}

function bindWorkBackground() {
  workBackgroundVideos().forEach((video) => {
    video.loop = true;
    video.setAttribute("loop", "");
    const tryPlay = () => {
      if (workBackgroundShouldPlay()) playWorkBackground();
    };
    video.addEventListener("loadeddata", () => {
      drawWorkBackgroundCanvas(video);
      tryPlay();
    });
    video.addEventListener("canplay", tryPlay);
    video.addEventListener("ended", () => restartWorkBackground(video));
    video.addEventListener("timeupdate", () => {
      if (!video.duration || video.paused || video.seeking) return;
      if (video.currentTime >= video.duration - 0.08) restartWorkBackground(video);
    });
  });
}

bindWorkBackground();
window.addEventListener("resize", () => {
  workBackgroundVideos().forEach(drawWorkBackgroundCanvas);
});
if (workBackgroundShouldPlay()) startWorkBackgroundDraw();

function setShop(open) {
  if (!shop) return;
  shop.classList.toggle("is-open", open);
  shop.classList.toggle("is-expanded", false);
  shop.setAttribute("aria-hidden", open ? "false" : "true");
  document.body.classList.toggle("archive-open", open);
  window.scrollTo(0, 0);
  const panelEl = shopPanel();
  if (panelEl) panelEl.scrollTop = 0;
  if (open) {
    history.replaceState(null, "", "#shop");
    lockShopScroll();
    pauseWorkBackground();
    applyFilmGrain();
  } else {
    pauseWorkBackground();
    if (location.hash === "#shop") {
      history.replaceState(null, "", location.pathname + location.search);
    }
  }
  updateNearWorkItems();
}

function shopIsExpanded() {
  return Boolean(shop && shop.classList.contains("is-expanded"));
}

function revealShopWork() {
  if (!shop) return;
  shop.classList.add("is-expanded");
  applyFilmGrain();
  playWorkBackground();
  const panelEl = shopPanel();
  const pair = shop.querySelector(".shop-pair");
  if (!panelEl || !pair) return;
  window.requestAnimationFrame(() => {
    panelEl.scrollTo({ top: Math.max(0, pair.offsetTop - 12), behavior: "smooth" });
    updateNearWorkItems();
  });
}

function collapseShopWork() {
  if (!shop) return;
  shop.classList.remove("is-expanded");
  pauseWorkBackground();
  applyFilmGrain();
  const panelEl = shopPanel();
  if (panelEl) panelEl.scrollTop = 0;
  updateNearWorkItems();
}

function workItems() {
  return document.querySelectorAll(".shop-pair img, .shop-invite, .shop-embed, .shop-book");
}

function updateNearWorkItems() {
  const items = workItems();
  if (!items.length) return;
  const panelEl = shopPanel();
  const usePanel = Boolean(shop && shop.classList.contains("is-expanded") && panelEl);
  const rootRect = usePanel
    ? panelEl.getBoundingClientRect()
    : { top: 0, bottom: window.innerHeight, height: window.innerHeight };
  const mid = (rootRect.top + rootRect.bottom) / 2;
  items.forEach((item) => {
    if (getComputedStyle(item).display === "none") {
      item.classList.remove("is-near");
      return;
    }
    const rect = item.getBoundingClientRect();
    const itemMid = (rect.top + rect.bottom) / 2;
    const visible = rect.bottom > rootRect.top + 24 && rect.top < rootRect.bottom - 24;
    const near = visible && Math.abs(itemMid - mid) < rootRect.height * 0.42;
    item.classList.toggle("is-near", near);
  });
}

document.querySelectorAll('a[href="#shop"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    setShop(true);
  });
});

document.querySelectorAll("[data-close-shop]").forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    setShop(false);
  });
});

if (location.hash === "#shop") setShop(true);
window.addEventListener("hashchange", () => {
  if (location.hash === "#shop") setShop(true);
});

if (document.body.classList.contains("work")) {
  playWorkBackground();
}

function panelAtBottom() {
  if (!panel) return true;
  return panel.scrollTop + panel.clientHeight >= panel.scrollHeight - 4;
}

function shouldOpenArchive(target, deltaY) {
  if (!document.body.classList.contains("home") || archiveIsOpen() || deltaY <= 0) return false;
  if (sidebar && sidebar.classList.contains("open")) return false;
  const overPanel = panel && panel.contains(target);
  return !overPanel || panelAtBottom();
}

window.addEventListener(
  "scroll",
  () => {
    if (!document.body.classList.contains("home") || archiveIsOpen()) return;
    if (window.scrollY > 12) {
      setShop(true);
      window.scrollTo(0, 0);
    }
  },
  { passive: true }
);

let wheelLock = false;
window.addEventListener(
  "wheel",
  (event) => {
    if (archiveIsOpen()) {
      const panelEl = shopPanel();
      if (shopScrollLock) {
        event.preventDefault();
        if (panelEl) panelEl.scrollTop = 0;
        lockShopScroll();
        return;
      }
      if (panelEl && panelEl.scrollTop <= 0 && event.deltaY < -20) {
        if (shopIsExpanded()) collapseShopWork();
        else setShop(false);
        return;
      }
      if (!shopIsExpanded() && event.deltaY > 20) {
        event.preventDefault();
        revealShopWork();
      }
      return;
    }
    if (!shouldOpenArchive(event.target, event.deltaY) || wheelLock) return;
    event.preventDefault();
    wheelLock = true;
    setShop(true);
    window.setTimeout(() => {
      wheelLock = false;
    }, 600);
  },
  { passive: false }
);

let touchStartY = 0;
window.addEventListener(
  "touchstart",
  (event) => {
    touchStartY = event.touches[0]?.clientY || 0;
  },
  { passive: true }
);
window.addEventListener(
  "touchend",
  (event) => {
    const endY = event.changedTouches[0]?.clientY || 0;
    const deltaY = touchStartY - endY;
    if (archiveIsOpen()) {
      const panelEl = shopPanel();
      if (shopScrollLock) {
        if (panelEl) panelEl.scrollTop = 0;
        lockShopScroll();
        return;
      }
      if (panelEl && panelEl.scrollTop <= 0 && deltaY < -40) {
        if (shopIsExpanded()) collapseShopWork();
        else setShop(false);
      } else if (!shopIsExpanded() && deltaY > 40) revealShopWork();
      return;
    }
    if (shouldOpenArchive(event.target, deltaY) && deltaY > 40) setShop(true);
  },
  { passive: true }
);

window.addEventListener("keydown", (event) => {
  if (!document.body.classList.contains("home")) return;
  if (!["ArrowDown", "PageDown", " "].includes(event.key)) return;
  if (!archiveIsOpen()) {
    if (panelAtBottom()) setShop(true);
    return;
  }
  if (!shopIsExpanded()) {
    event.preventDefault();
    revealShopWork();
  }
});

const audioRoot = document.querySelector("[data-audio]");
if (audioRoot) {
  const audio = audioRoot.querySelector("audio");
  const play = audioRoot.querySelector(".audio-play");
  const progress = audioRoot.querySelector("[data-progress]");
  const track = audioRoot.querySelector(".audio-track");
  const label = audioRoot.querySelector(".audio-label");

  const sync = () => {
    const playing = !audio.paused;
    play.textContent = playing ? "\u275A\u275A" : "\u25B6";
    play.setAttribute("aria-label", playing ? "Pause" : "Play");
    label.textContent = playing ? "Pause" : "Play";
  };

  play.addEventListener("click", () => {
    if (audio.paused) audio.play();
    else audio.pause();
  });

  audio.addEventListener("play", sync);
  audio.addEventListener("pause", sync);
  audio.addEventListener("ended", sync);
  audio.addEventListener("timeupdate", () => {
    const ratio = audio.duration ? audio.currentTime / audio.duration : 0;
    progress.style.width = `${ratio * 100}%`;
  });

  track.addEventListener("click", (event) => {
    if (!audio.duration) return;
    const rect = track.getBoundingClientRect();
    audio.currentTime = ((event.clientX - rect.left) / rect.width) * audio.duration;
  });
}

const shopPanelEl = shopPanel();
if (shopPanelEl) {
  shopPanelEl.addEventListener("scroll", updateNearWorkItems, { passive: true });
}
window.addEventListener("scroll", updateNearWorkItems, { passive: true });
window.addEventListener("resize", updateNearWorkItems);
updateNearWorkItems();

document.querySelectorAll(".shop-invite").forEach((invite) => {
  invite.addEventListener("click", () => {
    if (!window.matchMedia("(hover: none), (pointer: coarse)").matches) return;
    invite.classList.toggle("is-open");
  });
});

function padPage(n) {
  return String(n).padStart(2, "0");
}

function flipbookSrc(bookRoot, page) {
  const dir = bookRoot.dataset.pagesDir || "./assets/work/mood-ring";
  return `${dir}/page-${padPage(page)}.jpg`;
}

function fillHalf(host, src, side) {
  if (!host) return;
  host.replaceChildren();
  const img = document.createElement("img");
  img.src = src;
  img.alt = "";
  img.draggable = false;
  if (side === "right") img.className = "is-right";
  host.appendChild(img);
}

document.querySelectorAll("[data-flipbook]").forEach((bookRoot) => {
  const book = bookRoot.querySelector("[data-book]");
  const cover = bookRoot.querySelector("[data-cover]");
  const left = bookRoot.querySelector("[data-left]");
  const right = bookRoot.querySelector("[data-right]");
  const leaf = bookRoot.querySelector("[data-leaf]");
  const leafFront = bookRoot.querySelector("[data-leaf-front]");
  const leafBack = bookRoot.querySelector("[data-leaf-back]");
  const prevBtn = bookRoot.querySelector(".book-hit-prev");
  const nextBtn = bookRoot.querySelector(".book-hit-next");
  const lastSpread = Number(bookRoot.dataset.lastSpread || 31);
  let open = false;
  let spread = 0;
  let flipping = false;

  function pageSrc(page) {
    return flipbookSrc(bookRoot, page);
  }

  function spreadPage(index) {
    return index + 2;
  }

  function setButtons() {
    if (prevBtn) prevBtn.disabled = !open;
    if (nextBtn) nextBtn.disabled = open && spread >= lastSpread - 1;
  }

  function showSpread(index) {
    const src = pageSrc(spreadPage(index));
    fillHalf(left, src, "left");
    fillHalf(right, src, "right");
  }

  function preloadAround(index) {
    [index - 1, index, index + 1].forEach((i) => {
      if (i < 0 || i >= lastSpread) return;
      const img = new Image();
      img.src = pageSrc(spreadPage(i));
    });
  }

  function openBook() {
    if (open || flipping) return;
    flipping = true;
    showSpread(0);
    bookRoot.classList.add("is-open");
    open = true;
    spread = 0;
    setButtons();
    preloadAround(0);
    window.setTimeout(() => {
      flipping = false;
    }, 720);
  }

  function closeBook() {
    if (!open || flipping) return;
    flipping = true;
    bookRoot.classList.remove("is-open");
    open = false;
    spread = 0;
    setButtons();
    window.setTimeout(() => {
      flipping = false;
    }, 720);
  }

  function flipTo(nextIndex, direction) {
    if (!open || flipping) return;
    if (nextIndex < 0) {
      closeBook();
      return;
    }
    if (nextIndex >= lastSpread) return;
    flipping = true;
    const currentSrc = pageSrc(spreadPage(spread));
    const nextSrc = pageSrc(spreadPage(nextIndex));
    leaf.hidden = false;
    leaf.classList.toggle("is-prev", direction === "prev");
    if (direction === "next") {
      fillHalf(leafFront, currentSrc, "right");
      fillHalf(leafBack, nextSrc, "left");
      fillHalf(right, nextSrc, "right");
    } else {
      fillHalf(leafFront, currentSrc, "left");
      fillHalf(leafBack, nextSrc, "right");
      fillHalf(left, nextSrc, "left");
    }
    leaf.classList.remove("is-flipping");
    void leaf.offsetWidth;
    leaf.classList.add("is-flipping");
    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      leaf.removeEventListener("animationend", done);
      window.clearTimeout(fallback);
      spread = nextIndex;
      showSpread(spread);
      leaf.classList.remove("is-flipping", "is-prev");
      leaf.hidden = true;
      flipping = false;
      setButtons();
      preloadAround(spread);
    };
    leaf.addEventListener("animationend", done);
    const fallback = window.setTimeout(done, 860);
  }

  function goNext() {
    if (!open) {
      openBook();
      return;
    }
    flipTo(spread + 1, "next");
  }

  function goPrev() {
    if (!open) return;
    flipTo(spread - 1, "prev");
  }

  if (cover) cover.addEventListener("click", openBook);
  if (nextBtn) nextBtn.addEventListener("click", goNext);
  if (prevBtn) prevBtn.addEventListener("click", goPrev);
  if (right) {
    right.addEventListener("click", goNext);
  }
  if (left) {
    left.addEventListener("click", goPrev);
  }

  bookRoot.tabIndex = 0;
  bookRoot.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      goNext();
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goPrev();
    }
  });

  showSpread(0);
  setButtons();
  if (book) book.setAttribute("aria-live", "polite");
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    setShop(false);
    setSidebar(false);
  }
});
