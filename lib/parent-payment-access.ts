export function canAccessParentPayments(rola?: string) {
  return rola === "rodzic";
}

export function parentPaymentAccessError(rola?: string) {
  if (canAccessParentPayments(rola)) {
    return null;
  }

  return "Opłaty są dostępne tylko dla rodziców.";
}
