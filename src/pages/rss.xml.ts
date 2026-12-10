import rss from '@astrojs/rss';
import type { Story } from '../lib/posts';
import { getPosts } from '../lib/posts';
import { SITE_DESCRIPTION, SITE_NAME, postPath } from '../lib/site';

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function storiesHtml(title: string, stories: Story[]): string {
  const items = stories
    .map(
      (story) =>
        `<h3>${escapeHtml(story.heading)}</h3><p>${escapeHtml(story.body)}</p><p><a href="${escapeHtml(story.sourceUrl)}">${escapeHtml(story.sourceLabel)}</a></p>`,
    )
    .join('');
  return `<h2>${escapeHtml(title)}</h2>${items}`;
}

export function GET(context: { site: URL | string }) {
  const posts = getPosts();
  return rss({
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    site: context.site,
    customData: '<language>en-us</language>',
    items: posts.map((post) => ({
      title: post.title,
      pubDate: new Date(`${post.date}T12:00:00.000Z`),
      description: post.summary,
      link: new URL(postPath(post.slug), context.site).href,
      content: `<p>${escapeHtml(post.overview)}</p>${storiesHtml('The good news', post.good)}${storiesHtml('The concerning news', post.concerning)}`,
    })),
  });
}
