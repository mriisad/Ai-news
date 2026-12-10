# AI Daily: The Good and the Concerning

A fast, static daily digest of AI news. Each edition has two sections: the good news, and the concerning news. The site is an [Astro](https://astro.build) project and deploys on Vercel with no extra configuration.

The name in the header is shortened to **AI Daily**, with the subtitle “The Good and the Concerning.” The full name stays the document title, the RSS title, and the social cards.

## Pages

- `/` lists editions, newest first, with the date, title, and summary
- `/posts/YYYY-MM-DD` is one edition
- `/archive` lists every edition by year
- `/about` explains the digest
- `/rss.xml` is the feed
- `/sitemap-index.xml` is the sitemap

## Add a post

Publishing a day is one new file. No database and no CMS.

1. Add `content/posts/YYYY-MM-DD.md`. The filename is the edition date.
2. Follow the format below. `npm test` and `npm run build` both refuse a file that does not match.
3. Push to `main`. On Vercel, that rebuilds and publishes the edition.

Files in `content/posts` whose names start with `_` are drafts. They are ignored.

An edition dated `D` should cover AI news from the previous calendar day. Do not invent news, and do not present an unverified claim as fact. Open the source before you link it.

### File format

The file is UTF-8 Markdown with YAML frontmatter. `title`, `date`, and `summary` are required. Quote all three.

| Field | Rule |
| --- | --- |
| `title` | One line, 1–120 characters, no HTML |
| `date` | `YYYY-MM-DD`, a real calendar date, identical to the filename |
| `summary` | One or two sentences, at most 400 characters. Used on the home page, the archive, and in RSS |
| Overview | The first paragraph, before any heading. One or two sentences, at most 500 characters. This is the opening of the edition |
| Sections | Exactly two, in this order: `## The good news`, then `## The concerning news` |
| Stories | At least one in each section, and no more than 12. A story is a `###` heading, one paragraph of two or three sentences (at most 700 characters), and a source link on its own line |

The headings must match character for character, including capitalization. Do not add another section, a third paragraph, or HTML.

The source line is `[Publication name](https://example.com/story)`. The label is 1–80 characters. The URL is `http` or `https`, with a real host and no username or password.

End `summary`, the overview, and every story paragraph with `.`, `?`, or `!`. Write `US`, not `U.S.`. The build counts sentences by periods, and an abbreviation can be counted as an extra sentence.

The good news is progress, breakthroughs, achievements, and real benefits. The concerning news is negative developments and how they might affect humanity or the economy. The site adds those descriptions; do not repeat them in the file.

### AI Risk Meter

These three frontmatter fields are optional, and they travel together. Leave all of them out to publish an edition with no meter.

| Field | Rule |
| --- | --- |
| `progress_score` | Integer from 0 to 100. How strong the day's good news is |
| `risk_score` | Integer from 0 to 100. How serious the concerning news is, including insiders who leave a lab and sound the alarm |
| `meter_note` | One sentence, shown as "Why today's reading" |

To mark an insider-warning story, put `Alarm bells` on its own line between the `###` heading and the paragraph. Use it when a CEO, researcher, or employee leaves an AI lab and sounds the alarm. Count that story in `risk_score`. The line is not part of the paragraph.

```markdown
---
title: "Format example"
date: "2026-01-01"
summary: "One or two sentences for the home page and the feed. This second sentence is optional."
progress_score: 40
risk_score: 55
meter_note: "One sentence explaining why the reading looks the way it does."
---

One or two sentences that open the edition, before either section heading.

## The good news

### A short heading

Two or three sentences of good news. This is the second sentence.

[Publication](https://example.com/story)

## The concerning news

### Another short heading

Alarm bells
Two or three sentences of concerning news. This is the second sentence.

[Publication](https://example.com/other)
```

The minutes-to-midnight clock uses both scores. An even day, where they are equal, is 90 seconds to midnight. Each point of progress above risk moves the hand four seconds farther from midnight. Each point of risk above progress moves it four seconds closer. The hand never goes inside 15 seconds or beyond 10 minutes (600 seconds).

`seconds = clamp(round(90 + (progress_score - risk_score) * 4), 15, 600)`

`progress_score` is also the progress bar. `risk_score` is the risk bar. Neither bar changes the other's fill.

## Local development

```bash
npm install
npm test
npm run dev
```

The dev server runs at <http://localhost:4321>. `npm run build` writes the static site to `dist/`. `npm run preview` serves that build.

## Deploy on Vercel

Import this repository. Vercel detects Astro. Leave the framework defaults: install with `npm install`, build with `npm run build` or `astro build`, and publish the `dist` directory. There is no adapter, because the site is fully static. `vercel.json` turns on clean URLs and turns off trailing slashes, so `/about`, `/archive`, and `/posts/YYYY-MM-DD` match the links, the canonical URLs, and the RSS items. The build writes each of those routes as `index.html` inside a directory.

Canonical, RSS, and sitemap URLs use, in order:

1. The `SITE` environment variable, if you set it (`https://your-domain.example`, no trailing slash)
2. Vercel’s production domain (`VERCEL_PROJECT_PRODUCTION_URL`)
3. `http://localhost:4321` when neither is set

Set `SITE` when the public domain should not follow the Vercel project domain.

## Fonts

Pages use Syne and Space Grotesk from Fontsource (SIL Open Font License). Social card images are drawn with Liberation fonts, also under the SIL Open Font License. See `assets/fonts/LICENSE-liberation.txt`.
