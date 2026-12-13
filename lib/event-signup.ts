export function eventBackHref(rola?: string) {
  if (rola === "rodzic") {
    return "/panel-rodzica/plan";
  }

  if (rola === "zawodnik") {
    return "/panel-zawodnika/plan";
  }

  if (rola === "admin" || rola === "moderator" || rola === "trener") {
    return "/admin/plan";
  }

  return "/kalendarz-imprez";
}

export function registrationBulkMessage(successCount: number) {
  if (successCount <= 0) {
    return "Wybrane dzieci są już zgłoszone.";
  }

  if (successCount === 1) {
    return "Zgłoszono 1 dziecko na zawody.";
  }

  return `Zgłoszono ${successCount} dzieci na zawody.`;
}
