import { readFileSync, writeFileSync } from "fs";
import { resolve } from "path";

const wranglerPath = resolve(process.cwd(), ".output/server/wrangler.json");
try {
  const content = JSON.parse(readFileSync(wranglerPath, "utf8"));
  content.name = "pokeayman";
  content.compatibility_date = "2024-11-01";
  content.d1_databases = [
    ...(content.d1_databases || []).filter((binding) => binding.binding !== "RATINGS_DB"),
    {
      binding: "RATINGS_DB",
      database_name: "pokeayman-ratings",
      database_id: "4e2d63fd-b012-488e-8fd9-7611322c48bd"
    }
  ];
  
  // Private credentials must be Worker secrets, never build artifacts.
  content.vars = {};
  for (const name of ["SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY"]) {
    const value = process.env[name] || process.env["VITE_" + name];
    if (value) content.vars[name] = value;
  }
  writeFileSync(wranglerPath, JSON.stringify(content, null, 2), "utf8");
  console.log("Updated .output/server/wrangler.json with vars and compatibility_date: 2024-11-01");
} catch {
  throw new Error("Could not prepare Worker configuration.");
}

// Ensure .output/public/_headers sets proper caching rules
try {
  const headersPath = resolve(process.cwd(), ".output/public/_headers");
  let headersContent = "";
  try {
    headersContent = readFileSync(headersPath, "utf8");
  } catch {}
  const cacheRules = `
/sw.js
  cache-control: no-cache, no-store, must-revalidate
/pokeayman/assets/*
  cache-control: public, max-age=31536000, immutable
/assets/*
  cache-control: public, max-age=31536000, immutable
/pokeayman/*
  cache-control: no-cache, no-store, must-revalidate
/pokeayman/index.html
  cache-control: no-cache, no-store, must-revalidate
`;
  if (!headersContent.includes("/pokeayman/assets/*")) {
    writeFileSync(headersPath, headersContent + cacheRules, "utf8");
    console.log("Updated .output/public/_headers with asset caching rules");
  }
} catch (e) {
  console.warn("Could not patch _headers:", e.message);
}
