export type ClickLike = Pick<MouseEvent, "button" | "metaKey" | "ctrlKey" | "shiftKey" | "altKey" | "defaultPrevented">

/**
 * The in-app address a link click would go to, or null when the click should be left alone:
 * modifier or middle clicks, new tabs, downloads, other sites (beforeunload covers those), same-page hash links,
 * links to the page you're on, and links marked `data-unsaved-changes-ignore`.
 */
export function interceptedHref(event: ClickLike, anchor: HTMLAnchorElement | null, current: Pick<Location, "href" | "origin" | "pathname" | "search">): string | null {
  if (!anchor || event.defaultPrevented || event.button !== 0) return null
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null
  if (anchor.hasAttribute("download") || anchor.closest("[data-unsaved-changes-ignore]")) return null
  const target = anchor.getAttribute("target")
  if (target && target !== "_self") return null
  const raw = anchor.getAttribute("href")
  if (raw === null || raw === "" || raw.startsWith("#")) return null
  let url: URL
  try {
    url = new URL(raw, current.href)
  } catch {
    return null
  }
  if (url.origin !== current.origin || !/^https?:$/.test(url.protocol)) return null
  if (url.pathname === current.pathname && url.search === current.search) return null
  return `${url.pathname}${url.search}${url.hash}`
}
