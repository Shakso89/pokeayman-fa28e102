// Survives the OAuth round trip without storing account details.
export function markLogin() {
  try {
    sessionStorage.setItem("pokeayman-welcome", String(Date.now()));
  } catch { /* Optional animation only. */ }
}
