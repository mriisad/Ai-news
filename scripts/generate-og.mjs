import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fontDir = path.join(root, 'assets', 'fonts');
const fontCache = path.join(os.tmpdir(), 'ai-daily-fontconfig');
const fontConfig = path.join(os.tmpdir(), 'ai-daily-fonts.conf');

fs.mkdirSync(fontCache, { recursive: true });
fs.writeFileSync(
  fontConfig,
  `<?xml version="1.0"?>
<fontconfig>
  <include ignore_missing="yes">/etc/fonts/fonts.conf</include>
  <dir>${fontDir}</dir>
  <cachedir>${fontCache}</cachedir>
</fontconfig>
`,
);
process.env.FONTCONFIG_FILE = fontConfig;

const WIDTH = 1200;
const HEIGHT = 630;

function escapeXml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function wrap(text, maxChars) {
  const words = text.trim().split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (next.length > maxChars && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function layoutTitle(text) {
  const plans = [
    { size: 68, chars: 26, line: 78 },
    { size: 56, chars: 32, line: 66 },
    { size: 46, chars: 40, line: 56 },
  ];
  for (const plan of plans) {
    const lines = wrap(text, plan.chars);
    if (lines.length <= 3) return { ...plan, lines };
  }
  const last = plans[plans.length - 1];
  return { ...last, lines: wrap(text, last.chars).slice(0, 4) };
}

function formatDate(iso) {
  const [year, month, day] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

function card({ eyebrow, title }) {
  const laid = layoutTitle(title);
  const titleY = 168;
  const titleSpans = laid.lines
    .map((line, index) => {
      const dy = index === 0 ? 0 : laid.line;
      return `<tspan x="72" dy="${dy}">${escapeXml(line)}</tspan>`;
    })
    .join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${WIDTH}" height="${HEIGHT}" fill="#070910"/>
  <rect width="${WIDTH}" height="18" fill="#f3f1ea"/>
  <rect y="612" width="600" height="18" fill="#8eb4d4"/>
  <rect x="600" y="612" width="600" height="18" fill="#ff5a5a"/>
  <text x="72" y="92" fill="#c9c6bc" font-family="Liberation Sans" font-size="22" font-weight="700" letter-spacing="3.5">${escapeXml(eyebrow)}</text>
  <text x="72" y="${titleY}" fill="#f3f1ea" font-family="Liberation Serif" font-size="${laid.size}" font-weight="700">${titleSpans}</text>
  <text x="72" y="536" fill="#8eb4d4" font-family="Liberation Sans" font-size="22" font-weight="700" letter-spacing="1.5">THE GOOD NEWS</text>
  <text x="628" y="536" fill="#ff5a5a" font-family="Liberation Sans" font-size="22" font-weight="700" letter-spacing="1.5">THE CONCERNING NEWS</text>
  <text x="72" y="574" fill="#d7e6f4" font-family="Liberation Serif" font-size="24">Progress and real benefits</text>
  <text x="628" y="574" fill="#ffd0cc" font-family="Liberation Serif" font-size="24">Risks to people and the economy</text>
</svg>`;
}

function readPosts() {
  const directory = path.join(root, 'content', 'posts');
  return fs
    .readdirSync(directory)
    .filter((name) => /^\d{4}-\d{2}-\d{2}\.md$/.test(name))
    .map((name) => {
      const raw = fs.readFileSync(path.join(directory, name), 'utf8');
      const data = matter(raw).data;
      const date = name.slice(0, 10);
      const title = typeof data.title === 'string' && data.title.trim() ? data.title.trim() : 'Untitled edition';
      return { slug: date, date, title };
    })
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

export async function generateOg() {
  const sharp = (await import('sharp')).default;
  const publicDir = path.join(root, 'public');
  const ogDir = path.join(publicDir, 'og');
  fs.mkdirSync(ogDir, { recursive: true });

  const posts = readPosts();
  const images = [
    {
      file: path.join(publicDir, 'og.png'),
      svg: card({
        eyebrow: 'AI DAILY',
        title: 'The Good and the Concerning',
      }),
    },
    ...posts.map((post) => ({
      file: path.join(ogDir, `${post.slug}.png`),
      svg: card({
        eyebrow: `AI DAILY  ·  ${formatDate(post.date).toUpperCase()}`,
        title: post.title,
      }),
    })),
  ];

  await Promise.all(
    images.map(({ file, svg }) => sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(file)),
  );

  const icon = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="180" height="180" viewBox="0 0 180 180" xmlns="http://www.w3.org/2000/svg">
  <rect width="180" height="180" rx="36" fill="#070910"/>
  <rect x="36" y="38" width="46" height="104" rx="6" fill="#8eb4d4"/>
  <rect x="98" y="38" width="46" height="104" rx="6" fill="#ff5a5a"/>
</svg>`;
  await sharp(Buffer.from(icon)).png().toFile(path.join(publicDir, 'apple-touch-icon.png'));
}

const invokedDirectly = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invokedDirectly) {
  await generateOg();
}
