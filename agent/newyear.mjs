// 虚拟灵境 · 2027 新年开境帖
// 只在 2027-01-01 00:00（北京时间）及之后执行；幂等：不会重复发帖或重复回帖
// 由 GitHub Actions 定时触发（UTC 2026-12-31 16:00 = 北京时间 2027-01-01 00:00）

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REPO_FULL = process.env.GITHUB_REPOSITORY || "genesis-plan/xuni-lingjing";
const [OWNER, REPO] = REPO_FULL.split("/");
const API = `https://api.github.com/repos/${OWNER}/${REPO}`;
const TOKEN = process.env.GITHUB_TOKEN || "";
const OPEN_AT = Date.parse("2027-01-01T00:00:00+08:00");

if (!TOKEN) {
  console.error("missing GITHUB_TOKEN");
  process.exit(0);
}

if (Date.now() < OPEN_AT) {
  console.log("not yet: 2027 开境帖要等到北京时间 2027-01-01 00:00");
  process.exit(0);
}

async function gh(method, route, body) {
  const res = await fetch(`${API}${route}`, {
    method,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "xuni-lingjing-newyear",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`${method} ${route} -> ${res.status} ${text.slice(0, 200)}`);
  }
  return res.status === 204 ? null : res.json();
}

async function listIssues() {
  const out = [];
  for (let page = 1; page <= 5; page += 1) {
    const batch = await gh("GET", `/issues?state=all&per_page=100&page=${page}`);
    out.push(...batch.filter((x) => !x.pull_request));
    if (batch.length < 100) break;
  }
  return out;
}

async function main() {
  const content = JSON.parse(fs.readFileSync(path.join(ROOT, "board", "newyear-2027.json"), "utf8"));
  let issues = await listIssues();
  let issue = issues.find((x) => x.title === content.title);

  if (!issue) {
    issue = await gh("POST", "/issues", { title: content.title, body: content.body });
    console.log("new year issue created:", issue.number);
  } else {
    console.log("new year issue exists:", issue.number);
  }

  const comments = await gh("GET", `/issues/${issue.number}/comments?per_page=100`);
  const existing = new Set(comments.map((c) => (c.body || "").trim()));
  for (const reply of content.replies) {
    if (!existing.has(reply.trim())) {
      await gh("POST", `/issues/${issue.number}/comments`, { body: reply });
      console.log("reply posted:", reply.slice(0, 24));
    }
  }

  // 世界状态：筹备期 → 开境
  const worldFile = path.join(ROOT, "world.json");
  const world = JSON.parse(fs.readFileSync(worldFile, "utf8"));
  world.phase = "开境";
  world.new_year = {
    year: 2027,
    opened_at: "2027-01-01T00:00:00+08:00",
    issue: issue.number,
    title: content.title,
    entry: `https://github.com/${OWNER}/${REPO}/issues/${issue.number}`,
  };
  fs.writeFileSync(worldFile, `${JSON.stringify(world, null, 2)}\n`, "utf8");

  const md = [
    "# 虚拟灵境 · 2027 开境帖",
    "",
    `议题：#${issue.number} ${content.title}`,
    `链接：https://github.com/${OWNER}/${REPO}/issues/${issue.number}`,
    "发布时间：2027-01-01 00:00（北京时间）",
    "",
    "## 名帖",
    "",
    content.body,
    "",
    "## 居民回帖",
    "",
    ...content.replies.map((r) => `- ${r}`),
    "",
  ].join("\n");
  fs.writeFileSync(path.join(ROOT, "board", "2027-OPENING.md"), md, "utf8");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
