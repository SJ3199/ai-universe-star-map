import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the AI Star Map shell", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>AI [^<]+<\/title>/i);
  assert.match(html, /class="universe-shell/);
  assert.match(html, /class="universe-canvas"/);
  assert.match(html, /class="site-title"/);
  assert.match(html, /class="search-panel"/);
  assert.match(html, /class="zoom-rail"/);
  assert.match(html, /class="about-button"/);
  assert.match(html, /https:\/\/github\.com\/SJ3199/);
  assert.doesNotMatch(html, /Your site is taking shape|react-loading-skeleton|codex-preview/i);
});

test("keeps the home route and metadata wired to the map", async () => {
  const [page, layout, styles, universeMap] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
    readFile(new URL("../app/UniverseMap.tsx", import.meta.url), "utf8"),
  ]);

  assert.match(page, /UniverseMap/);
  assert.match(layout, /export const metadata:\s*Metadata/);
  assert.match(layout, /favicon\.svg/);
  assert.match(styles, /\.universe-shell/);
  assert.match(styles, /\.about-button/);
  assert.match(universeMap, /const nodes:\s*NodeItem\[\]/);
  assert.match(universeMap, /function drawIntroWarp/);
  assert.match(universeMap, /function drawAiStars/);
  assert.match(universeMap, /aria-label="关于本站"/);
});
