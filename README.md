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

An edition dated `D` should cover AI news from the previous calendar day. The checked-in edition `2026-12-09` is the exception: every story is taken from reporting published on 9 December 2026, because that was the day that could be verified when the site was created. Do not invent news, and do not present an unverified claim as fact. Open the source before you link it.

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

These three frontmatter fields are optional, and they travel together. Leave all of them out to publish an edition with no meter. The December 9 numbers are sample values, not a measurement.

| Field | Rule |
| --- | --- |
| `progress_score` | Integer from 0 to 100. How strong the day's good news is |
| `risk_score` | Integer from 0 to 100. How serious the concerning news is, including insiders who leave a lab and sound the alarm |
| `meter_note` | One sentence, shown as "Why today's reading" |

To mark an insider-warning story, put `Alarm bells` on its own line between the `###` heading and the paragraph. Use it when a CEO, researcher, or employee leaves an AI lab and sounds the alarm. Count that story in `risk_score`. The line is not part of the paragraph.

```markdown
---
title: "Sharper scientific tools, and a harder line on who controls AI"
date: "2026-12-09"
summary: "December 9 brought sharper scientific tools, from a model that identifies unknown molecules to methods that shrink large neural networks. It also brought US and European proposals to limit self-policing, algorithmic firing, and layoffs that never mention AI."
progress_score: 68
risk_score: 61
meter_note: "Sample reading: a risk score of 61 is a storm warning on the index, even though the day's research still outruns those warnings."
---

The day's research made two practical promises: name the chemicals instruments cannot, and run strong models on hardware that is small and cheap. Alongside that progress, lawmakers moved to treat unsafe models, automated firing, and silent AI layoffs as problems for people and the economy, not only for companies.

## The good news

### A model that names unknown molecules

MIT researchers published ICEBERG 2.0, a deep-learning model that predicts how an unknown molecule would break apart in a mass spectrometer and then ranks the most likely chemical structures. In tests it placed the right molecule among its top 10 guesses with up to 92 percent accuracy, and it was 15 percent better at naming the structure on the first try than the earlier version. Reported in Nature Methods, it was demonstrated on depression biomarkers and on a previously unknown chemical that forms when a pesticide breaks down in water.

[MIT News](https://news.mit.edu/2026/better-way-to-identify-unknown-molecules-1209)

### Smaller models that keep up with large ones

Network of Theseus, from an MIT-led team, transfers what a large neural network has learned into a smaller design that needs less memory and power. Tested networks gained about 22 percent compared with replacing layers at random, and the smaller models matched transformers and convolutional networks. The guide model does not have to be trained on the final task, which could cut the cost of putting capable models on medical devices and other small hardware.

[MIT News](https://news.mit.edu/2026/designing-deep-learning-models-require-less-memory-power-when-deployed-1209)

### A faster diffusion language model

NVIDIA researchers described DiLaDiff, a diffusion language model that learns a compact latent space so it can keep track of relationships between the words it generates. They report that, even before distillation, it beat a masked-diffusion baseline and sped up inference, and that distillation makes the extra step cheap relative to decoding. The work is dated December 9 and is listed as a NeurIPS 2026 paper.

[NVIDIA Research](https://research.nvidia.com/publication/2026-12_diladiff-distilled-latent-augmented-diffusion-language-modeling)

## The concerning news

### Jail time, inspectors, and a proposed ban on runaway models

Senator Elizabeth Warren said executives who set loose AI that puts people at risk should face serious consequences, including jail if someone gets hurt. At the Council on Foreign Relations she proposed blocking self-improving frontier models, requiring standards for training and disclosure, and placing government inspectors inside AI companies. She pointed to Nvidia chief Jensen Huang's testimony and said he could not explain how advanced American chips reached China, calling that a reason firms should not police themselves.

[The Guardian](https://www.theguardian.com/us-news/2026/dec/09/elizabeth-warren-ai-executives-jail-time)

### Algorithms would no longer get to fire people

Euronews reported a leaked draft of the European Commission's Quality Jobs Act, expected on December 15, that would stop an algorithm from firing a worker. A human would have to make any decision to end a contract, and the draft would also ban systems that infer a worker's emotions or political views, or that read brain data to judge them. The text is not law yet, but it treats automated management as a direct risk to jobs and private life.

[Euronews](https://www.euronews.com/2026/12/09/youre-fired-eu-moves-to-ban-algorithmic-sacking)

### A layoff notice that companies may leave blank

On January 1, California's SB 951 starts requiring larger employers to say when a mass layoff is caused in whole or in substantial part by AI or automation, and to name the jobs and the technology. The rule skips companies with fewer than 75 workers, and because substantial part is undefined, a firm that leaves the AI box unchecked may be difficult to challenge. New York asked a similar question in 2025, and of the more than 160 companies that filed layoff notices that year, not one said AI was the reason.

[KQED](https://www.kqed.org/news/12113123/california-will-soon-require-employers-to-state-it-plainly-when-ai-replaces-workers)
```

The forecast label and the 1–10 risk index come from `risk_score` only. `progress_score` is the progress bar and does not change the label or the index.

Index = `min(10, max(1, round(risk_score / 10)))`. Scores of 0–4 round to 0 and are shown as 1. A score of 100 is 10. December 9’s risk score of 61 is index 6.

| Index | Forecast |
| --- | --- |
| 1–2 | Sunny |
| 3–4 | Partly cloudy |
| 5–7 | Storm warning |
| 8–10 | Severe |

The sparkline plots that index for up to seven editions. Days without a post stay empty.

### Full example

This is the whole file `content/posts/2026-12-09.md`. Copy it and replace the text. A test fails if this example and that file drift apart.

```markdown
---
title: "Sharper scientific tools, and a harder line on who controls AI"
date: "2026-12-09"
summary: "December 9 brought sharper scientific tools, from a model that identifies unknown molecules to methods that shrink large neural networks. It also brought US and European proposals to limit self-policing, algorithmic firing, and layoffs that never mention AI."
progress_score: 68
risk_score: 61
meter_note: "Sample reading: a risk score of 61 is a storm warning on the index, even though the day's research still outruns those warnings."
---

The day's research made two practical promises: name the chemicals instruments cannot, and run strong models on hardware that is small and cheap. Alongside that progress, lawmakers moved to treat unsafe models, automated firing, and silent AI layoffs as problems for people and the economy, not only for companies.

## The good news

### A model that names unknown molecules

MIT researchers published ICEBERG 2.0, a deep-learning model that predicts how an unknown molecule would break apart in a mass spectrometer and then ranks the most likely chemical structures. In tests it placed the right molecule among its top 10 guesses with up to 92 percent accuracy, and it was 15 percent better at naming the structure on the first try than the earlier version. Reported in Nature Methods, it was demonstrated on depression biomarkers and on a previously unknown chemical that forms when a pesticide breaks down in water.

[MIT News](https://news.mit.edu/2026/better-way-to-identify-unknown-molecules-1209)

### Smaller models that keep up with large ones

Network of Theseus, from an MIT-led team, transfers what a large neural network has learned into a smaller design that needs less memory and power. Tested networks gained about 22 percent compared with replacing layers at random, and the smaller models matched transformers and convolutional networks. The guide model does not have to be trained on the final task, which could cut the cost of putting capable models on medical devices and other small hardware.

[MIT News](https://news.mit.edu/2026/designing-deep-learning-models-require-less-memory-power-when-deployed-1209)

### A faster diffusion language model

NVIDIA researchers described DiLaDiff, a diffusion language model that learns a compact latent space so it can keep track of relationships between the words it generates. They report that, even before distillation, it beat a masked-diffusion baseline and sped up inference, and that distillation makes the extra step cheap relative to decoding. The work is dated December 9 and is listed as a NeurIPS 2026 paper.

[NVIDIA Research](https://research.nvidia.com/publication/2026-12_diladiff-distilled-latent-augmented-diffusion-language-modeling)

## The concerning news

### Jail time, inspectors, and a proposed ban on runaway models

Senator Elizabeth Warren said executives who set loose AI that puts people at risk should face serious consequences, including jail if someone gets hurt. At the Council on Foreign Relations she proposed blocking self-improving frontier models, requiring standards for training and disclosure, and placing government inspectors inside AI companies. She pointed to Nvidia chief Jensen Huang's testimony and said he could not explain how advanced American chips reached China, calling that a reason firms should not police themselves.

[The Guardian](https://www.theguardian.com/us-news/2026/dec/09/elizabeth-warren-ai-executives-jail-time)

### Algorithms would no longer get to fire people

Euronews reported a leaked draft of the European Commission's Quality Jobs Act, expected on December 15, that would stop an algorithm from firing a worker. A human would have to make any decision to end a contract, and the draft would also ban systems that infer a worker's emotions or political views, or that read brain data to judge them. The text is not law yet, but it treats automated management as a direct risk to jobs and private life.

[Euronews](https://www.euronews.com/2026/12/09/youre-fired-eu-moves-to-ban-algorithmic-sacking)

### A layoff notice that companies may leave blank

On January 1, California's SB 951 starts requiring larger employers to say when a mass layoff is caused in whole or in substantial part by AI or automation, and to name the jobs and the technology. The rule skips companies with fewer than 75 workers, and because substantial part is undefined, a firm that leaves the AI box unchecked may be difficult to challenge. New York asked a similar question in 2025, and of the more than 160 companies that filed layoff notices that year, not one said AI was the reason.

[KQED](https://www.kqed.org/news/12113123/california-will-soon-require-employers-to-state-it-plainly-when-ai-replaces-workers)
```

## Local development

```bash
npm install
npm test
npm run dev
```

The dev server runs at <http://localhost:4321>. `npm run build` writes the static site to `dist/`. `npm run preview` serves that build.

## Deploy on Vercel

Import this repository. Vercel detects Astro. Leave the framework defaults: install with `npm install`, build with `npm run build` or `astro build`, and publish the `dist` directory. There is no `vercel.json` and no adapter, because the site is fully static.

Canonical, RSS, and sitemap URLs use, in order:

1. The `SITE` environment variable, if you set it (`https://your-domain.example`, no trailing slash)
2. Vercel’s production domain (`VERCEL_PROJECT_PRODUCTION_URL`)
3. `http://localhost:4321` when neither is set

Set `SITE` when the public domain should not follow the Vercel project domain.

## Fonts

Pages use Syne and Space Grotesk from Fontsource (SIL Open Font License). Social card images are drawn with Liberation fonts, also under the SIL Open Font License. See `assets/fonts/LICENSE-liberation.txt`.
