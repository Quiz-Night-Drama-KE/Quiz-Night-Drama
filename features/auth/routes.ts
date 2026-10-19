/** Pages anyone can open without signing in, including players joining a game. Everything else sends signed-out visitors to /login. */
const PUBLIC_PATHS = ["/login", "/signup", "/forgot-password", "/auth", "/join", "/play", "/api/play", "/privacy", "/terms"];

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

/** Where people land after signing in. */
export const HOME_PATH = "/quizzes";
