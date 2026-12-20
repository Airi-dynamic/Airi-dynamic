// This deferred script is shared by the reader and the permanent article pages.
(() => {
  const { id, origins, suffix } = document.currentScript.dataset;
  const canonical = document.querySelector('link[rel="canonical"]').href;
  const hosts = origins.split(" ");
  const published = hosts.includes(location.origin);
  const preference = "airi-blog-analytics:" + id;
  const disabled = "ga-disable-" + id;
  const referrer = document.referrer && new URL(document.referrer).origin;
  const setting = document.getElementById("blog-analytics-setting");
  const toggle = document.getElementById("btn-blog-analytics") || document.createElement("button");
  let enabled = false;
  let loaded = false;
  let current = null;

  function gtag() {
    window.dataLayer.push(arguments);
  }

  function view() {
    if (!published || !enabled) return;
    const title = current?.querySelector(".docs-blog-post-title");
    const page = {
      page_title: title?.textContent.trim() || document.querySelector('meta[property="og:title"]').content,
      page_location: title ? new URL("read/" + title.id + suffix, canonical).href : canonical,
      page_referrer: hosts.includes(referrer) ? "" : referrer,
    };
    if (!loaded) {
      loaded = true;
      window.dataLayer ??= [];
      gtag("consent", "default", {
        analytics_storage: "granted",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
      });
      // Some Google tags initialize the destination on the "js" command
      // and ignore a second config. Set the defaults before either can run.
      gtag("set", {
        ...page,
        cookie_domain: "none",
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
        send_page_view: false,
      });
      gtag("js", new Date());
      gtag("config", id);
      const tag = document.createElement("script");
      tag.async = true;
      tag.referrerPolicy = "origin";
      tag.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(id);
      document.head.append(tag);
    }
    gtag("event", "page_view", page);
  }

  const notice = document.createElement("aside");
  notice.id = "blog-analytics";
  notice.setAttribute("aria-label", "访问统计");
  notice.setAttribute("data-nosnippet", "");
  notice.innerHTML = `
    <style>
      #blog-analytics {
        position: fixed; z-index: calc(var(--layer-inspection, 1000) + 1); bottom: max(14px, env(safe-area-inset-bottom));
        left: 50%; transform: translateX(-50%); box-sizing: border-box; width: max-content;
        max-width: calc(100% - 28px); padding: 10px 14px; border: 1px solid #815d73;
        border-radius: 10px; box-shadow: 0 4px 24px #100b1729;
        background: #292531; color: #f7edf2; font: 14px/1.55 system-ui, sans-serif;
      }
      #blog-analytics:not([hidden]) { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
      #blog-analytics span { text-wrap: balance; }
      #blog-analytics a { color: #ffb1cd; text-underline-offset: .2em; white-space: nowrap; }
      #blog-analytics button {
        font: inherit; color: inherit; padding: 8px 17px; background: #483847;
        border-radius: 6px; border: 0; cursor: pointer;
      }
      #blog-analytics button:first-of-type { margin-left: auto; }
      #blog-analytics button:is(:hover,:focus-visible) { background: #774760; }
      footer #btn-blog-analytics { cursor: pointer; background: none; border: 0; padding: 0; font: inherit; color: var(--accent); }
    </style>
    <span>允许 Google Analytics 使用 Cookie 统计浏览量和来源吗？</span>
    <a href="https://policies.google.com/technologies/partner-sites?hl=zh-CN" target="_blank" rel="noreferrer">了解详情</a>
    <button type="button" value="0">拒绝</button>
    <button type="button" value="1">允许</button>`;

  function clearCookies() {
    const stream = "_ga_" + id.slice(2);
    // An earlier tag may have used the parent domain. Only clear shared
    // cookies there while a cookie for this particular stream is visible.
    const parts = location.hostname.split(".");
    let scope = "";
    while (document.cookie.split("; ").some((item) => item.startsWith(stream + "="))) {
      for (const key of [stream, "_ga"]) document.cookie = key + "=; Max-Age=0; Path=/" + scope;
      if (parts.length < 2) break;
      scope = "; Domain=" + parts.join(".");
      parts.shift();
    }
  }

  function apply(choice) {
    notice.hidden = choice !== null;
    const allowed = choice === "1";
    toggle.setAttribute("aria-pressed", String(allowed));
    if (!setting) toggle.textContent = allowed ? "关闭访问统计" : "访问统计设置";
    const wasEnabled = enabled;
    enabled = allowed;
    window[disabled] = !enabled;
    if (enabled && !wasEnabled) view();
    if (!enabled && published && (wasEnabled || choice === "0")) {
      try {
        clearCookies();
      } catch {}
    }
  }

  function choose(choice) {
    try {
      localStorage.setItem(preference, choice);
    } catch {}
    apply(choice);
  }

  function start() {
    if (setting) {
      setting.hidden = false;
      // Only count opening an article. Scrolling, outline jumps and changes to
      // the reader's URL fragment do not constitute additional page views.
      current = document.querySelector(".docs-blog-post[open]");
      document.addEventListener(
        "toggle",
        ({ target }) => {
          if (!target.matches(".docs-blog-post")) return;
          if (target.open && current !== target) {
            current = target;
            view();
          } else if (!target.open && current === target) current = null;
        },
        true,
      );
    } else {
      toggle.id = "btn-blog-analytics";
      document.querySelector("footer").append(toggle);
    }
    let choice = null;
    try {
      choice = localStorage.getItem(preference);
    } catch {}
    apply(choice ?? (navigator.globalPrivacyControl ? "0" : null));
    document.body.append(notice);
    notice.addEventListener("click", ({ target }) => {
      if (target.matches("button")) choose(target.value);
    });
    toggle.addEventListener("click", () => {
      if (enabled || setting) choose(enabled ? "0" : "1");
      else {
        notice.hidden = false;
        notice.querySelector("button").focus();
      }
    });
    addEventListener("storage", (event) => {
      if (event.key === preference || event.key === null) apply(event.newValue);
    });
  }

  if (document.documentElement.classList.contains("is-booting"))
    addEventListener("airi:reader-ready", start, { once: true });
  else start();
})();
