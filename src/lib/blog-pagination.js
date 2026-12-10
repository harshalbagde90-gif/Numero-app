export const BLOG_PAGE_SIZE = 10;

export function blogPagePath(page) {
  return page === 1 ? '/blog' : `/blog/page/${page}`;
}

export function blogPageCount(postCount) {
  return Math.max(1, Math.ceil(postCount / BLOG_PAGE_SIZE));
}

export function blogPageItems(posts, page) {
  const start = (page - 1) * BLOG_PAGE_SIZE;
  return posts.slice(start, start + BLOG_PAGE_SIZE);
}
