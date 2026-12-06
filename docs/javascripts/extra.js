/* ==========================================================================
   AURA — Microinterações para Material for MkDocs
   ========================================================================== */

document.addEventListener("DOMContentLoaded", function () {
  initReadingProgressBar();
  initSearchKeyboardShortcut();
  enhanceHeadingBadges();
  initHeaderScrollElevation();
});

if (typeof document$ !== "undefined") {
  document$.subscribe(function () {
    initReadingProgressBar();
    initSearchKeyboardShortcut();
    enhanceHeadingBadges();
    initHeaderScrollElevation();
  });
}

function initReadingProgressBar() {
  let progressBar = document.querySelector(".reading-progress-bar");
  if (!progressBar) {
    progressBar = document.createElement("div");
    progressBar.className = "reading-progress-bar";
    document.body.prepend(progressBar);
  }

  window.addEventListener(
    "scroll",
    function () {
      const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (totalHeight <= 0) {
        progressBar.style.width = "0%";
        return;
      }
      const progress = (window.scrollY / totalHeight) * 100;
      progressBar.style.width = Math.min(Math.max(progress, 0), 100) + "%";
    },
    { passive: true }
  );
}

function initSearchKeyboardShortcut() {
  const searchInput = document.querySelector(".md-search__input");
  if (!searchInput || searchInput.dataset.hasShortcutBadge) return;

  const isMac = navigator.platform.toUpperCase().indexOf("MAC") >= 0;
  const shortcutKey = isMac ? "Cmd+K" : "Ctrl+K";

  const kbdBadge = document.createElement("kbd");
  kbdBadge.textContent = shortcutKey;
  kbdBadge.style.position = "absolute";
  kbdBadge.style.right = "10px";
  kbdBadge.style.top = "50%";
  kbdBadge.style.transform = "translateY(-50%)";
  kbdBadge.style.fontSize = "0.7rem";
  kbdBadge.style.padding = "2px 6px";
  kbdBadge.style.borderRadius = "4px";
  kbdBadge.style.border = "1px solid var(--aura-border-subtle)";
  kbdBadge.style.backgroundColor = "rgba(101, 85, 217, 0.12)";
  kbdBadge.style.color = "var(--aura-indigo)";
  kbdBadge.style.pointerEvents = "none";
  kbdBadge.style.fontFamily = "var(--md-code-font)";

  const searchForm = document.querySelector(".md-search__form");
  if (searchForm) {
    searchForm.style.position = "relative";
    searchForm.appendChild(kbdBadge);
    searchInput.dataset.hasShortcutBadge = "true";
  }

  window.addEventListener("keydown", function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      searchInput.focus();
    }
  });
}

function enhanceHeadingBadges() {
  const headings = document.querySelectorAll(".md-typeset h3");
  headings.forEach(function (heading) {
    const text = heading.textContent ? heading.textContent.trim() : "";
    const prefixes = [
      { prefix: "RF-", cls: "badge-rf" },
      { prefix: "RNF-", cls: "badge-rnf" },
      { prefix: "RN-", cls: "badge-rn" },
      { prefix: "CT-", cls: "badge-ct" },
    ];

    for (const item of prefixes) {
      if (text.startsWith(item.prefix) && !heading.querySelector("." + item.cls)) {
        const parts = text.split(":");
        const code = parts[0].trim();
        const rest = parts.slice(1).join(":").trim();
        heading.innerHTML = `<span class="badge ${item.cls}">${code}</span> <span style="vertical-align: middle;">${rest}</span>`;
        break;
      }
    }
  });
}

function initHeaderScrollElevation() {
  const header = document.querySelector(".md-header");
  if (!header) return;

  window.addEventListener(
    "scroll",
    function () {
      if (window.scrollY > 15) {
        header.classList.add("header-scrolled");
      } else {
        header.classList.remove("header-scrolled");
      }
    },
    { passive: true }
  );
}
