// One origin-wide image store for the classroom, games and Grammar Studio.
// Persist selected lesson images only. Search responses and API keys stay out of this store.
(() => {
  if (!window.isSecureContext || !("indexedDB" in window)) return;
  const providers = new Set(["lesson", "giphy"]);
  const limit = 64 * 1024 * 1024;
  const maxFile = 8 * 1024 * 1024;
  const storeName = "images";
  let connection,
    generation = 0;
  const pending = new Map();

  function open() {
    if (!connection)
      connection = new Promise((resolve, reject) => {
        const req = indexedDB.open("pokeayman_media_v1", 1);
        req.onupgradeneeded = () => {
          req.result.createObjectStore(storeName, { keyPath: "key" }).createIndex("used", "used");
        };
        req.onerror = () => reject(req.error);
        req.onblocked = () => reject(Error("Storage busy"));
        req.onsuccess = () => {
          const db = req.result;
          db.onversionchange = () => {
            db.close();
            connection = null;
          };
          resolve(db);
        };
      }).catch((err) => {
        connection = null;
        throw err;
      });
    return connection;
  }

  async function transaction(mode, work) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      const store = tx.objectStore(storeName);
      let result;
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(tx.error || Error("Storage unavailable"));
      work(store, (value) => {
        result = value; // Delivered only when the transaction completes.
      });
    });
  }
  // Complete a whole render's lookups together so misses can still be batched.
  const reads = new Map();
  function read(key) {
    return new Promise((resolve) => {
      if (!reads.size) queueMicrotask(readGroup);
      reads.set(key, resolve);
    });
  }
  async function readGroup() {
    const group = new Map(reads);
    reads.clear();
    const hits = new Map();
    await transaction("readwrite", (store) => {
      for (const key of group.keys()) {
        const req = store.get(key);
        req.onsuccess = () => {
          const record = req.result;
          if (!record) return;
          hits.set(key, record.blob);
          if (Date.now() - record.used < 60000) return;
          record.used = Date.now();
          try {
            store.put(record);
          } catch {
            /* Recency updates are optional. */
          }
        };
      }
    }).catch(() => {});
    for (const [key, resolve] of group) resolve(hits.get(key));
  }
  // Evict in the same transaction as the insert, including concurrent tabs.
  function write(key, blob) {
    return transaction("readwrite", (store) => {
      let total = blob.size;
      const req = store.index("used").openCursor(null, "prev");
      req.onsuccess = () => {
        const cursor = req.result;
        if (!cursor) {
          try {
            store.put({ key, blob, used: Date.now() });
          } catch {
            if (store.transaction.error == null) {
              try {
                store.transaction.abort();
              } catch {
                /* Already aborted. */
              }
            }
          }
          return;
        }
        if (cursor.primaryKey !== key) {
          const size = cursor.value.blob.size;
          if (total + size > limit) cursor.delete();
          else total += size;
        }
        cursor.continue();
      };
    });
  }
  async function load(provider, id, source) {
    if (!providers.has(provider)) return source();
    const key = provider + ":" + id;
    if (pending.has(key)) return pending.get(key);
    const version = generation;
    const job = (async () => {
      const stored = await read(key);
      if (stored) return stored;
      const url = await source();
      if (provider === "giphy") {
        const media = new URL(url, location.origin);
        if (media.protocol !== "https:" || !/^media[0-9]*\.giphy\.com$/i.test(media.hostname))
          return url;
      }
      try {
        const res = await fetch(url, {
          redirect: "error",
          credentials: "omit",
          signal: AbortSignal.timeout(12000),
        });
        if (!res.ok || Number(res.headers.get("content-length")) > maxFile) return url;
        const blob = await res.blob();
        if (!blob.size || blob.size > maxFile || !/^image\/(gif|webp|png|jpeg)$/.test(blob.type))
          return url;
        const image = await createImageBitmap(blob);
        image.close();
        if (version === generation) await write(key, blob).catch(() => {});
        return blob;
      } catch {
        return url;
      }
    })();
    pending.set(key, job);
    try {
      return await job;
    } finally {
      if (pending.get(key) === job) pending.delete(key);
    }
  }
  function stats() {
    return transaction("readonly", (store, done) => {
      let bytes = 0,
        count = 0;
      const req = store.openCursor();
      req.onsuccess = () => {
        const cursor = req.result;
        if (!cursor) return done({ bytes, count, limit });
        count++;
        bytes += cursor.value.blob.size;
        cursor.continue();
      };
    });
  }
  function clear() {
    generation++;
    pending.clear();
    return transaction("readwrite", (store) => store.clear());
  }
  const prefix = "/pokeayman/lesson-media.svg#";
  function filename(value) {
    if (typeof value !== "string") return "";
    const directory = "/pokeayman/lesson-media/";
    const start = [prefix, directory, location.origin + directory].find((root) =>
      value.startsWith(root),
    );
    if (!start) return "";
    const name = value.slice(start.length);
    return /^[a-zA-Z0-9_-]+\.(gif|webp|jpg|png)$/.test(name) ? name : "";
  }
  const reference = (value) => (filename(value) ? prefix + filename(value) : value);
  window.pokeaymanImageCache = { load, stats, clear, filename, reference };
})();
