import { readFileSync, writeFileSync } from "node:fs";

const PLACEHOLDER = "__CACHE_VERSION__";

export function buildServiceWorker(template: string, version: string): string {
  if (!template.includes(PLACEHOLDER))
    throw new Error(`sw.template.js has no ${PLACEHOLDER}`);
  return template.replaceAll(PLACEHOLDER, version);
}

// Spec 2026-12-26 R19, R21: the service worker keeps pages by this name, so it
// has to change with every deployment, also when the commit is the same.
export function cacheVersion(env: Record<string, string | undefined>): string {
  const parts = [env.VERCEL_GIT_COMMIT_SHA, env.VERCEL_DEPLOYMENT_ID];
  return parts.filter(Boolean).join("-") || "dev";
}

if (process.argv[1]?.endsWith("build-sw.ts")) {
  const version = cacheVersion(process.env);
  writeFileSync(
    "public/sw.js",
    buildServiceWorker(readFileSync("sw/sw.template.js", "utf8"), version),
  );
  console.log(`public/sw.js written (cache version ${version})`);
}
