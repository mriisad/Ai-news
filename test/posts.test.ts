import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { forecastFromIndex, readMeter, riskIndexFromScore, riskTrend } from '../src/lib/meter.ts';
import { alarmCount, countSentences, formatDate, getPosts, groupByYear, parsePost } from '../src/lib/posts.ts';

const editionPath = 'content/posts/2026-12-09.md';

const fixture = `---
title: "Hello"
date: "2026-12-09"
summary: "A fine day. A second sentence."
progress_score: 68
risk_score: 61
meter_note: "One sentence explains the reading."
---

This is the overview.

## The good news

### One

Two sentences live here. This is the second.

[Example](https://example.com/story)

## The concerning news

### Two

Also two sentences. This is the second.

[Example](https://example.com/other)
`;

test('published editions match the format', () => {
  const posts = getPosts();
  assert.ok(posts.length >= 1);
  for (let index = 1; index < posts.length; index += 1) {
    assert.ok(posts[index - 1].date > posts[index].date);
  }

  for (const post of posts) {
    assert.equal(post.slug, post.date);
    assert.match(post.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(post.title.length >= 1 && post.title.length <= 120);
    assert.ok(!post.title.includes('<') && !post.title.includes('>'));
    assert.ok(countSentences(post.summary) >= 1 && countSentences(post.summary) <= 2);
    assert.ok(post.summary.length <= 400);
    assert.ok(countSentences(post.overview) >= 1 && countSentences(post.overview) <= 2);
    assert.ok(post.overview.length <= 500);
    assert.ok(post.good.length >= 1 && post.good.length <= 12);
    assert.ok(post.concerning.length >= 1 && post.concerning.length <= 12);

    const meterFields = [post.progressScore, post.riskScore, post.meterNote].filter((value) => value != null);
    assert.ok(meterFields.length === 0 || meterFields.length === 3);
    if (post.meterNote != null && post.progressScore != null && post.riskScore != null) {
      assert.equal(countSentences(post.meterNote), 1);
      assert.ok(post.meterNote.length <= 400);
      assert.ok(post.progressScore >= 0 && post.progressScore <= 100);
      assert.ok(post.riskScore >= 0 && post.riskScore <= 100);
    }

    for (const story of [...post.good, ...post.concerning]) {
      const sentences = countSentences(story.body);
      assert.ok(sentences >= 2 && sentences <= 3, `${post.slug} "${story.heading}" has ${sentences} sentences`);
      assert.ok(story.body.length <= 700);
      assert.ok(story.heading.length <= 140);
      assert.ok(story.sourceUrl.startsWith('https://') || story.sourceUrl.startsWith('http://'));
      assert.ok(story.sourceLabel.length >= 1 && story.sourceLabel.length <= 80);
      assert.equal(typeof story.alarm, 'boolean');
      assert.equal(/\bAlarm bells\b/.test(story.body), false);
    }
  }

  const edition = posts.find((post) => post.slug === '2026-12-09');
  assert.ok(edition);
  assert.equal(edition.title, 'AI news for Tuesday, December 8');
  assert.equal(edition.date, '2026-12-09');
  assert.equal(edition.progressScore, 62);
  assert.equal(edition.riskScore, 71);
  assert.equal(countSentences(edition.summary), 2);
  assert.equal(countSentences(edition.overview), 2);
  assert.equal(edition.good.length, 3);
  assert.equal(edition.concerning.length, 6);
  assert.equal(alarmCount(edition), 2);
  assert.equal(edition.good.every((story) => story.alarm === false), true);
  assert.equal(edition.meterNote?.toLowerCase().includes('sample'), false);

  const readme = fs.readFileSync('README.md', 'utf8');
  const match = readme.match(/```markdown\n([\s\S]*?)\n```/);
  assert.ok(match, 'README.md needs one markdown fence with a full example post');
  const exampleDate = match[1].match(/date:\s*"(\d{4}-\d{2}-\d{2})"/)?.[1];
  assert.ok(exampleDate);
  const example = parsePost(match[1], `content/posts/${exampleDate}.md`);
  assert.equal(example.date, exampleDate);
  assert.ok(example.good.length >= 1 && example.concerning.length >= 1);
  assert.ok(example.concerning.some((story) => story.alarm));
});

test('the risk meter derives the forecast from risk_score and keeps alarm bells optional', () => {
  assert.equal(riskIndexFromScore(0), 1);
  assert.equal(riskIndexFromScore(4), 1);
  assert.equal(riskIndexFromScore(5), 1);
  assert.equal(riskIndexFromScore(61), 6);
  assert.equal(riskIndexFromScore(71), 7);
  assert.equal(riskIndexFromScore(100), 10);
  assert.equal(forecastFromIndex(1), 'Sunny');
  assert.equal(forecastFromIndex(2), 'Sunny');
  assert.equal(forecastFromIndex(3), 'Partly cloudy');
  assert.equal(forecastFromIndex(4), 'Partly cloudy');
  assert.equal(forecastFromIndex(5), 'Storm warning');
  assert.equal(forecastFromIndex(7), 'Storm warning');
  assert.equal(forecastFromIndex(8), 'Severe');
  assert.equal(forecastFromIndex(10), 'Severe');

  const reading = readMeter(62, 71, 2);
  assert.equal(reading.riskIndex, 7);
  assert.equal(reading.forecast, 'Storm warning');
  assert.equal(reading.progress, 62);
  assert.equal(reading.alarmCount, 2);
  assert.equal(readMeter(100, 0).forecast, 'Sunny');
  assert.equal(readMeter(0, 100).forecast, 'Severe');

  assert.deepEqual(riskTrend([]), [null, null, null, null, null, null, null]);
  assert.deepEqual(riskTrend([{ date: '2026-12-09', progressScore: 62, riskScore: 71 }]), [
    null,
    null,
    null,
    null,
    null,
    null,
    7,
  ]);
  assert.deepEqual(
    riskTrend([
      { date: '2026-12-01', progressScore: 1, riskScore: 0 },
      { date: '2026-12-02', progressScore: 1, riskScore: 25 },
      { date: '2026-12-03', progressScore: 1, riskScore: 35 },
      { date: '2026-12-04', progressScore: 1, riskScore: 45 },
      { date: '2026-12-05', progressScore: 1, riskScore: 55 },
      { date: '2026-12-06', progressScore: 1, riskScore: 75 },
      { date: '2026-12-07', progressScore: 1, riskScore: 85 },
      { date: '2026-12-08', progressScore: 1, riskScore: 100 },
    ]),
    [3, 4, 5, 6, 8, 9, 10],
  );
  assert.deepEqual(
    riskTrend(
      [
        { date: '2026-12-08', progressScore: 10, riskScore: 20 },
        { date: '2026-12-09', progressScore: 62, riskScore: 71 },
      ],
      '2026-12-08',
    ),
    [null, null, null, null, null, null, 2],
  );

  const posts = getPosts();
  const trend = riskTrend(posts);
  assert.equal(trend.length, 7);
  const newest = posts[0];
  assert.ok(newest);
  const expected =
    newest.progressScore == null || newest.riskScore == null
      ? null
      : riskIndexFromScore(newest.riskScore);
  assert.equal(trend.at(-1), expected);

  const alarmed = parsePost(
    fixture.replace('### Two\n\nAlso two sentences.', '### Two\n\nAlarm bells\nAlso two sentences.'),
    editionPath,
  );
  assert.equal(alarmed.concerning[0]?.alarm, true);
  assert.equal(alarmed.concerning[0]?.body.startsWith('Also two sentences.'), true);
  assert.equal(alarmCount(alarmed), 1);

  assert.throws(
    () => parsePost(fixture.replace('progress_score: 68\n', ''), editionPath),
    /must be set together/,
  );
  assert.throws(
    () => parsePost(fixture.replace('progress_score: 68', 'progress_score: 101'), editionPath),
    /integer from 0 to 100/,
  );
});

test('getPosts returns editions newest first', () => {
  const posts = getPosts();
  assert.ok(posts.some((post) => post.slug === '2026-12-09'));
  for (let index = 1; index < posts.length; index += 1) {
    assert.ok(posts[index - 1].date > posts[index].date);
  }
  const groups = groupByYear(posts);
  assert.deepEqual(
    groups.flatMap((group) => group.posts.map((post) => post.slug)),
    posts.map((post) => post.slug),
  );
  for (const group of groups) {
    assert.ok(group.posts.every((post) => post.date.startsWith(group.year)));
  }
  assert.equal(formatDate('2026-12-09'), 'December 9, 2026');
  assert.equal(formatDate('2026-12-09', true), 'Wednesday, December 9, 2026');
});

test('sentence counting ignores decimals and requires a finished sentence', () => {
  assert.equal(countSentences('It improved by 3.5 times.'), 1);
  assert.equal(countSentences('Hello. World again.'), 2);
  assert.equal(countSentences('No ending'), 0);
});

test('an unquoted YAML date still matches the filename', () => {
  const raw = fixture.replace('date: "2026-12-09"', 'date: 2026-12-09');
  const post = parsePost(raw, editionPath);
  assert.equal(post.date, '2026-12-09');
});

test('invalid posts name the file and the problem', () => {
  const cases: Array<[string, string]> = [
    [fixture.replace('## The good news', '## Good things'), 'missing the heading'],
    [fixture.replace('## The concerning news\n', ''), 'missing the heading'],
    [fixture.replace('## The good news', '## PLACEHOLDER').replace('## The concerning news', '## The good news').replace('## PLACEHOLDER', '## The concerning news'), 'must come before'],
    [fixture.replace('[Example](https://example.com/story)\n', ''), 'source link'],
    [`---\ntitle: "Hello"\ndate: "2026-12-09"\nsummary: "A fine day."\n---\n\nThis is the overview.\n\n## The good news\n\n### One\n\nToo short.\n\n[Example](https://example.com/story)\n\n## The concerning news\n\n### Two\n\nAlso too short.\n\n[Example](https://example.com/other)\n`, '2 or 3 sentences'],
    [`---\ntitle: "Hello <b>there</b>"\ndate: "2026-12-09"\nsummary: "A fine day."\n---\n\n${fixture.split('---').slice(2).join('---')}`, 'cannot contain HTML'],
  ];

  const dated = `---\ntitle: "Hello"\ndate: "2026-12-10"\nsummary: "A fine day."\n---\n\nOverview only for the date check, which fails first.\n`;
  assert.throws(() => parsePost(dated, editionPath), /does not match frontmatter date/);
  assert.throws(() => parsePost(fixture, 'content/posts/notes.md'), /filename must be YYYY-MM-DD.md/);
  assert.throws(() => parsePost(fixture.replace('date: "2026-12-09"', 'date: "2026-02-31"'), 'content/posts/2026-02-31.md'), /not a real calendar date/);

  for (const [raw, expected] of cases) {
    assert.throws(() => parsePost(raw, editionPath), new RegExp(expected));
  }
});
