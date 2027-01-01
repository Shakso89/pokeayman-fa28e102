(() => {
  if (location.origin !== "http://127.0.0.1:4387" || window.adventureReadOnly) return;
  window.adventureReadOnly = true;
  const original = window.fetch.bind(window);
  window.fetch = (input, options) => {
    const url = new URL(input.url || input, location.href);
    const method = (options?.method || input.method || "GET").toUpperCase();
    const auth =
      url.protocol === "https:" &&
      url.hostname.endsWith(".supabase.co") &&
      /^\/auth\/v1\/(token|logout|verify)$/.test(url.pathname);
    const local = url.origin === location.origin && url.pathname === "/__adventure";
    if (!["GET", "HEAD"].includes(method) && !auth && !local)
      return Promise.resolve(
        Response.json({ message: "Read-only Adventure preview" }, { status: 403 }),
      );
    return original(input, options);
  };
})();
