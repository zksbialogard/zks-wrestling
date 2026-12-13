export function clubAlertHref(rola?: string) {
  if (rola === "zawodnik") {
    return "/panel-zawodnika/klub";
  }

  return "/panel-rodzica/klub";
}
