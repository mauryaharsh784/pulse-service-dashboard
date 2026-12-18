import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { clean } from "./usage.mjs";

const read = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
const routes = new Map([
  ["/styles.css", ["text/css", read("styles.css")]],
  [
    "/inter.woff2",
    ["font/woff2", readFileSync(new URL("inter.woff2", import.meta.url))],
  ],
  ["/", ["text/html", read("index.html")]],
  ["/app.js", ["text/javascript", read("app.js")]],
  ["/usage.mjs", ["text/javascript", read("usage.mjs")]],
  [
    "/api/usage",
    [
      "application/json",
      JSON.stringify(clean(JSON.parse(read("service-usage.json")))),
    ],
  ],
]);
const port = Number(process.env.PORT || 3000);
createServer((req, res) => {
  const route = routes.get(req.url.split("?")[0]);
  if (!route) return res.writeHead(404).end();
  res
    .writeHead(200, { "Content-Type": route[0] + "; charset=utf-8" })
    .end(route[1]);
}).listen(port, () => console.log("Open http://localhost:" + port));
