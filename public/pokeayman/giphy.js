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
  // Resolve references as they enter the document. Never persist CDN URLs or responses.
  const pending = new Map();
  async function resolve(value) {
    const id = idFor(value);
    if (!id) return value;
    if (!pending.has(id))
      pending.set(
        id,
        request("gifs/" + id)
          .then(({ data }) => {
            if (!data || data.rating !== "g") throw Error("Unavailable");
            return data.images.fixed_height.url;
          })
          .finally(() => pending.delete(id)),
      );
    return pending.get(id);
  }
  async function hydrate(img) {
    const ref = img.getAttribute("src");
    if (!idFor(ref)) return;
    try {
      const url = await resolve(ref);
      if (img.getAttribute("src") === ref) {
        if (img.dataset.giphyUnavailable) {
          delete img.dataset.giphyUnavailable;
          img.removeAttribute("title");
        }
        img.src = url;
      }
    } catch {
      if (img.getAttribute("src") === ref) {
        img.dataset.giphyUnavailable = "true";
        img.title = local
          ? "GIPHY unavailable. Check Local keys or replace this image."
          : "GIPHY image unavailable.";
      }
    }
  }
  const selector = 'img[src^="' + prefix + '"]';
  // The setup tab may save its key after this editor was opened.
  if (local)
    window.addEventListener("storage", (event) => {
      if (event.key !== keyName(section) || !key(section)) return;
      document.querySelectorAll(selector).forEach(hydrate);
      const status = document.querySelector("#picker .gp:not([hidden]) ~ small");
      if (status?.textContent.includes("Local keys"))
        status.textContent = "Connected. Search GIPHY.";
    });
  new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === "attributes") {
        if (record.target.tagName === "IMG") hydrate(record.target);
        continue;
      }
      for (const node of record.addedNodes) {
        if (node.nodeType !== 1) continue;
        if (node.tagName === "IMG") hydrate(node);
        else node.querySelectorAll(selector).forEach(hydrate);
      }
    }
  }).observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["src"],
  });
  window.PokeGiphy = {
    search,
    resolve,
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
