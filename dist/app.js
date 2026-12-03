"use strict";

document.documentElement.classList.add("js");
const menuToggle = document.querySelector(".menu-toggle");
const navigation = document.querySelector(".main-nav");

function closeMenu() {
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Abrir menu");
  navigation.classList.remove("is-open");
}

menuToggle.addEventListener("click", () => {
  const isOpen = menuToggle.getAttribute("aria-expanded") !== "true";
  menuToggle.setAttribute("aria-expanded", String(isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "Fechar menu" : "Abrir menu");
  navigation.classList.toggle("is-open", isOpen);
});
navigation
  .querySelectorAll("a")
  .forEach((link) => link.addEventListener("click", closeMenu));
document.addEventListener("click", (event) => {
  if (!event.target.closest(".site-header")) closeMenu();
});
document.addEventListener("keydown", (event) => {
  if (
    event.key === "Escape" &&
    menuToggle.getAttribute("aria-expanded") === "true"
  ) {
    closeMenu();
    menuToggle.focus();
  }
});
window.matchMedia("(min-width: 901px)").addEventListener("change", closeMenu);

const tabs = [...document.querySelectorAll('[role="tab"]')];
function activateTab(tab, focus = false) {
  tabs.forEach((item) => {
    const selected = item === tab;
    item.setAttribute("aria-selected", String(selected));
    item.tabIndex = selected ? 0 : -1;
    document.getElementById(item.getAttribute("aria-controls")).hidden =
      !selected;
  });
  if (focus) tab.focus();
}
tabs.forEach((tab, index) => {
  tab.addEventListener("click", () => activateTab(tab));
  tab.addEventListener("keydown", (event) => {
    let next;
    if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
    if (event.key === "ArrowLeft")
      next = (index - 1 + tabs.length) % tabs.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = tabs.length - 1;
    if (next !== undefined) {
      event.preventDefault();
      activateTab(tabs[next], true);
    }
  });
});

const gallery = document.querySelector(".gallery");
const galleryItems = [...document.querySelectorAll(".gallery-item")];
const filters = [...document.querySelectorAll("[data-filter]")];
const photos = galleryItems.map((item) => ({
  src:
    item.querySelector("img").dataset.full ||
    item.querySelector("img").getAttribute("src"),
  alt: item.querySelector("img").alt,
  caption: [
    item.querySelector("figcaption").firstChild.textContent.trim(),
    item.querySelector(".caption-date")?.textContent.trim(),
  ]
    .filter(Boolean)
    .join(" · "),
  trigger: item.querySelector(".photo-button"),
}));
let visiblePhotos = photos.map((_, index) => index);
filters.forEach((button) =>
  button.addEventListener("click", () => {
    const category = button.dataset.filter;
    filters.forEach((filter) =>
      filter.setAttribute("aria-pressed", String(filter === button)),
    );
    visiblePhotos = [];
    galleryItems.forEach((item, index) => {
      const visible =
        category === "todos" || category === item.dataset.category;
      item.hidden = !visible;
      if (visible) {
        visiblePhotos.push(index);
        item.classList.add("is-visible");
      }
    });
    gallery.classList.toggle("is-filtered", category !== "todos");
    gallery.classList.toggle("only-one", visiblePhotos.length === 1);
    document.querySelector("#gallery-count").textContent =
      `${visiblePhotos.length} ${visiblePhotos.length === 1 ? "memória" : "memórias"}`;
  }),
);

const dialog = document.getElementById("photo-dialog");
const largeImage = dialog.querySelector(".lightbox-image");
let photoPosition = 0;
let lastPhotoTrigger;
function renderPhoto() {
  const photo = photos[visiblePhotos[photoPosition]];
  zoom.reset();
  largeImage.decoding = "async";
  largeImage.src = photo.src;
  largeImage.alt = photo.alt;
  dialog.querySelector(".lightbox-caption").textContent = photo.caption;
  dialog.querySelector(".lightbox-counter").textContent =
    `${String(photoPosition + 1).padStart(2, "0")} / ${String(visiblePhotos.length).padStart(2, "0")}`;
  dialog.querySelectorAll(".lightbox-prev,.lightbox-next").forEach((button) => {
    button.hidden = visiblePhotos.length < 2;
  });
}
function movePhoto(direction) {
  photoPosition =
    (photoPosition + direction + visiblePhotos.length) % visiblePhotos.length;
  renderPhoto();
}
photos.forEach((photo, index) =>
  photo.trigger.addEventListener("click", () => {
    photoPosition = visiblePhotos.indexOf(index);
    if (photoPosition < 0) return;
    lastPhotoTrigger = photo.trigger;
    renderPhoto();
    dialog.showModal();
    document.body.classList.add("dialog-open");
    dialog.querySelector(".lightbox-close").focus();
  }),
);
dialog
  .querySelector(".lightbox-close")
  .addEventListener("click", () => dialog.close());
dialog
  .querySelector(".lightbox-prev")
  .addEventListener("click", () => movePhoto(-1));
dialog
  .querySelector(".lightbox-next")
  .addEventListener("click", () => movePhoto(1));
dialog.addEventListener("close", () => {
  zoom.reset();
  document.body.classList.remove("dialog-open");
  if (lastPhotoTrigger && !lastPhotoTrigger.closest("[hidden]"))
    lastPhotoTrigger.focus({ preventScroll: true });
});
dialog.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    movePhoto(event.key === "ArrowLeft" ? -1 : 1);
  }
});
dialog.addEventListener("click", (event) => {
  if (
    event.target === dialog ||
    event.target.classList.contains("lightbox-stage")
  )
    dialog.close();
});
let touchOrigin;
const stage = dialog.querySelector(".lightbox-stage");
const zoom = photoZoom(stage, largeImage);
stage.addEventListener(
  "touchstart",
  (event) => {
    if (event.touches.length === 1)
      touchOrigin = {
        x: event.touches[0].clientX,
        y: event.touches[0].clientY,
      };
  },
  { passive: true },
);
stage.addEventListener(
  "touchend",
  (event) => {
    if (!touchOrigin || !event.changedTouches.length) return;
    if (zoom.active()) {
      touchOrigin = undefined;
      return;
    }
    const dx = event.changedTouches[0].clientX - touchOrigin.x;
    const dy = event.changedTouches[0].clientY - touchOrigin.y;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4)
      movePhoto(dx < 0 ? 1 : -1);
    touchOrigin = undefined;
  },
  { passive: true },
);
stage.addEventListener(
  "touchcancel",
  () => {
    touchOrigin = undefined;
  },
  { passive: true },
);

if ("IntersectionObserver" in window) {
  const reveals = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          reveals.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.07, rootMargin: "0px 0px -15px 0px" },
  );
  document
    .querySelectorAll(".reveal")
    .forEach((element) => reveals.observe(element));

  const chapters = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navigation.querySelectorAll("a").forEach((link) => {
          const active =
            link.getAttribute("href") === `#${entry.target.id}` &&
            !link.classList.contains("nav-cta");
          link.classList.toggle("active", active);
          if (active) link.setAttribute("aria-current", "location");
          else link.removeAttribute("aria-current");
        });
      });
    },
    { rootMargin: "-15% 0px -50% 0px", threshold: 0 },
  );
  document
    .querySelectorAll("main>section[id]")
    .forEach((section) => chapters.observe(section));
} else {
  document
    .querySelectorAll(".reveal")
    .forEach((element) => element.classList.add("is-visible"));
}
let progressQueued = false;
function updateProgress() {
  const range = document.documentElement.scrollHeight - window.innerHeight;
  document.documentElement.style.setProperty(
    "--progress",
    range > 0 ? Math.min(1, Math.max(0, window.scrollY / range)) : 0,
  );
  progressQueued = false;
}
window.addEventListener(
  "scroll",
  () => {
    if (!progressQueued) {
      progressQueued = true;
      requestAnimationFrame(updateProgress);
    }
  },
  { passive: true },
);
window.addEventListener("resize", updateProgress, { passive: true });
updateProgress();

// Como chegar: abre o vídeo do caminho até o auditório numa janela
const routeDialog = document.querySelector(".route-dialog");
const routeOpen = document.querySelector("[data-route-open]");
if (routeDialog && routeOpen && typeof routeDialog.showModal === "function") {
  const routeVideo = routeDialog.querySelector("video");
  routeOpen.addEventListener("click", (event) => {
    event.preventDefault();
    routeDialog.showModal();
    routeVideo.play().catch(() => {});
  });
  routeDialog
    .querySelector(".route-close")
    .addEventListener("click", () => routeDialog.close());
  routeDialog.addEventListener("click", (event) => {
    if (event.target === routeDialog) routeDialog.close();
  });
  routeDialog.addEventListener("close", () => {
    routeVideo.pause();
    routeOpen.focus();
  });
}

// Zoom nas fotos ampliadas (03/12/2026): roda do mouse ou clique no computador,
// pinça com dois dedos ou toque duplo no celular; com a foto ampliada, arrastar move a foto.
function photoZoom(stage, img) {
  const MAX = 5;
  const pts = new Map();
  let s = 1, x = 0, y = 0;
  let gesture = null;
  let multi = false;
  let dragged = false;
  let downOnImg = false;
  let lastTap = null;
  const apply = (animate) => {
    img.style.transition = animate ? "transform .25s ease" : "none";
    img.style.transform = s > 1 ? `translate(${x}px, ${y}px) scale(${s})` : "";
    stage.classList.toggle("is-zoomed", s > 1);
  };
  const clamp = () => {
    s = Math.min(MAX, Math.max(1, s));
    if (s < 1.02) { s = 1; x = 0; y = 0; return; }
    const mx = (img.offsetWidth * (s - 1)) / 2;
    const my = (img.offsetHeight * (s - 1)) / 2;
    x = Math.min(mx, Math.max(-mx, x));
    y = Math.min(my, Math.max(-my, y));
  };
  // Centro da foto na tela sem o deslocamento do zoom.
  const center = () => {
    const r = img.getBoundingClientRect();
    return { x: r.left + r.width / 2 - x, y: r.top + r.height / 2 - y };
  };
  const zoomAt = (next, px, py, animate) => {
    const c = center();
    const k = Math.min(MAX, Math.max(1, next)) / s;
    x = px - c.x - k * (px - c.x - x);
    y = py - c.y - k * (py - c.y - y);
    s *= k;
    clamp();
    apply(animate);
  };
  const reset = () => { s = 1; x = 0; y = 0; pts.clear(); gesture = null; apply(false); };
  const startGesture = () => {
    const list = [...pts.values()];
    if (list.length >= 2) {
      const [a, b] = list;
      gesture = {
        pinch: true, s0: s, x0: x, y0: y, c: center(),
        d0: Math.hypot(a.x - b.x, a.y - b.y) || 1,
        mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2,
      };
    } else if (list.length === 1) {
      gesture = { pinch: false, x0: x, y0: y, px: list[0].x, py: list[0].y };
    } else gesture = null;
  };

  stage.addEventListener("wheel", (e) => {
    if (e.ctrlKey && !e.deltaY) return;
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 800 : 1;
    zoomAt(s * Math.exp(-e.deltaY * unit * 0.0022), e.clientX, e.clientY, false);
  }, { passive: false });

  stage.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (!pts.size) { multi = false; dragged = false; downOnImg = e.target === img; }
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY, x1: e.clientX, y1: e.clientY, onImg: e.target === img });
    if (pts.size > 1) multi = true;
    if (s > 1 || pts.size > 1) e.preventDefault();
    try { stage.setPointerCapture(e.pointerId); } catch (_) {}
    startGesture();
  });
  stage.addEventListener("pointermove", (e) => {
    const p = pts.get(e.pointerId);
    if (!p || !gesture) return;
    p.x = e.clientX; p.y = e.clientY;
    if (Math.hypot(p.x - p.x1, p.y - p.y1) > 6) dragged = true;
    if (gesture.pinch) {
      const [a, b] = [...pts.values()];
      const k = Math.min(MAX, Math.max(1, gesture.s0 * Math.hypot(a.x - b.x, a.y - b.y) / gesture.d0)) / gesture.s0;
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, c = gesture.c;
      s = gesture.s0 * k;
      x = mx - c.x - k * (gesture.mx - c.x - gesture.x0);
      y = my - c.y - k * (gesture.my - c.y - gesture.y0);
      clamp();
      apply(false);
    } else if (s > 1) {
      x = gesture.x0 + p.x - gesture.px;
      y = gesture.y0 + p.y - gesture.py;
      clamp();
      apply(false);
    }
  });
  const end = (e) => {
    const p = pts.get(e.pointerId);
    if (!p) return;
    pts.delete(e.pointerId);
    startGesture();
    if (e.type !== "pointerup" || multi || dragged || pts.size) return;
    if (!p.onImg) return;
    if (e.pointerType === "mouse") {
      // Clique na foto: aproxima onde clicou; clicando de novo, volta ao tamanho normal.
      if (s > 1) { s = 1; x = 0; y = 0; apply(true); } else zoomAt(2.5, e.clientX, e.clientY, true);
      return;
    }
    // Toque duplo no celular.
    if (lastTap && e.timeStamp - lastTap.t < 450 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 30) {
      lastTap = null;
      if (s > 1) { s = 1; x = 0; y = 0; apply(true); } else zoomAt(2.5, e.clientX, e.clientY, true);
    } else lastTap = { t: e.timeStamp, x: e.clientX, y: e.clientY };
  };
  stage.addEventListener("pointerup", end);
  stage.addEventListener("pointercancel", end);
  // Clicar na foto, arrastar ou usar dois dedos não fecha o visualizador.
  stage.addEventListener("click", (e) => {
    if (e.target.closest("button")) return;
    if (dragged || multi || downOnImg) e.stopPropagation();
    dragged = multi = downOnImg = false;
  }, true);
  img.addEventListener("dragstart", (e) => e.preventDefault());
  addEventListener("resize", () => { if (s > 1) { clamp(); apply(false); } });

  return { reset, active: () => s > 1 || multi };
}
