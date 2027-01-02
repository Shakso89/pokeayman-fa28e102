(() => {
  let pending = false;
  window.appConfirm = (message, action = "Delete") => {
    if (pending) return Promise.resolve(false);
    const d = document.createElement("dialog");
    const light =
      document.body.matches(".ts-bright,.bright") ||
      document.querySelector("#tab-admin")?.shadowRoot?.querySelector(".app.light");
    d.className = "pk-confirm" + (light ? " light" : "");
    d.setAttribute("aria-labelledby", "pk-confirm-question");
    d.innerHTML =
      '<div class="pk-mark" aria-hidden="true">?</div><h2 id="pk-confirm-question"></h2><div class="pk-actions"><button type="button" autofocus>Cancel</button><button type="button"></button></div>';
    d.querySelector("h2").textContent = message;
    const [cancel, ok] = d.querySelectorAll("button");
    ok.textContent = action;
    ok.className = /delete|discard|remove/i.test(action) ? "danger" : "accept";
    document.body.append(d);
    pending = true;
    return new Promise((resolve) => {
      const finish = (yes) => {
        if (!d.isConnected) return;
        if (d.open) d.close();
        d.remove();
        pending = false;
        resolve(yes);
      };
      cancel.onclick = () => finish(false);
      ok.onclick = () => finish(true);
      d.oncancel = (e) => {
        e.preventDefault();
        finish(false);
      };
      d.onclose = () => finish(false);
      d.onclick = (e) => {
        if (e.target === d && !d.matches(":hover")) finish(false);
      };
      d.onkeydown = (e) => e.stopPropagation();
      try {
        d.showModal();
        cancel.focus();
      } catch {
        finish(false);
      }
    });
  };
})();
