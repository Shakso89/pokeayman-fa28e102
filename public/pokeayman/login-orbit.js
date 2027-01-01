(() => {
  const reduce = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  function ribbons() {
    const layer = document.createElement("div");
    layer.className = "pk-login-sky";
    layer.setAttribute("aria-hidden", "true");
    const palette = ["#50c8ff", "#87ffdf", "#fff8cc", "#ffcf44"];
    const trails = Array.from({ length: 32 }, (_, i) => {
      const k = i / 31,
        dy = Math.sin(i * 7) * 38;
      const path =
        "M " +
        (340 + k * 320) +
        " 940 C " +
        (-290 + k * 440) +
        " " +
        (140 + dy) +
        " 930 " +
        (120 + dy + k * 260) +
        " 1560 " +
        (-180 + k * 370);
      return (
        '<path pathLength="100" stroke="' +
        palette[i % 4] +
        '" stroke-width="' +
        (i % 5 ? 1.3 : 4) +
        '" style="animation-delay:-' +
        i * 0.21 +
        's" d="' +
        path +
        '"/>'
      );
    }).join("");
    layer.innerHTML =
      '<svg viewBox="0 0 1440 840" preserveAspectRatio="none" fill="none">' + trails + "</svg>";
    return layer;
  }

  window.pkOrbit = (modal) => {
    // The shared popup layout treats the first child as the centered card.
    if (!reduce() && !modal.querySelector(".pk-login-sky")) modal.append(ribbons());
  };

  window.pkWelcome = (name, teacher = false) => {
    if (teacher) {
      try {
        const key = "pokeayman-welcome";
        const elapsed = Date.now() - Number(sessionStorage.getItem(key));
        sessionStorage.removeItem(key);
        if (!(elapsed >= 0 && elapsed < 300000)) return;
      } catch {
        return;
      }
    }
    if (reduce() || document.querySelector(".pk-login-arrival")) return;
    const stage = document.createElement("div");
    stage.className = "pk-login-arrival";
    stage.setAttribute("role", "status");
    stage.innerHTML =
      '<div class="pk-login-burst" aria-hidden="true"><i></i><i></i></div>' +
      '<div class="pk-login-welcome"><div class="pk-login-capsule" aria-hidden="true"><i></i><b></b></div>' +
      "<strong></strong><span>Pok\u00e9Ayman</span></div>";
    stage.querySelector("strong").textContent = name ? "Welcome, " + name + "!" : "Welcome!";
    stage.prepend(ribbons());
    document.body.append(stage);
    const dismiss = () => stage.remove();
    stage.addEventListener("click", dismiss, { once: true });
    setTimeout(dismiss, 2350);
  };
})();
