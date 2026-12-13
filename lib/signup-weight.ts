export function suggestedSignupWeight(
  profileWeight: string,
  past: { weight?: string | null; at: string }[]
) {
  const latest = [...past]
    .filter((item) => item.weight?.trim())
    .sort((a, b) => b.at.localeCompare(a.at))[0];

  return latest?.weight?.trim() || profileWeight.trim();
}
