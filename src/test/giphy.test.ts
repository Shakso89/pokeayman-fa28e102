import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { expect, it, vi } from "vitest";

const source = readFileSync("public/pokeayman/giphy.js", "utf8");

it.each(["grammar", "vocabulary"])(
  "uses the saved %s key for search and saved media",
  async (section) => {
    const dom = new JSDOM("<body></body>", {
      runScripts: "dangerously",
      url: "http://127.0.0.1:5230/pokeayman/index.html",
    });
    const w = dom.window;
    try {
      const item = {
        id: "test123",
        rating: "g",
        images: { fixed_height: { url: "https://media.giphy.com/test.gif" } },
      };
      const fetcher = vi.fn(async (url: string) =>
        Response.json(
          url.includes("/search?")
            ? { data: [item], pagination: { offset: 0, count: 1, total_count: 1 } }
            : { data: item },
        ),
      );
      Object.assign(w, { fetch: fetcher, AbortSignal });
      const script = w.document.createElement("script");
      script.dataset.section = section;
      script.textContent = source;
      w.document.body.append(script);
      const api = w.PokeGiphy;
      const other = section === "grammar" ? "vocabulary" : "grammar";
      w.localStorage.setItem("pokeayman.local.giphy." + other, "other-test");
      expect(await api.search("running", "gif").catch((e: Error) => e.message)).toContain("key");
      expect(fetcher).not.toHaveBeenCalled();
      const key = "pokeayman.local.giphy." + section;
      w.localStorage.setItem(key, "section-test");
      const { photos } = await api.search("running", "sticker");
      expect(photos[0].ref).toBe("/pokeayman/giphy.svg#test123");
      expect(await api.resolve(photos[0].ref)).toBe(item.images.fixed_height.url);
      const img = w.document.createElement("img");
      img.src = photos[0].ref;
      w.document.body.append(img);
      await vi.waitFor(() => expect(img.src).toBe(item.images.fixed_height.url));
      await api.search("running", "gif");
      const requests = fetcher.mock.calls.map(([url]) => new URL(url));
      expect(requests.map((r) => r.pathname)).toContain("/v1/stickers/search");
      expect(requests.map((r) => r.pathname)).toContain("/v1/gifs/search");
      for (const req of requests) {
        expect(req.searchParams.get("api_key")).toBe("section-test");
        if (req.pathname.endsWith("/search")) expect(req.searchParams.get("rating")).toBe("g");
      }
    } finally {
      w.close();
    }
  },
);

it.each(["grammar", "vocabulary"])(
  "loads the public %s config without local setup",
  async (section) => {
    const dom = new JSDOM("<body></body>", {
      runScripts: "dangerously",
      url: "https://example.org/pokeayman/index.html",
    });
    const w = dom.window;
    try {
      const fetcher = vi.fn(async (url: string) => {
        if (url.startsWith("/api/")) return Response.json({ key: "test-web-" + section });
        return Response.json({ data: [], pagination: { count: 0, offset: 0, total_count: 0 } });
      });
      Object.assign(w, { fetch: fetcher, AbortSignal });
      const script = w.document.createElement("script");
      script.dataset.section = section;
      script.textContent = source;
      w.document.body.append(script);
      expect(w.PokeGiphy.setup).toBe("");
      await Promise.all(["gif", "sticker"].map((type) => w.PokeGiphy.search("running", type)));
      expect(fetcher.mock.calls[0]?.[0]).toBe("/api/public/giphy-config?section=" + section);
      expect(fetcher).toHaveBeenCalledTimes(3);
      for (const [url] of fetcher.mock.calls.slice(1)) {
        expect(new URL(url).searchParams.get("api_key")).toBe("test-web-" + section);
      }
    } finally {
      w.close();
    }
  },
);

it("groups 101 IDs, preserves G ratings and retries missing IDs", async () => {
  const dom = new JSDOM("<body></body>", {
    runScripts: "dangerously",
    url: "http://127.0.0.1:5230/pokeayman/index.html",
  });
  const w = dom.window;
  try {
    const fetcher = vi.fn(async (url: string) => {
      const u = new URL(url);
      const ids = u.searchParams.get("ids")?.split(",") || [u.pathname.split("/").pop()!];
      const data = ids
        .reverse()
        .filter((id) => id !== "x7")
        .map((id) => ({
          id,
          rating: id === "x4" ? "pg" : "g",
          images: { fixed_height: { url: "https://media.giphy.com/" + id + ".gif" } },
        }));
      return Response.json({ data });
    });
    Object.assign(w, { fetch: fetcher, AbortSignal });
    w.localStorage.setItem("pokeayman.local.giphy.vocabulary", "test");
    w.eval(source);
    const ref = (i: number) => "/pokeayman/giphy.svg#x" + i;
    const answers = await Promise.allSettled(
      Array.from({ length: 102 }, (_, i) => w.PokeGiphy.resolve(ref(i % 101))),
    );
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(answers[4].status).toBe("rejected");
    expect(answers[7].status).toBe("rejected");
    expect(answers[101]).toEqual({ status: "fulfilled", value: "https://media.giphy.com/x0.gif" });
    await w.PokeGiphy.resolve(ref(7)).catch(() => {});
    expect(fetcher).toHaveBeenCalledTimes(3);
  } finally {
    w.close();
  }
});

it("shares 30 images across redraws and releases them when the screen closes", async () => {
  const dom = new JSDOM("<body></body>", {
    runScripts: "dangerously",
    url: "http://127.0.0.1:5230/pokeayman/index.html",
  });
  const w = dom.window;
  try {
    const fetcher = vi.fn(async (url: string) => {
      const ids = new URL(url).searchParams.get("ids")!.split(",");
      return Response.json({
        data: ids.map((id) => ({
          id,
          rating: "g",
          images: { fixed_height: { url: "https://media.giphy.com/" + id + ".gif" } },
        })),
      });
    });
    Object.assign(w, { fetch: fetcher, AbortSignal });
    w.localStorage.setItem("pokeayman.local.giphy.vocabulary", "test");
    w.eval(source);
    const html = Array.from(
      { length: 30 },
      (_, i) => '<img src="/pokeayman/giphy.svg#x' + i + '">',
    ).join("");
    const redraw = async () => {
      w.document.body.innerHTML = html;
      await vi.waitFor(() =>
        expect(w.document.querySelectorAll('img[src^="https://media.giphy.com"]').length).toBe(30),
      );
    };
    for (let i = 0; i < 5; i++) await redraw();
    expect(fetcher).toHaveBeenCalledTimes(1);
    w.document.body.replaceChildren();
    await new Promise((resolve) => setTimeout(resolve, 0));
    await redraw();
    expect(fetcher).toHaveBeenCalledTimes(2);
  } finally {
    w.close();
  }
});
