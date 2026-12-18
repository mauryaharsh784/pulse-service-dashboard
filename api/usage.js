import input from "../service-usage.json" with { type: "json" };
import { clean } from "../usage.mjs";

const payload = JSON.stringify(clean(input));

export default function handler(req, res) {
  res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
  res.end(payload);
}
