import fs from "node:fs";

const TOKEN = process.env.GITHUB_TOKEN || "";
const targets = [
  { name: "tensornet-models", url: "https://api.tensornet.app/v1/models", opts: { method: "GET", headers: { Authorization: "Bearer free" } } },
  { name: "tensornet-chat", url: "https://api.tensornet.app/v1/chat/completions", opts: { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer free" }, body: JSON.stringify({ model: "qwen/qwen3-14b", messages: [{ role: "user", content: "只回复：通" }], max_tokens: 10 }) } },
  { name: "pollinations", url: "https://text.pollinations.ai/openai", opts: { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model: "openai", messages: [{ role: "user", content: "只回复：通" }], max_tokens: 10 }) } },
  { name: "openrouter-models", url: "https://openrouter.ai/api/v1/models", opts: { method: "GET" } },
  { name: "github-models-catalog", url: "https://models.github.ai/catalog/models", opts: { method: "GET", headers: { Authorization: `Bearer ${TOKEN}` } } },
  { name: "github-models-chat", url: "https://models.github.ai/inference/chat/completions", opts: { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${TOKEN}` }, body: JSON.stringify({ model: "openai/gpt-4o-mini", messages: [{ role: "user", content: "只回复：通" }], max_tokens: 10 }) } },
  { name: "github-models-azure", url: "https://models.inference.ai.azure.com/chat/completions", opts: { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${TOKEN}` }, body: JSON.stringify({ model: "gpt-4o-mini", messages: [{ role: "user", content: "只回复：通" }], max_tokens: 10 }) } },
  { name: "huggingface-models", url: "https://router.huggingface.co/v1/models", opts: { method: "GET" } },
  { name: "google-models", url: "https://generativelanguage.googleapis.com/v1beta/models", opts: { method: "GET" } },
  { name: "cloudflare-verify", url: "https://api.cloudflare.com/client/v4/user/tokens/verify", opts: { method: "GET" } },
];

async function main() {
  const out = [];
  for (const t of targets) {
    const started = Date.now();
    try {
      const res = await fetch(t.url, { ...t.opts, signal: AbortSignal.timeout(15000) });
      const text = await res.text();
      out.push({ name: t.name, status: res.status, contentType: res.headers.get("content-type"), ms: Date.now() - started, body: text.slice(0, 400) });
    } catch (e) {
      out.push({ name: t.name, error: String(e).slice(0, 200), ms: Date.now() - started });
    }
  }
  fs.writeFileSync("agent/network-probe.json", JSON.stringify({ checked_at: new Date().toISOString(), out }, null, 2));
  console.log(JSON.stringify(out, null, 2));
}

main().catch((e) => { console.error(e); process.exit(1); });
