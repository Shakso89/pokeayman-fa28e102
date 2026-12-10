import { readFileSync, writeFileSync } from "node:fs";

const configPath = ".output/server/wrangler.json";
const config = JSON.parse(readFileSync(configPath, "utf8"));

// Keep runtime variables in Cloudflare settings; do not copy secrets into build output.
delete config.vars;

config.d1_databases = [
  ...(config.d1_databases || []).filter((binding) => binding.binding !== "RATINGS_DB"),
  {
    binding: "RATINGS_DB",
    database_name: "pokeayman-ratings",
    database_id: "4e2d63fd-b012-488e-8fd9-7611322c48bd"
  }
];

writeFileSync(configPath, JSON.stringify(config, null, 2), "utf8");
