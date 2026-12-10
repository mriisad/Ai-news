import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { forecastFromIndex, readMeter, riskIndexFromScore, riskTrend } from '../src/lib/meter.ts';
import { alarmCount, countSentences, formatDate, getPosts, groupByYear, parsePost } from '../src/lib/posts.ts';

const samplePath = 'content/posts/2026-12-09.md';
const sample = fs.readFileSync(samplePath, 'utf8');

test('the sample edition parses and matches the README example', () => {
  const readme = fs.readFileSync('README.md', 'utf8');
  const match = readme.match(/```markdown\n([\s\S]*?)\n```/);
  assert.ok(match, 'README.md needs one markdown fence with a full example post');
  assert.equal(match[1].replace(/\s+$/, ''), sample.replace(/\s+$/, ''));

  const post = parsePost(sample, samplePath);
  assert.equal(post.slug, '2026-12-09');
  assert.equal(post.date, '2026-12-09');
  assert.equal(post.title, 'Sharper scientific tools, and a harder line on who controls AI');
  assert.equal(countSentences(post.summary), 2);
  assert.equal(countSentences(post.overview), 2);
  assert.equal(post.good.length, 3);
  assert.equal(post.concerning.length, 3);
  for (const story of [...post.good, ...post.concerning]) {
    const sentences = countSentences(story.body);
    assert.ok(sentences >= 2 && sentences <= 3, `${story.heading} has ${sentences} sentences`);
    assert.ok(story.sourceUrl.startsWith('https://'));
  }
  assert.equal(post.good[0]?.sourceLabel, 'MIT News');
  assert.equal(post.concerning[2]?.sourceLabel, 'KQED');
  assert.equal(post.progressScore, 68);
  assert.equal(post.riskScore, 61);
  assert.equal(post.meterNote?.startsWith('Sample reading:'), true);
  assert.equal(alarmCount(post), 0);
  for (const story of [...post.good, ...post.concerning]) {
    assert.equal(story.alarm, false);
  }
});

test('the risk meter reads sample scores and optional alarm bells', () => {
  const reading = readMeter(68, 61, 0);
  assert.equal(reading.riskIndex, 6);
  assert.equal(reading.forecast, 'Storm warning');
  assert.equal(reading.progress, 68);
  assert.equal(riskIndexFromScore(0), 1);
  assert.equal(riskIndexFromScore(4), 1);
  assert.equal(riskIndexFromScore(5), 1);
  assert.equal(riskIndexFromScore(100), 10);
  assert.equal(forecastFromIndex(1), 'Sunny');
  assert.equal(forecastFromIndex(2), 'Sunny');
  assert.equal(forecastFromIndex(3), 'Partly cloudy');
  assert.equal(forecastFromIndex(4), 'Partly cloudy');
  assert.equal(forecastFromIndex(5), 'Storm warning');
  assert.equal(forecastFromIndex(7), 'Storm warning');
  assert.equal(forecastFromIndex(8), 'Severe');
  assert.equal(forecastFromIndex(10), 'Severe');
  assert.equal(readMeter(100, 0).forecast, 'Sunny');
  assert.equal(readMeter(0, 100).forecast, 'Severe');
  assert.deepEqual(riskTrend(getPosts()), [null, null, null, null, null, null, 6]);

  const alarmed = parsePost(
    sample.replace(
      '### Jail time, inspectors, and a proposed ban on runaway models\n\n',
      '### Jail time, inspectors, and a proposed ban on runaway models\n\nAlarm bells\n\n',
    ),
    samplePath,
  );
  assert.equal(alarmed.concerning[0]?.alarm, true);
  assert.equal(alarmCount(alarmed), 1);
  assert.equal(alarmed.concerning[0]?.body.startsWith('Senator Elizabeth Warren'), true);

  assert.throws(
    () => parsePost(sample.replace('progress_score: 68\n', ''), samplePath),
    /must be set together/,
  );
  assert.throws(
    () => parsePost(sample.replace('progress_score: 68', 'progress_score: 101'), samplePath),
    /integer from 0 to 100/,
  );
});

test('getPosts returns the sample edition newest first', () => {
  const posts = getPosts();
  assert.equal(posts[0]?.slug, '2026-12-09');
  assert.deepEqual(groupByYear(posts), [{ year: '2026', posts }]);
  assert.equal(formatDate('2026-12-09'), 'December 9, 2026');
  assert.equal(formatDate('2026-12-09', true), 'Wednesday, December 9, 2026');
});

test('sentence counting ignores decimals and requires a finished sentence', () => {
  assert.equal(countSentences('It improved by 3.5 times.'), 1);
  assert.equal(countSentences('Hello. World again.'), 2);
  assert.equal(countSentences('No ending'), 0);
});

test('an unquoted YAML date still matches the filename', () => {
  const raw = sample.replace('date: "2026-12-09"', 'date: 2026-12-09');
  const post = parsePost(raw, samplePath);
  assert.equal(post.date, '2026-12-09');
});

test('invalid posts name the file and the problem', () => {
  const cases: Array<[string, string]> = [
    [sample.replace('## The good news', '## Good things'), 'missing the heading'],
    [sample.replace('## The concerning news\n', ''), 'missing the heading'],
    [sample.replace('## The good news', '## PLACEHOLDER').replace('## The concerning news', '## The good news').replace('## PLACEHOLDER', '## The concerning news'), 'must come before'],
    [sample.replace('[MIT News](https://news.mit.edu/2026/better-way-to-identify-unknown-molecules-1209)\n', ''), 'source link'],
    [`---\ntitle: "Hello"\ndate: "2026-12-09"\nsummary: "A fine day."\n---\n\nThis is the overview.\n\n## The good news\n\n### One\n\nToo short.\n\n[Example](https://example.com/story)\n\n## The concerning news\n\n### Two\n\nAlso too short.\n\n[Example](https://example.com/other)\n`, '2 or 3 sentences'],
    [`---\ntitle: "Hello <b>there</b>"\ndate: "2026-12-09"\nsummary: "A fine day."\n---\n\n${sample.split('---').slice(2).join('---')}`, 'cannot contain HTML'],
  ];

  const dated = `---\ntitle: "Hello"\ndate: "2026-12-10"\nsummary: "A fine day."\n---\n\nOverview only for the date check, which fails first.\n`;
  assert.throws(() => parsePost(dated, samplePath), /does not match frontmatter date/);
  assert.throws(() => parsePost(sample, 'content/posts/notes.md'), /filename must be YYYY-MM-DD.md/);
  assert.throws(() => parsePost(sample.replace('date: "2026-12-09"', 'date: "2026-02-31"'), 'content/posts/2026-02-31.md'), /not a real calendar date/);

  for (const [raw, expected] of cases) {
    if (!expected) continue;
    assert.throws(() => parsePost(raw, 'content/posts/2026-12-09.md'), new RegExp(expected));
  }
});
