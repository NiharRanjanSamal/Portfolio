/**
 * Latest Insights ← Medium.
 * Medium's RSS has no CORS headers, so the raw feed is read through public CORS proxies
 * (first one to answer wins), with rss2json as a last resort. rss2json alone caches the
 * feed for hours, so edited titles/images would lag behind.
 * The cached copy renders instantly; a fresh copy is fetched on every visit, when the tab
 * regains focus, and every few minutes while the page is open.
 * The static cards in index.html stay as the fallback when every request fails or JS is off.
 */
(function () {
  const MEDIUM_USER = "nihar08ranjansamal";
  const RSS_URL = `https://medium.com/feed/@${MEDIUM_USER}`;
  const PROXIES = [
    (url) => "https://api.allorigins.win/raw?url=" + encodeURIComponent(url),
    (url) => "https://corsproxy.io/?url=" + encodeURIComponent(url),
    (url) => "https://api.codetabs.com/v1/proxy?quest=" + encodeURIComponent(url),
  ];
  const RSS2JSON = "https://api.rss2json.com/v1/api.json?rss_url=";
  const CACHE_KEY = "medium-feed-v3";
  const MIN_REFRESH_MS = 60 * 1000;
  const POLL_MS = 10 * 60 * 1000;
  const REQUEST_TIMEOUT_MS = 12000;
  const MAX_POSTS = 12;

  const grid = document.querySelector("[data-medium-feed]");
  if (!grid) return;
  const template = grid.querySelector(".insight-card");
  if (!template) return;

  const prevBtn = document.querySelector("[data-insights-prev]");
  const nextBtn = document.querySelector("[data-insights-next]");

  function firstImage(html) {
    const match = /<img[^>]+src="([^"]+)"/i.exec(html || "");
    return match ? match[1] : "";
  }

  // Raw RSS uses RFC 822 dates; rss2json returns UTC as "YYYY-MM-DD HH:mm:ss".
  function parseDate(pubDate) {
    const text = String(pubDate || "");
    let date = new Date(text);
    if (Number.isNaN(date.getTime())) date = new Date(text.replace(" ", "T") + "Z");
    return Number.isNaN(date.getTime()) ? null : date;
  }

  function formatDate(date) {
    return date
      ? date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
      : "";
  }

  function normalize(items) {
    return items
      .filter((item) => item && item.link && item.title)
      .map((item) => {
        const date = parseDate(item.pubDate);
        return {
          title: item.title,
          link: item.link.split("?")[0],
          image: firstImage(item.content || item.description) || item.thumbnail || "",
          time: date ? date.getTime() : 0,
          date: formatDate(date),
          tag: (item.categories && item.categories[0]) || "Medium",
        };
      })
      .sort((a, b) => b.time - a.time) // latest first
      .slice(0, MAX_POSTS);
  }

  function fillCard(card, post) {
    card.hidden = false;

    card.querySelectorAll("a").forEach((a) => {
      a.href = post.link;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    });

    const titleLink = card.querySelector(".insight-card__title a");
    if (titleLink) titleLink.textContent = post.title;

    if (post.image) {
      card.querySelectorAll(".insight-card__thumb img").forEach((img, index) => {
        img.src = post.image;
        img.alt = index === 0 ? post.title : "";
      });
    }
  }

  function render(posts) {
    if (!posts.length) return;

    // One card per post: reuse existing cards, clone the template for extras, drop leftovers.
    let cards = [...grid.querySelectorAll(".insight-card")];
    while (cards.length < posts.length) {
      const clone = template.cloneNode(true);
      clone.removeAttribute("style");
      grid.appendChild(clone);
      cards.push(clone);
    }
    cards.slice(posts.length).forEach((card) => card.remove());
    cards = cards.slice(0, posts.length);

    posts.forEach((post, index) => fillCard(cards[index], post));
    grid.scrollTo({ left: 0 });
    updateNav();
  }

  /* ── Sideways scrolling controls ── */
  function stepSize() {
    const card = grid.querySelector(".insight-card");
    if (!card) return grid.clientWidth;
    const gap = parseFloat(getComputedStyle(grid).columnGap) || 0;
    return card.getBoundingClientRect().width + gap;
  }

  function updateNav() {
    if (!prevBtn || !nextBtn) return;
    const max = grid.scrollWidth - grid.clientWidth - 2;
    prevBtn.disabled = grid.scrollLeft <= 2;
    nextBtn.disabled = grid.scrollLeft >= max;
  }

  prevBtn?.addEventListener("click", () => {
    grid.scrollBy({ left: -stepSize() * 2, behavior: "smooth" });
  });
  nextBtn?.addEventListener("click", () => {
    grid.scrollBy({ left: stepSize() * 2, behavior: "smooth" });
  });
  grid.addEventListener("scroll", updateNav, { passive: true });
  window.addEventListener("resize", updateNav);
  updateNav();

  /* ── Data: cache first, then refresh ── */
  function readCache() {
    try {
      const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
      return cached && Array.isArray(cached.posts) ? cached : null;
    } catch {
      return null;
    }
  }

  function writeCache(posts) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: Date.now(), posts }));
    } catch {
      /* storage full or disabled — live data still renders */
    }
  }

  function fetchText(url) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    return fetch(url, { cache: "no-store", signal: controller.signal })
      .then((response) => (response.ok ? response.text() : Promise.reject(response.status)))
      .finally(() => clearTimeout(timer));
  }

  function parseRss(xmlText) {
    const doc = new DOMParser().parseFromString(xmlText, "text/xml");
    const items = [...doc.getElementsByTagName("item")].map((item) => {
      const text = (tag) => item.getElementsByTagName(tag)[0]?.textContent || "";
      const encoded = item.getElementsByTagNameNS(
        "http://purl.org/rss/1.0/modules/content/",
        "encoded"
      )[0];
      return {
        title: text("title"),
        link: text("link"),
        pubDate: text("pubDate"),
        content: encoded ? encoded.textContent : text("description"),
        categories: [...item.getElementsByTagName("category")].map((c) => c.textContent),
      };
    });
    if (!items.length) throw new Error("empty feed");
    return items;
  }

  function fromProxies() {
    // Cache-buster on the feed URL so proxies cannot hand back an old copy.
    const url = `${RSS_URL}?t=${Date.now()}`;
    return Promise.any(PROXIES.map((proxy) => fetchText(proxy(url)).then(parseRss)));
  }

  function fromRss2Json() {
    return fetchText(RSS2JSON + encodeURIComponent(RSS_URL)).then((text) => {
      const data = JSON.parse(text);
      if (data.status !== "ok" || !Array.isArray(data.items)) throw new Error("rss2json");
      return data.items;
    });
  }

  const signature = (posts) => posts.map((p) => p.link + "|" + p.title + "|" + p.image).join("\n");

  let current = readCache();
  if (current) render(current.posts);

  let lastFetch = 0;
  let inFlight = false;

  function refresh() {
    if (inFlight || Date.now() - lastFetch < MIN_REFRESH_MS) return;
    inFlight = true;
    lastFetch = Date.now();

    fromProxies()
      .catch(fromRss2Json)
      .then((items) => {
        const posts = normalize(items);
        if (!posts.length) return;
        writeCache(posts);
        if (!current || signature(current.posts) !== signature(posts)) render(posts);
        current = { savedAt: Date.now(), posts };
      })
      .catch(() => {
        /* keep whatever is on screen */
      })
      .finally(() => {
        inFlight = false;
      });
  }

  refresh();
  setInterval(() => {
    if (document.visibilityState === "visible") refresh();
  }, POLL_MS);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") refresh();
  });
})();
