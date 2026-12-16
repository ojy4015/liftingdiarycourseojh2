// PostToolUse hook: when a file in /docs is written, make sure CLAUDE.md lists it
// under the "## IMPORTANT: Always Consult `/docs` First" section.
const fs = require("fs");
const path = require("path");

let input = "";
process.stdin.on("data", (c) => (input += c));
process.stdin.on("end", () => {
  let filePath;
  try {
    const data = JSON.parse(input);
    filePath = data.tool_input?.file_path || data.tool_response?.filePath;
  } catch {
    return;
  }
  if (!filePath) return;

  const root = path.resolve(__dirname, "..", "..");
  const rel = path.relative(root, path.resolve(filePath)).split(path.sep).join("/");
  if (!/^docs\/[^/]+\.md$/.test(rel)) return;

  const claudeMd = path.join(root, "CLAUDE.md");
  const text = fs.readFileSync(claudeMd, "utf8");
  const entry = `- /${rel}`;
  if (text.includes(entry)) return;

  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  const lines = text.split(eol);
  const start = lines.findIndex((l) => l.startsWith("## IMPORTANT: Always Consult `/docs` First"));
  if (start === -1) return;
  let lastItem = -1;
  for (let i = start + 1; i < lines.length && !lines[i].startsWith("## "); i++) {
    if (lines[i].startsWith("- /docs/")) lastItem = i;
  }
  if (lastItem === -1) return;
  lines.splice(lastItem + 1, 0, entry);
  fs.writeFileSync(claudeMd, lines.join(eol));
  console.log(JSON.stringify({ systemMessage: `Added ${entry} to CLAUDE.md` }));
});
