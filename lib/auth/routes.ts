const PUBLIC_PATHS = ["/login", "/signup", "/forgot-password", "/auth", "/join", "/play", "/api/play", "/privacy", "/terms", "/cookies"];
const CRAWLER_FILES = ["/robots.txt", "/sitemap.xml", "/llms.txt", "/opengraph-image"];

export function isPublicPath(pathname: string): boolean {
  if (pathname === "/" || CRAWLER_FILES.includes(pathname)) {
    return true;
  }
  return PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

export const HOME_PATH = "/nights";
