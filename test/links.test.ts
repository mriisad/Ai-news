import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const dist = path.resolve('dist');

function walk(dir: string): string[] {
  const files: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walk(full));
    else files.push(full);
  }
  return files;
}

/** File Vercel serves for a clean URL: directory index, or name.html when cleanUrls is on. */
function fileForPathname(pathname: string): string {
  const normalized = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  if (normalized === '' || normalized === '/') return path.join(dist, 'index.html');
  const relative = decodeURIComponent(normalized.slice(1));
  if (path.posix.extname(relative)) return path.join(dist, relative);
  return path.join(dist, relative, 'index.html');
}

function fileExistsForPathname(pathname: string): boolean {
  const normalized = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  if (fs.existsSync(fileForPathname(normalized))) return true;
  if (normalized === '' || normalized === '/' || path.posix.extname(normalized)) return false;
  return fs.existsSync(path.join(dist, `${decodeURIComponent(normalized.slice(1))}.html`));
}

function postSlugs(): string[] {
  return fs
    .readdirSync(path.join(process.cwd(), 'content', 'posts'))
    .filter((name) => /^\d{4}-\d{2}-\d{2}\.md$/.test(name))
    .map((name) => name.slice(0, 10))
    .sort()
    .reverse();
}

function collectUrls(text: string): string[] {
  const urls: string[] = [];
  for (const pattern of [
    /\shref="([^"]+)"/g,
    /\scontent="(https?:\/\/[^"]+)"/g,
    /<loc>([^<]+)<\/loc>/g,
    /<link>([^<]+)<\/link>/g,
    /<guid[^>]*>([^<]+)<\/guid>/g,
  ]) {
    for (const match of text.matchAll(pattern)) urls.push(match[1]);
  }
  return urls;
}

test('generated links resolve to built files', () => {
  const build = spawnSync('npm', ['run', 'build'], {
    cwd: process.cwd(),
    encoding: 'utf8',
    env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
  });
  assert.equal(build.status, 0, build.stderr || build.stdout);

  const vercel = JSON.parse(fs.readFileSync('vercel.json', 'utf8')) as {
    cleanUrls?: boolean;
    trailingSlash?: boolean;
  };
  assert.equal(vercel.cleanUrls, true);
  assert.equal(vercel.trailingSlash, false);

  const indexHtml = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
  const homeCanonical = indexHtml.match(/rel="canonical" href="([^"]+)"/)?.[1];
  assert.ok(homeCanonical);
  const site = new URL(homeCanonical);
  assert.equal(site.pathname, '/');

  const pages = walk(dist).filter((file) => file.endsWith('.html') || file.endsWith('.xml'));
  const linked: string[] = [];
  for (const file of pages) {
    for (const href of collectUrls(fs.readFileSync(file, 'utf8'))) linked.push(`${file}\n${href}`);
  }

  const checked = new Set<string>();
  for (const entry of linked) {
    const newline = entry.indexOf('\n');
    const file = entry.slice(0, newline);
    const href = entry.slice(newline + 1);
    if (href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('data:')) {
      continue;
    }
    let url: URL;
    try {
      url = new URL(href, site);
    } catch {
      assert.fail(`${file} has an unreadable link ${href}`);
    }
    if (url.origin !== site.origin) continue;
    const pathname = url.pathname;
    const bare = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
    if (bare !== '/' && !path.posix.extname(bare)) {
      assert.equal(pathname.endsWith('/'), false, `${href} adds a trailing slash`);
      assert.equal(pathname.endsWith('.html'), false, `${href} points at an .html file`);
    }
    assert.equal(fileExistsForPathname(pathname), true, `${href} from ${path.relative(dist, file)} has no built file`);
    checked.add(bare);
  }

  const slugs = postSlugs();
  assert.ok(slugs.length >= 1);
  const newest = slugs[0];
  assert.ok(newest);
  for (const route of ['/', '/about', '/archive', '/rss.xml', ...slugs.map((slug) => `/posts/${slug}`)]) {
    assert.equal(checked.has(route), true, `missing generated link ${route}`);
    assert.equal(fileExistsForPathname(route), true, `${route} does not resolve to a built file`);
  }

  const postHtml = fs.readFileSync(path.join(dist, 'posts', newest, 'index.html'), 'utf8');
  const postCanonical = postHtml.match(/rel="canonical" href="([^"]+)"/)?.[1];
  assert.equal(postCanonical, new URL(`/posts/${newest}`, site).href);

  const aboutCanonical = fs
    .readFileSync(path.join(dist, 'about', 'index.html'), 'utf8')
    .match(/rel="canonical" href="([^"]+)"/)?.[1];
  const archiveCanonical = fs
    .readFileSync(path.join(dist, 'archive', 'index.html'), 'utf8')
    .match(/rel="canonical" href="([^"]+)"/)?.[1];
  assert.equal(aboutCanonical, new URL('/about', site).href);
  assert.equal(archiveCanonical, new URL('/archive', site).href);

  const rss = fs.readFileSync(path.join(dist, 'rss.xml'), 'utf8');
  const itemLink = rss.match(/<item>[\s\S]*?<link>([^<]+)<\/link>/)?.[1];
  assert.equal(itemLink, postCanonical);

  const sitemap = fs.readFileSync(path.join(dist, 'sitemap-0.xml'), 'utf8');
  for (const href of [
    homeCanonical,
    aboutCanonical,
    archiveCanonical,
    ...slugs.map((slug) => new URL(`/posts/${slug}`, site).href),
  ]) {
    assert.ok(sitemap.includes(`<loc>${href}</loc>`), `sitemap is missing ${href}`);
  }
});
