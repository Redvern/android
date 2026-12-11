// Ported from the Redvern Windows mod's core/mobileMode.ts. It gives the
// desktop Flackle client a phone layout inside the iOS web view.
(function () {
  "use strict";

  const phone = "(pointer: coarse) and (max-width: 779px)";
  const left = ".relative.flex.shrink-0.h-full.bg-ui-rail";
  const rail = left + " > .select-none.flex.flex-col.items-center";
  const right = "div.w-68.shrink-0.h-full";
  const header = ".flex.flex-col.h-full > .relative.z-10.shrink-0.h-13";
  const typing = "input, textarea, select, [contenteditable=''], [contenteditable='true']";
  const settings = '[role="dialog"][aria-label="Settings"]';
  const menuIcon = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M3 6.75A.75.75 0 0 1 3.75 6h16.5a.75.75 0 0 1 0 1.5H3.75A.75.75 0 0 1 3 6.75ZM3 12a.75.75 0 0 1 .75-.75h16.5a.75.75 0 0 1 0 1.5H3.75A.75.75 0 0 1 3 12Zm0 5.25a.75.75 0 0 1 .75-.75h16.5a.75.75 0 0 1 0 1.5H3.75a.75.75 0 0 1-.75-.75Z" clip-rule="evenodd"/></svg>`;
  const backIcon = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M7.72 12.53a.75.75 0 0 1 0-1.06l7.5-7.5a.75.75 0 1 1 1.06 1.06L9.31 12l6.97 6.97a.75.75 0 1 1-1.06 1.06l-7.5-7.5Z" clip-rule="evenodd"/></svg>`;
  const peopleIcon = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4.5 6.375a4.125 4.125 0 1 1 8.25 0 4.125 4.125 0 0 1-8.25 0ZM14.25 8.625a3.375 3.375 0 1 1 6.75 0 3.375 3.375 0 0 1-6.75 0ZM1.5 19.125a7.125 7.125 0 0 1 14.25 0v.003l-.001.119a.75.75 0 0 1-.363.63 13.067 13.067 0 0 1-6.761 1.873c-2.472 0-4.786-.684-6.76-1.873a.75.75 0 0 1-.364-.63l-.001-.122ZM17.25 19.128l-.001.144a2.25 2.25 0 0 1-.233.96 10.088 10.088 0 0 0 5.06-1.01.75.75 0 0 0 .42-.643 4.875 4.875 0 0 0-6.957-4.611 8.586 8.586 0 0 1 1.71 5.157v.003Z"/></svg>`;

  const css = `
[aria-label="Flackle Mobile coming soon"] { display: none !important; }
html.fm-mobile, html.fm-mobile body { overflow: hidden !important; overscroll-behavior: none; }
html.fm-mobile { -webkit-tap-highlight-color: transparent; touch-action: manipulation; }
html.fm-mobile :is(input, textarea, select) { font-size: 16px !important; }
html.fm-mobile body { position: fixed !important; left: 0; right: 0; top: var(--fm-mobile-top, 0px); height: var(--fm-mobile-height, 100dvh); }
html.fm-mobile :is(body > div[data-simplebar].w-full, .relative.flex.h-screen.w-screen) { height: calc(var(--fm-mobile-height, 100dvh) - var(--titlebar-h, 0px)) !important; }
html.fm-mobile ${left} { position: fixed !important; top: var(--titlebar-h, 0px); bottom: 0; left: 0; height: auto !important; z-index: 60; transform: translateX(-100%); will-change: transform; contain: layout paint; }
html.fm-mobile ${left} .w-72 { width: min(288px, calc(100vw - 126px)) !important; }
html.fm-mobile ${right} { position: fixed !important; top: var(--titlebar-h, 0px); bottom: 0; right: 0; height: auto !important; z-index: 60; width: min(320px, calc(100vw - 56px)) !important; transform: translateX(100%); will-change: transform; contain: layout paint; }
html.fm-mobile ${right} > div > .shrink-0.h-13 { display: none !important; }
html.fm-mobile .fm-mobile-scrim { display: block; position: fixed; inset: 0; z-index: 59; background: #000; opacity: 0; pointer-events: none; will-change: opacity; }
html.fm-mobile.fm-mobile-open .fm-mobile-scrim { pointer-events: auto; }
html.fm-mobile ${header} { z-index: 1 !important; margin-right: 0 !important; padding-left: 8px !important; padding-right: 8px !important; gap: 6px !important; }
html.fm-mobile ${header} h1 { font-size: 17px !important; }
html.fm-mobile ${header} :is(:has(> form[role="search"]), form[role="search"], button[aria-label$="member list"], button[aria-label="Bulk delete messages"]) { display: none !important; }
html.fm-mobile ${header}:not(:has(button[aria-label$="member list"])) .fm-mobile-button[aria-label="Open members"] { display: none !important; }
html.fm-mobile #fm-toolbox-button:is([data-placement="fallback"], [data-placement="toolbar"]) { display: none !important; }
html.fm-mobile [role="tooltip"] { display: none !important; }
html.fm-mobile .absolute.top-0.right-0.z-20.h-9.bg-ui-accent { display: none !important; }
html.fm-mobile ${left} [data-self-card-trigger] > .relative.shrink-0.overflow-visible,
html.fm-mobile ${left} [data-self-card-trigger] > .relative.shrink-0.overflow-visible > .absolute.overflow-visible { width: 40px !important; height: 40px !important; }
html.fm-mobile ${left} [data-self-card-trigger] > .relative.shrink-0.overflow-visible > .absolute.overflow-visible { bottom: 0 !important; left: 0 !important; }
html.fm-mobile [data-chat-compose] { padding-bottom: calc(8px + env(safe-area-inset-bottom)) !important; }
html.fm-mobile [data-message-id], html.fm-mobile [data-sidebar-context-owner], html.fm-mobile [data-user-card-trigger] { -webkit-touch-callout: none; -webkit-user-select: none; user-select: none; }
html.fm-mobile [data-chat-compose] .rich-composer-input + div > span > span:first-child { display: none; }
html.fm-mobile .simplebar-content-wrapper { overflow-x: hidden !important; }
html.fm-mobile [data-message-content] :is(img, video, iframe, button, a, div) { max-width: 100%; }
html.fm-mobile [data-message-content] button.block[style*="aspect-ratio"] { height: auto !important; }
html.fm-mobile [data-chat-compose] .absolute.inset-0.flex.items-end.pb-2 { padding-bottom: 3px !important; }
html.fm-mobile [data-chat-compose] .flex.items-center:has(> .flex.items-center.text-sm.font-medium.min-w-0) { flex: 1 1 0; min-width: 0; overflow: hidden; }
html.fm-mobile [data-chat-compose] .flex.items-center.text-sm.font-medium.min-w-0 { max-width: 100%; gap: 4px !important; font-size: 12px !important; line-height: 16px; white-space: nowrap; overflow: hidden; }
html.fm-mobile [data-chat-compose] .flex.items-center.text-sm.font-medium.min-w-0 > :first-child { flex-shrink: 0; transform: scale(.8); }
html.fm-mobile [data-chat-compose] .flex.items-center.text-sm.font-medium.min-w-0 { display: block !important; text-overflow: ellipsis; }
html.fm-mobile [data-chat-compose] .flex.items-center.text-sm.font-medium.min-w-0 > :first-child { display: inline-flex; vertical-align: middle; margin-right: 4px; }
html.fm-mobile [data-chat-compose] .flex.items-center.text-sm.font-medium.min-w-0 :is(> span:not(:has(~ .fm-typing-line)), .fm-typing-line, .fm-typing-line > strong) { display: inline !important; }
html.fm-mobile [data-chat-compose] .flex.items-center.text-sm.font-medium.min-w-0 .fm-typing-line img { display: inline-block !important; width: 14px !important; height: 14px !important; margin: 0 4px 0 0 !important; vertical-align: -2px; }
html.fm-mobile ${settings} { top: var(--titlebar-h, 0px) !important; }
html.fm-mobile ${settings} > .relative { height: 100%; padding: 0 !important; }
html.fm-mobile ${settings} > .relative > .pointer-events-auto { max-width: none !important; height: 100% !important; gap: 0 !important; }
html.fm-mobile ${settings} .pointer-events-auto > .shrink-0.rounded-2xl { padding: 8px 12px 8px 4px !important; border-width: 0 0 1px !important; border-radius: 0 !important; }
html.fm-mobile ${settings} .pointer-events-auto > .shrink-0.rounded-2xl > div { gap: 4px !important; }
html.fm-mobile ${settings} .pointer-events-auto > .flex-1.rounded-t-2xl { padding: 0 !important; gap: 0 !important; border: 0 !important; border-radius: 0 !important; }
html.fm-mobile ${settings} .w-56.shrink-0 { width: 100% !important; padding: 12px; }
html.fm-mobile ${settings} .settings-scroll .p-12 { padding: 16px 16px calc(24px + env(safe-area-inset-bottom)) !important; }
html.fm-mobile ${settings} .absolute.inset-x-4.bottom-0.translate-y-full { display: none !important; }
html.fm-mobile ${settings}[data-fm-view="list"] .settings-scroll, html.fm-mobile ${settings}[data-fm-view="detail"] .w-56.shrink-0 { display: none !important; }
html.fm-mobile ${settings}[data-fm-view="list"] .fm-mobile-back { display: none !important; }
html.fm-mobile ${settings}[data-fm-view="list"] .shrink-0.rounded-2xl h2 { font-size: 0 !important; }
html.fm-mobile ${settings}[data-fm-view="list"] .shrink-0.rounded-2xl h2::before { content: "Settings"; font-size: 18px; }
html.fm-mobile ${settings}[data-fm-view="list"] .shrink-0.rounded-2xl h2 ~ *, html.fm-mobile ${settings}[data-fm-view="list"] .shrink-0.rounded-2xl > div > svg { display: none; }
html.fm-mobile ${settings}[data-fm-view="list"] .shrink-0.rounded-2xl > div { padding-left: 12px; }
.fm-mobile-button, .fm-mobile-scrim { display: none; }
html.fm-mobile .fm-mobile-button { display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 10px; background: none; color: rgb(255 255 255 / .6); cursor: pointer; }
html.fm-mobile .fm-mobile-button:active { background: rgb(255 255 255 / .08); }
html.fm-mobile .fm-mobile-button svg { width: 24px; height: 24px; }
`;

  const style = document.createElement("style");
  style.id = "fm-mobile-style";
  style.textContent = css;
  (document.head || document.documentElement).appendChild(style);

  const media = matchMedia(phone);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const root = document.documentElement;
  const width = { left: 0, right: 0 };
  let rest = 0;
  let routedAt = -Infinity;
  let touchedComposer = -Infinity;
  let fromList = false;

  const isApp = () => {
    if (location.hostname !== "flackle.com") return false;
    const path = location.pathname;
    if (path === "/login" || path.startsWith("/login/") || path.startsWith("/oauth") || path.startsWith("/invite")) return false;
    return path === "/app" || path.startsWith("/app/") || path.startsWith("/channels/") || Boolean(document.querySelector(left));
  };

  const rubberBand = (pull, dimension, coefficient = 0.55) => {
    if (dimension <= 0 || pull === 0) return 0;
    const offset = (1 - 1 / (coefficient * Math.abs(pull) / dimension + 1)) * dimension;
    return pull < 0 ? -offset : offset;
  };
  const rubberBanded = (value, min, max, dimension) => {
    if (value > max) return max + rubberBand(value - max, dimension);
    if (value < min) return min - rubberBand(min - value, dimension);
    return value;
  };
  const createSpring = (initial, onUpdate) => {
    const stiffness = (2 * Math.PI / 0.35) ** 2;
    const damping = 4 * Math.PI / 0.35;
    let value = initial;
    let velocity = 0;
    let target = initial;
    let frame = 0;
    let last = 0;
    const step = (now) => {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      for (let i = 0; i < 4; i++) {
        velocity += (-stiffness * (value - target) - damping * velocity) * (dt / 4);
        value += velocity * (dt / 4);
      }
      if (Math.abs(velocity) < 1 && Math.abs(value - target) < 0.1) {
        value = target;
        velocity = 0;
        frame = 0;
        onUpdate(value);
        return;
      }
      onUpdate(value);
      frame = requestAnimationFrame(step);
    };
    return {
      get value() {
        return value;
      },
      to(next, releaseVelocity) {
        target = next;
        if (releaseVelocity !== undefined) velocity = releaseVelocity;
        if (!frame) {
          last = performance.now();
          frame = requestAnimationFrame(step);
        }
      },
      set(next) {
        cancelAnimationFrame(frame);
        frame = 0;
        value = target = next;
        velocity = 0;
        onUpdate(value);
      },
      stop() {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    };
  };
  const settle = (position, velocity, from, min, max) => {
    const projected = position + velocity * 0.2;
    const stops = from === 0 ? [min, 0, max] : [from, 0];
    return stops.reduce((best, stop) => Math.abs(stop - projected) < Math.abs(best - projected) ? stop : best);
  };

  const scrim = document.createElement("div");
  scrim.className = "fm-mobile-scrim";

  const measure = () => {
    width.left = document.querySelector(left)?.offsetWidth ?? 0;
    width.right = document.querySelector(right)?.offsetWidth ?? 0;
  };
  const paint = (x) => {
    const drawerLeft = document.querySelector(left);
    const drawerRight = document.querySelector(right);
    if (drawerLeft) drawerLeft.style.transform = x > 0 ? `translate3d(${x - width.left}px, 0, 0)` : "";
    if (drawerRight) drawerRight.style.transform = x < 0 ? `translate3d(${width.right + x}px, 0, 0)` : "";
    scrim.style.opacity = String(Math.min(Math.abs(x) / Math.max(x > 0 ? width.left : width.right, 1), 1) * 0.5);
  };
  const spring = createSpring(0, paint);
  const go = (stop, velocity) => {
    rest = stop;
    root.classList.toggle("fm-mobile-open", stop !== 0);
    if (reduce.matches) spring.set(stop);
    else spring.to(stop, velocity);
  };
  const open = (side) => {
    measure();
    go(side === "left" ? width.left : -width.right);
  };
  const close = () => go(0);

  const viewport = window.visualViewport;
  const setVar = (name, value) => {
    if (root.style.getPropertyValue(name) !== value) root.style.setProperty(name, value);
  };
  const fit = () => {
    if (!viewport || !media.matches || !root.classList.contains("fm-mobile")) {
      root.style.removeProperty("--fm-mobile-height");
      root.style.removeProperty("--fm-mobile-top");
      return;
    }
    setVar("--fm-mobile-height", `${Math.round(viewport.height)}px`);
    setVar("--fm-mobile-top", `${Math.round(viewport.offsetTop)}px`);
  };
  const sync = () => {
    const active = media.matches && isApp();
    root.classList.toggle("fm-mobile", active);
    if (!active) {
      rest = 0;
      root.classList.remove("fm-mobile-open");
      spring.set(0);
    }
    fit();
  };

  const button = (label, icon, run) => {
    const element = document.createElement("button");
    element.type = "button";
    element.className = "fm-mobile-button";
    element.title = label;
    element.innerHTML = icon;
    element.setAttribute("aria-label", label);
    element.addEventListener("click", run);
    return element;
  };
  const menuButton = button("Open channels", menuIcon, () => open("left"));
  const peopleButton = button("Open members", peopleIcon, () => {
    if (!document.querySelector(right)) {
      document.querySelector(`${header} button[aria-label$="member list"]`)?.click();
    }
    requestAnimationFrame(() => requestAnimationFrame(() => open("right")));
  });
  const backButton = button("Back to settings", backIcon, () => {
    const dialog = document.querySelector(settings);
    if (dialog) dialog.dataset.fmView = "list";
  });
  backButton.classList.add("fm-mobile-back");

  const mountScrim = () => {
    const drawer = document.querySelector(left);
    if (drawer && !scrim.isConnected) drawer.after(scrim);
    paint(spring.value);
  };
  const seenSettings = new WeakSet();
  const ensure = () => {
    if (!media.matches || !isApp()) return;
    const headerElement = document.querySelector(header);
    if (headerElement) {
      if (!menuButton.isConnected) headerElement.firstElementChild?.prepend(menuButton);
      if (!peopleButton.isConnected) headerElement.lastElementChild?.prepend(peopleButton);
    }
    const dialog = document.querySelector(settings);
    if (dialog) {
      if (!dialog.dataset.fmView) dialog.dataset.fmView = "list";
      if (!backButton.isConnected) dialog.querySelector(".pointer-events-auto > .shrink-0 > div")?.prepend(backButton);
      if (!seenSettings.has(dialog)) {
        seenSettings.add(dialog);
        dialog.addEventListener("click", (event) => {
          const target = event.target instanceof Element ? event.target : null;
          if (target?.closest('.settings-sidebar-nav button[role="tab"], .w-56 > button')) dialog.dataset.fmView = "detail";
        });
      }
    }
    mountScrim();
  };

  const observe = (selector, fn) => {
    const seen = new WeakSet();
    const visit = (element) => {
      if (seen.has(element)) return;
      seen.add(element);
      fn(element);
    };
    const scan = (node) => {
      if (!(node instanceof Element)) return;
      if (node.matches(selector)) visit(node);
      node.querySelectorAll(selector).forEach(visit);
    };
    document.querySelectorAll(selector).forEach(visit);
    new MutationObserver((records) => {
      for (const record of records) for (const node of record.addedNodes) scan(node);
    }).observe(document.documentElement, { childList: true, subtree: true });
  };
  observe(".fixed", (popup) => {
    if (!media.matches || !isApp()) return;
    requestAnimationFrame(() => {
      if (!popup.isConnected || popup.getBoundingClientRect().width >= innerWidth) return;
      if (popup.getBoundingClientRect().width > innerWidth - 16) popup.style.maxWidth = `${innerWidth - 16}px`;
      const box = popup.getBoundingClientRect();
      const shift = box.right > innerWidth - 8 ? innerWidth - 8 - box.right : box.left < 8 ? 8 - box.left : 0;
      if (shift) popup.style.marginLeft = `${shift}px`;
    });
  });
  observe('[data-message-content] button.block[style*="width"]', (image) => {
    const w = parseFloat(image.style.width);
    const h = parseFloat(image.style.height);
    if (w > 0 && h > 0) image.style.aspectRatio = `${w} / ${h}`;
  });

  const sidewaysScroller = (target) => {
    for (let element = target; element && element !== document.body; element = element.parentElement) {
      if (element.scrollWidth > element.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(element).overflowX)) return element;
    }
    return undefined;
  };
  const canScroll = (element, dx) => dx > 0 ? element.scrollLeft > 0 : element.scrollLeft + element.clientWidth < element.scrollWidth - 1;

  let lastHref = location.href;
  setInterval(() => {
    if (location.href === lastHref) return;
    lastHref = location.href;
    routedAt = performance.now();
    if (media.matches && isApp() && document.activeElement instanceof HTMLElement && document.activeElement.matches(".rich-composer-input")) {
      document.activeElement.blur();
    }
    if (fromList) close();
    fromList = false;
    sync();
  }, 300);

  const onMedia = () => {
    sync();
    fit();
  };
  media.addEventListener("change", onMedia);
  if (viewport) {
    viewport.addEventListener("resize", fit);
    viewport.addEventListener("scroll", fit);
  }

  const tapOutside = (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!media.matches || !isApp() || rest === 0 || !target) return;
    if (target.closest(`${left}, ${right}, [role="dialog"], [role="menu"], .fixed`)) return;
    event.preventDefault();
    event.stopPropagation();
    close();
  };
  document.addEventListener("click", tapOutside, true);

  document.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    fromList = media.matches && isApp() && rest > 0 && Boolean(target?.closest(left)) && !target?.closest(rail) && !target?.closest("[data-self-card-trigger], button[aria-label]");
  });

  document.addEventListener("focusin", (event) => {
    const target = event.target instanceof HTMLElement ? event.target : null;
    if (!media.matches || !isApp() || !target?.matches(".rich-composer-input")) return;
    if (performance.now() - routedAt < 1500 && performance.now() - touchedComposer > 1000) target.blur();
  });

  let drag;
  let press;
  let nativeMenu = false;
  let swallowClick = false;
  let start = { x: 0, y: 0 };
  const cancelPress = () => {
    clearTimeout(press);
    press = undefined;
  };

  document.addEventListener("touchstart", (event) => {
    const touch = event.touches[0];
    const target = event.target instanceof Element ? event.target : null;
    drag = undefined;
    cancelPress();
    swallowClick = false;
    if (target?.closest("[data-chat-compose]")) touchedComposer = performance.now();
    if (!media.matches || !isApp() || !touch || event.touches.length > 1 || target?.closest(typing)) return;
    // The web view uses its left edge for back. Let that gesture through and
    // leave the drawers to the header buttons and body swipes.
    if (rest === 0 && (touch.clientX < 20 || touch.clientX > innerWidth - 20)) return;
    nativeMenu = false;
    start = { x: touch.clientX, y: touch.clientY };
    press = setTimeout(() => {
      press = undefined;
      if (nativeMenu || drag?.active || !target || !target.isConnected) return;
      swallowClick = true;
      target.dispatchEvent(new MouseEvent("contextmenu", {
        bubbles: true,
        cancelable: true,
        clientX: touch.clientX,
        clientY: touch.clientY,
        button: 2
      }));
    }, 500);
    if (target?.closest('[role="dialog"], [role="menu"]')) return;
    measure();
    drag = {
      x: touch.clientX,
      y: touch.clientY,
      from: rest,
      active: false,
      scroller: sidewaysScroller(target),
      samples: [{ x: touch.clientX, t: event.timeStamp }]
    };
  });

  const move = (event) => {
    const touch = event.touches[0];
    if (!touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (press && Math.hypot(dx, dy) > 10) cancelPress();
    if (!drag) return;
    if (!drag.active) {
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.3) {
        if (drag.scroller && canScroll(drag.scroller, dx)) {
          drag = undefined;
          return;
        }
        drag.active = true;
        cancelPress();
      } else if (Math.abs(dy) > 10) {
        drag = undefined;
        return;
      } else return;
    }
    event.preventDefault();
    const min = drag.from > 0 ? 0 : -width.right;
    const max = drag.from < 0 ? 0 : width.left;
    const raw = drag.from + dx;
    spring.set(rubberBanded(raw, min, max, raw > 0 ? width.left || width.right : width.right || width.left));
    drag.samples = [...drag.samples, { x: touch.clientX, t: event.timeStamp }].filter((sample) => event.timeStamp - sample.t <= 100);
  };
  document.addEventListener("touchmove", move, { passive: false });

  const release = () => {
    cancelPress();
    const ended = drag;
    drag = undefined;
    if (!ended?.active) return;
    const first = ended.samples[0];
    const last = ended.samples.at(-1);
    const velocity = last.t > first.t ? (last.x - first.x) / ((last.t - first.t) / 1000) : 0;
    const min = ended.from > 0 ? 0 : -width.right;
    const max = ended.from < 0 ? 0 : width.left;
    go(settle(spring.value, velocity, ended.from, min, max), velocity);
  };
  document.addEventListener("touchend", release);
  document.addEventListener("touchcancel", release);

  document.addEventListener("contextmenu", (event) => {
    if (!isApp()) return;
    if (event.isTrusted) {
      nativeMenu = true;
      cancelPress();
    }
  });
  document.addEventListener("click", (event) => {
    if (!swallowClick) return;
    swallowClick = false;
    event.preventDefault();
    event.stopPropagation();
  }, true);

  // Let the Android shell close the drawer or leave a settings detail page
  // before it moves through web history.
  window.__redvernBack = () => {
    if (!media.matches || !isApp()) return false;
    if (rest !== 0) {
      close();
      return true;
    }
    const dialog = document.querySelector(settings);
    if (dialog && dialog.dataset.fmView === "detail") {
      dialog.dataset.fmView = "list";
      return true;
    }
    return false;
  };

  sync();
  fit();
  ensure();
  setInterval(() => {
    sync();
    ensure();
  }, 600);
})();
