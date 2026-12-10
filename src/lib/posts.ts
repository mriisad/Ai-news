import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';

export interface Story {
  heading: string;
  body: string;
  sourceLabel: string;
  sourceUrl: string;
  /** Insider warning: a CEO, researcher, or employee left a lab and sounded the alarm. */
  alarm: boolean;
}

export interface Post {
  slug: string;
  title: string;
  date: string;
  summary: string;
  overview: string;
  good: Story[];
  concerning: Story[];
  /** Optional 0–100 editorial score. Null when the edition has no risk meter. */
  progressScore: number | null;
  riskScore: number | null;
  /** One sentence shown as "Why today's reading". Null when the meter is omitted. */
  meterNote: string | null;
}

const GOOD_HEADING = 'The good news';
const CONCERNING_HEADING = 'The concerning news';
const SOURCE_RE =
  /^\[([^\]\n]+)\]\((https?:\/\/[A-Za-z0-9\-._~:/?#\[\]@!$&'*+,;=%]+)\)\s*$/;

export function postsDirectory(): string {
  return path.join(process.cwd(), 'content', 'posts');
}

export function countSentences(text: string): number {
  const trimmed = text.replace(/\s+/g, ' ').trim();
  if (!trimmed || !/[.!?]$/.test(trimmed)) return 0;
  const matches = trimmed.match(/[.!?]+(?=\s+[A-Z“"']|$)/g);
  return matches?.length ?? 0;
}

function fail(file: string, message: string): never {
  throw new Error(`${file}: ${message}`);
}

function asSingleLine(value: unknown, file: string, field: string): string {
  if (typeof value !== 'string') {
    fail(file, `frontmatter "${field}" must be a string`);
  }
  const text = value.replace(/\s+/g, ' ').trim();
  if (!text) fail(file, `frontmatter "${field}" is empty`);
  return text;
}

function asIsoDate(value: unknown, file: string): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const y = value.getUTCFullYear();
    const m = String(value.getUTCMonth() + 1).padStart(2, '0');
    const d = String(value.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    return value.trim();
  }
  fail(file, 'frontmatter "date" must be YYYY-MM-DD');
}

function assertRealDate(iso: string, file: string): void {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) fail(file, `date ${iso} is not YYYY-MM-DD`);
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() !== month - 1 ||
    utc.getUTCDate() !== day
  ) {
    fail(file, `${iso} is not a real calendar date`);
  }
}

function assertSentences(
  text: string,
  min: number,
  max: number,
  file: string,
  label: string,
): void {
  if (!/[.!?]$/.test(text)) {
    fail(file, `${label} must end with ".", "?", or "!"`);
  }
  const count = countSentences(text);
  if (count < min || count > max) {
    fail(
      file,
      `${label} must be ${min === max ? min : `${min} or ${max}`} sentence${max === 1 ? '' : 's'} (found ${count}). Write US, not U.S., so periods are not mistaken for sentence endings.`,
    );
  }
}

function assertPlainText(text: string, file: string, label: string): void {
  if (/[<>]/.test(text)) {
    fail(file, `${label} cannot contain HTML`);
  }
}

function parseSource(line: string, file: string, heading: string): { sourceLabel: string; sourceUrl: string } {
  const match = SOURCE_RE.exec(line.trim());
  if (!match) {
    fail(
      file,
      `story "${heading}" must end with a source link on its own line, like [MIT News](https://news.mit.edu/example)`,
    );
  }
  const sourceLabel = match[1].trim();
  const sourceUrl = match[2];
  if (!sourceLabel || sourceLabel.length > 80) {
    fail(file, `story "${heading}" source label must be 1 to 80 characters`);
  }
  let url: URL;
  try {
    url = new URL(sourceUrl);
  } catch {
    fail(file, `story "${heading}" has an invalid source URL`);
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    fail(file, `story "${heading}" source URL must be http or https`);
  }
  if (url.username || url.password) {
    fail(file, `story "${heading}" source URL cannot include credentials`);
  }
  if (!url.hostname.includes('.')) {
    fail(file, `story "${heading}" source URL needs a full host name`);
  }
  return { sourceLabel, sourceUrl };
}

function parseStories(sectionLines: string[], sectionName: string, file: string): Story[] {
  const chunks: string[][] = [];
  let current: string[] | null = null;

  for (const line of sectionLines) {
    if (line.startsWith('## ')) {
      fail(file, `unexpected extra heading inside "${sectionName}": ${line}`);
    }
    if (/^###\s+/.test(line)) {
      if (current) chunks.push(current);
      current = [line];
      continue;
    }
    if (!current) {
      if (line.trim() !== '') {
        fail(file, `unexpected text before the first story in "${sectionName}"`);
      }
      continue;
    }
    current.push(line);
  }
  if (current) chunks.push(current);
  if (chunks.length === 0) {
    fail(file, `"${sectionName}" needs at least one story`);
  }
  if (chunks.length > 12) {
    fail(file, `"${sectionName}" has ${chunks.length} stories; keep a section to 12 or fewer`);
  }

  return chunks.map((chunk) => {
    const headingMatch = /^###\s+(.+?)\s*$/.exec(chunk[0] ?? '');
    if (!headingMatch || !headingMatch[1].trim()) {
      fail(file, `a story in "${sectionName}" is missing its ### heading`);
    }
    const heading = headingMatch[1].trim();
    if (heading.length > 140) {
      fail(file, `story heading "${heading.slice(0, 40)}…" is longer than 140 characters`);
    }
    assertPlainText(heading, file, `story heading "${heading}"`);

    const content = chunk.slice(1);
    const nonEmptyIndexes = content
      .map((line, index) => ({ line: line.trim(), index }))
      .filter((entry) => entry.line !== '');
    if (nonEmptyIndexes.length < 2) {
      fail(file, `story "${heading}" needs a paragraph and a source link`);
    }
    const storyLines = [...nonEmptyIndexes];
    let alarm = false;
    if (storyLines[0]?.line === 'Alarm bells') {
      alarm = true;
      storyLines.shift();
    }
    if (storyLines.length < 2) {
      fail(file, `story "${heading}" needs a paragraph and a source link`);
    }
    const sourceEntry = storyLines[storyLines.length - 1];
    if (!sourceEntry) fail(file, `story "${heading}" is missing a source link`);
    const bodyEntries = storyLines.slice(0, -1);
    const firstBody = bodyEntries[0]?.index ?? 0;
    const lastBody = bodyEntries[bodyEntries.length - 1]?.index ?? 0;
    for (let index = firstBody; index <= lastBody; index += 1) {
      if ((content[index] ?? '').trim() === '') {
        fail(file, `story "${heading}" body must be a single paragraph`);
      }
    }
    const body = bodyEntries.map((entry) => entry.line).join(' ');
    if (body.length > 700) {
      fail(file, `story "${heading}" body is longer than 700 characters`);
    }
    assertPlainText(body, file, `story "${heading}"`);
    assertSentences(body, 2, 3, file, `story "${heading}"`);
    const source = parseSource(sourceEntry.line, file, heading);
    return { heading, body, alarm, ...source };
  });
}

function parseSections(body: string, file: string): { overview: string; good: Story[]; concerning: Story[] } {
  const normalized = body.replace(/\r\n/g, '\n').replace(/^\uFEFF/, '');
  const lines = normalized.split('\n');
  const goodAt = lines.findIndex((line) => line.trim() === `## ${GOOD_HEADING}`);
  const concernAt = lines.findIndex((line) => line.trim() === `## ${CONCERNING_HEADING}`);

  if (goodAt === -1) fail(file, `missing the heading "## ${GOOD_HEADING}"`);
  if (concernAt === -1) fail(file, `missing the heading "## ${CONCERNING_HEADING}"`);
  if (goodAt > concernAt) {
    fail(file, `"## ${GOOD_HEADING}" must come before "## ${CONCERNING_HEADING}"`);
  }

  const overviewLines = lines.slice(0, goodAt);
  const overviewText = overviewLines.join('\n').trim();
  if (!overviewText) fail(file, 'missing the opening overview paragraph');
  if (overviewText.split(/\n\s*\n/).length !== 1) {
    fail(file, 'the overview must be a single paragraph before "## The good news"');
  }
  const overview = overviewText.replace(/\s+/g, ' ').trim();
  if (overview.length > 500) fail(file, 'overview is longer than 500 characters');
  assertPlainText(overview, file, 'overview');
  assertSentences(overview, 1, 2, file, 'overview');

  const between = lines.slice(goodAt + 1, concernAt);
  const after = lines.slice(concernAt + 1);
  if (after.some((line) => /^##\s+/.test(line.trim()))) {
    fail(file, 'only two sections are allowed: "The good news" and "The concerning news"');
  }

  return {
    overview,
    good: parseStories(between, GOOD_HEADING, file),
    concerning: parseStories(after, CONCERNING_HEADING, file),
  };
}

export function parsePost(raw: string, file = 'content/posts/draft.md'): Post {
  const filename = path.basename(file);
  if (!/^\d{4}-\d{2}-\d{2}\.md$/.test(filename) && filename !== 'draft.md') {
    fail(file, 'filename must be YYYY-MM-DD.md');
  }
  let parsed: ReturnType<typeof matter>;
  try {
    parsed = matter(raw);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'could not read frontmatter';
    fail(file, message);
  }

  const data = parsed.data as Record<string, unknown>;
  const title = asSingleLine(data.title, file, 'title');
  if (title.length > 120) fail(file, 'title is longer than 120 characters');
  assertPlainText(title, file, 'title');

  const date = asIsoDate(data.date, file);
  assertRealDate(date, file);
  const slug = filename.replace(/\.md$/, '');
  if (slug !== 'draft' && slug !== date) {
    fail(file, `filename date ${slug} does not match frontmatter date ${date}`);
  }

  const summary = asSingleLine(data.summary, file, 'summary');
  if (summary.length > 400) fail(file, 'summary is longer than 400 characters');
  assertPlainText(summary, file, 'summary');
  assertSentences(summary, 1, 2, file, 'summary');

  const meter = parseMeter(data, file);
  const sections = parseSections(parsed.content, file);
  return {
    slug: slug === 'draft' ? date : slug,
    title,
    date,
    summary,
    ...meter,
    ...sections,
  };
}

function asScore(value: unknown, file: string, field: string): number {
  const numeric =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && /^-?\d+$/.test(value.trim())
        ? Number(value.trim())
        : Number.NaN;
  if (!Number.isInteger(numeric) || numeric < 0 || numeric > 100) {
    fail(file, `"${field}" must be an integer from 0 to 100`);
  }
  return numeric;
}

function parseMeter(
  data: Record<string, unknown>,
  file: string,
): { progressScore: number | null; riskScore: number | null; meterNote: string | null } {
  const hasProgress = Object.prototype.hasOwnProperty.call(data, 'progress_score');
  const hasRisk = Object.prototype.hasOwnProperty.call(data, 'risk_score');
  const hasNote = Object.prototype.hasOwnProperty.call(data, 'meter_note');
  if (!hasProgress && !hasRisk && !hasNote) {
    return { progressScore: null, riskScore: null, meterNote: null };
  }
  if (!hasProgress || !hasRisk || !hasNote) {
    fail(file, 'progress_score, risk_score, and meter_note must be set together');
  }
  const meterNote = asSingleLine(data.meter_note, file, 'meter_note');
  if (meterNote.length > 400) fail(file, 'meter_note is longer than 400 characters');
  assertPlainText(meterNote, file, 'meter_note');
  assertSentences(meterNote, 1, 1, file, 'meter_note');
  return {
    progressScore: asScore(data.progress_score, file, 'progress_score'),
    riskScore: asScore(data.risk_score, file, 'risk_score'),
    meterNote,
  };
}

export function alarmCount(post: Post): number {
  return [...post.good, ...post.concerning].filter((story) => story.alarm).length;
}

export function getPosts(): Post[] {
  const directory = postsDirectory();
  if (!fs.existsSync(directory)) {
    fail('content/posts', 'directory does not exist');
  }
  const files = fs
    .readdirSync(directory)
    .filter((name) => name.endsWith('.md') && !name.startsWith('_') && !name.startsWith('.'))
    .sort();

  const errors: string[] = [];
  const posts: Post[] = [];
  for (const name of files) {
    const file = path.join('content', 'posts', name);
    try {
      const raw = fs.readFileSync(path.join(directory, name), 'utf8');
      posts.push(parsePost(raw, file));
    } catch (error) {
      errors.push(error instanceof Error ? error.message : String(error));
    }
  }
  if (errors.length > 0) {
    throw new Error(`Cannot publish. Fix the post files:\n- ${errors.join('\n- ')}`);
  }

  const seen = new Set<string>();
  for (const post of posts) {
    if (seen.has(post.date)) {
      throw new Error(`Cannot publish. Two posts use the date ${post.date}.`);
    }
    seen.add(post.date);
  }

  return posts.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export function formatDate(iso: string, withWeekday = false): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return iso;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    weekday: withWeekday ? 'long' : undefined,
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function groupByYear(posts: Post[]): Array<{ year: string; posts: Post[] }> {
  const groups: Array<{ year: string; posts: Post[] }> = [];
  for (const post of posts) {
    const year = post.date.slice(0, 4);
    const current = groups[groups.length - 1];
    if (!current || current.year !== year) groups.push({ year, posts: [post] });
    else current.posts.push(post);
  }
  return groups;
}
