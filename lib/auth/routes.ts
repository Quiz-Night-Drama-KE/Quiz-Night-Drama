/** Pages anyone can open without signing in, including players joining a game. Everything else sends signed-out visitors to /login. */
const PUBLIC_PATHS = ["/login", "/signup", "/forgot-password", "/auth", "/join", "/play", "/api/play", "/privacy", "/terms", "/cookies"];
/** Files for crawlers and link previews, which never sign in. */
const CRAWLER_FILES = ["/robots.txt", "/sitemap.xml", "/llms.txt", "/opengraph-image"];

export function isPublicPath(pathname: string): boolean {
  // The landing page; exact match only, or every path would count as public.
  if (pathname === "/" || CRAWLER_FILES.includes(pathname)) {
    return true;
  }
  return PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

/** Where people land after signing in. */
export const HOME_PATH = "/nights";
