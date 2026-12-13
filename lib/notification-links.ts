export function clubAlertHref(rola?: string) {
  if (rola === "zawodnik") {
    return "/panel-zawodnika/klub";
  }

  if (rola === "rodzic") {
    return "/panel-rodzica/klub";
  }

  return "/powiadomienia";
}
