(() => {
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  const prefix = "/pokeayman/giphy.svg#";
  const section = document.currentScript?.dataset.section || "vocabulary";
  const keyName = (s) => "pokeayman.local.giphy." + s;
  const key = (s) => (local ? localStorage.getItem(keyName(s)) : "");
  const idFor = (value) =>
    typeof value === "string" &&
    value.startsWith(prefix) &&
    /^[a-zA-Z0-9_-]+$/.test(value.slice(prefix.length))
      ? value.slice(prefix.length)
      : "";
  const mark =
    '<img style="display:inline-block;vertical-align:middle;width:135px;height:auto;background:black;border-radius:4px;padding:4px" src="/pokeayman/giphy-mark.png" alt="Powered By GIPHY">';
  const setup = !local
    ? ""
    : '<a href="/pokeayman/giphy-local.html" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline">Local keys</a>';
  let config;
  async function browserKey() {
    if (local) return key(section);
    if (!config) {
      config = fetch("/api/public/giphy-config?section=" + section, {
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      })
        .then(async (response) => {
          if (!response.ok) throw Error();
          const data = await response.json();
          if (!data.key) throw Error();
          return data.key;
        })
        .catch(() => {
          config = undefined;
          throw Error("GIPHY is unavailable. Please try again later.");
        });
    }
    return config;
  }
  async function request(path, params = {}, signal, apiKey) {
    apiKey ??= await browserKey();
    if (!apiKey) throw Error("Set your " + section + " key in Local keys.");
    const query = new URLSearchParams({ ...params, api_key: apiKey });
    let result;
    try {
      const response = await fetch("https://api.giphy.com/v1/" + path + "?" + query, {
        cache: "no-store",
        referrerPolicy: "no-referrer",
        signal: signal || AbortSignal.timeout(12000),
      });
      if (response.status === 429) throw Error("limit");
      if ([401, 403].includes(response.status)) throw Error("key");
      if (!response.ok) throw Error();
      result = await response.json();
    } catch (e) {
      if (e.name === "AbortError") throw e;
      throw Error(
        e.message === "limit"
          ? "GIPHY search limit reached. Try again later."
          : e.message === "key"
            ? local
              ? "GIPHY rejected this key. Check Local keys."
              : "GIPHY is unavailable. Contact the administrator."
            : "GIPHY unavailable. Please retry.",
      );
    }
    return result;
  }
  async function search(q, type, page = 1, limit = 8, signal) {
    const endpoint = type === "sticker" ? "stickers" : "gifs";
    const { data, pagination } = await request(
      endpoint + "/search",
      { q, rating: "g", lang: "en", limit, offset: (page - 1) * limit },
      signal,
    );
    return {
      photos: data.map((item) => ({
        id: item.id,
        ref: prefix + item.id,
        alt: item.title,
        photographer: item.username ? "@" + item.username + " · GIPHY" : "GIPHY",
        url: item.url,
        src: {
          medium: item.images.fixed_height.url,
          tiny: item.images.fixed_height_small?.url || item.images.fixed_height.url,
        },
      })),
      more: pagination.offset + pagination.count < pagination.total_count,
    };
  }
  // Cache pending work by ID and combine references from a single render.
  // No provider payloads or CDN links survive in the request map.
  const pending = new Map();
  const queue = new Map();
  let scheduled = false;
  async function loadGroup(group) {
    const ids = group.map(([id]) => id);
    try {
      const { data } =
        ids.length === 1
          ? await request("gifs/" + ids[0])
          : await request("gifs", { ids: ids.join(",") });
      const items = new Map((Array.isArray(data) ? data : [data]).map((item) => [item?.id, item]));
      for (const [id, task] of group) {
        const item = items.get(id);
        const url = item?.images?.fixed_height?.url;
        if (item?.rating === "g" && url) task.resolve(url);
        else task.reject(Error("Unavailable"));
      }
    } catch (error) {
      for (const [, task] of group) task.reject(error);
    } finally {
      for (const id of ids) pending.delete(id);
    }
  }
  function flush() {
    scheduled = false;
    const jobs = Array.from(queue);
    queue.clear();
    for (let start = 0; start < jobs.length; start += 100)
      void loadGroup(jobs.slice(start, start + 100));
  }
  async function resolve(value) {
    const id = idFor(value);
    if (!id) return value;
    if (!pending.has(id)) {
      pending.set(id, new Promise((resolve, reject) => queue.set(id, { resolve, reject })));
      if (!scheduled) {
        scheduled = true;
        queueMicrotask(flush);
      }
    }
    return pending.get(id);
  }
  // Index only images on the current screen. A re-render can reuse a live
  // source in the same mutation batch without issuing another API request.
  const lessonPrefix = "/pokeayman/lesson-media.svg#";
  const imageCache = window.pokeaymanImageCache;
  function mediaId(value) {
    const name = imageCache?.filename(value);
    if (name && value.startsWith(lessonPrefix)) return "lesson:" + name;
    return idFor(value);
  }
  const active = new Map();
  const objectUrls = new Map();
  const owners = new WeakMap();
  function release(img) {
    const id = owners.get(img);
    if (!id) return;
    owners.delete(img);
    const set = active.get(id);
    set.delete(img);
    if (!set.size) {
      active.delete(id);
      if (objectUrls.has(id)) {
        URL.revokeObjectURL(objectUrls.get(id));
        objectUrls.delete(id);
      }
    }
  }
  function display(img, id, url) {
    release(img);
    owners.set(img, id);
    if (!active.has(id)) active.set(id, new Set());
    active.get(id).add(img);
    if (img.dataset.giphyUnavailable) {
      delete img.dataset.giphyUnavailable;
      img.removeAttribute("title");
    }
    if (url instanceof Blob) {
      if (!objectUrls.has(id)) objectUrls.set(id, URL.createObjectURL(url));
      url = objectUrls.get(id);
    }
    img.src = url;
  }
  async function resolveForDisplay(ref) {
    const id = mediaId(ref);
    if (!id) return ref;
    const lessonAsset = id.startsWith("lesson:");
    const name = lessonAsset ? id.slice(7) : id;
    const source = () => (lessonAsset ? "/pokeayman/lesson-media/" + name : resolve(ref));
    return imageCache ? imageCache.load(lessonAsset ? "lesson" : "giphy", name, source) : source();
  }
  async function hydrate(img) {
    if (!img.isConnected) return;
    const ref = img.getAttribute("src");
    const id = mediaId(ref);
    if (!id) return;
    for (const peer of active.get(id) || []) {
      if (
        peer !== img &&
        !mediaId(peer.getAttribute("src")) &&
        (!peer.complete || peer.naturalWidth)
      ) {
        display(img, id, peer.src);
        return;
      }
    }
    try {
      const url = await resolveForDisplay(ref);
      if (img.isConnected && img.getAttribute("src") === ref) display(img, id, url);
    } catch {
      if (img.isConnected && img.getAttribute("src") === ref) {
        img.dataset.giphyUnavailable = "true";
        img.title = local
          ? "GIPHY unavailable. Check Local keys or replace this image."
          : "GIPHY image unavailable.";
      }
    }
  }
  const selector = [prefix, lessonPrefix].map((p) => 'img[src^="' + p + '"]').join(",");
  // The setup tab may save its key after this editor was opened.
  if (local)
    window.addEventListener("storage", (event) => {
      if (event.key !== keyName(section) || !key(section)) return;
      document.querySelectorAll(selector).forEach(hydrate);
      const status = document.querySelector("#picker .gp:not([hidden]) ~ small");
      if (status?.textContent.includes("Local keys"))
        status.textContent = "Connected. Search GIPHY.";
    });
  const lazy =
    typeof IntersectionObserver === "function"
      ? new IntersectionObserver(
          (entries) => {
            for (const entry of entries)
              if (entry.isIntersecting) {
                lazy.unobserve(entry.target);
                hydrate(entry.target);
              }
          },
          { rootMargin: "300px" },
        )
      : null;
  new MutationObserver((records) => {
    const updates = new Set();
    const removed = new Set();
    for (const record of records) {
      if (record.type === "attributes") {
        const img = record.target;
        if (img.tagName !== "IMG") continue;
        if (owners.has(img) && (!mediaId(record.oldValue) || mediaId(img.getAttribute("src"))))
          release(img);
        if (img.matches(selector)) updates.add(img);
        else lazy?.unobserve(img);
        continue;
      }
      for (const node of record.removedNodes) {
        if (node.nodeType !== 1 || node.isConnected) continue;
        if (node.tagName === "IMG") removed.add(node);
        else node.querySelectorAll("img").forEach((img) => removed.add(img));
      }
      for (const node of record.addedNodes) {
        if (node.nodeType !== 1 || !node.isConnected) continue;
        if (node.matches(selector)) updates.add(node);
        else node.querySelectorAll(selector).forEach((img) => updates.add(img));
      }
    }
    for (const img of updates) {
      if (!img.isConnected) continue;
      if (lazy && img.loading === "lazy") lazy.observe(img);
      else hydrate(img);
    }
    for (const img of removed) {
      lazy?.unobserve(img);
      release(img);
    }
  }).observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeOldValue: true,
    attributeFilter: ["src"],
  });
  window.PokeGiphy = {
    search,
    resolve,
    resolveForDisplay,
    idFor,
    mark,
    setup,
    local,
    configured: (s) => !!key(s),
    async configure(s, value) {
      if (!local || !["grammar", "vocabulary"].includes(s)) throw Error("Local preview only");
      if (value) {
        const result = await request(
          "gifs/search",
          { q: "running", rating: "g", limit: 1 },
          null,
          value,
        );
        if (!Array.isArray(result.data)) throw Error("Unable to verify this key.");
        localStorage.setItem(keyName(s), value);
      } else localStorage.removeItem(keyName(s));
    },
  };
})();
