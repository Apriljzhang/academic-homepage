// GitHub Pages serves static files. Keep shared handout links and old lesson
// bookmarks working, including the selected slide in the URL fragment.
import { cpSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const courses = 'dist/teaching/courses';
const current = join(courses, 'college-english');
const legacy = join(courses, 'general-english');
cpSync('public/teaching/courses/college-english', legacy, { recursive: true });

for (const file of readdirSync(current, { recursive: true })) {
  if (!file.endsWith('index.html')) continue;
  const path = file.slice(0, -'index.html'.length).replaceAll('\\', '/');
  const target = '/teaching/courses/college-english/' + path;
  const html = `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<title>College English · Pre-intermediate</title>
<link rel="canonical" href="${target}">
<script>location.replace("${target}" + location.search + location.hash)</script>
<meta http-equiv="refresh" content="0;url=${target}">
</head>
<body><a href="${target}">College English · Pre-intermediate</a></body>
</html>\n`;
  mkdirSync(join(legacy, path), { recursive: true });
  writeFileSync(join(legacy, file), html);
}
