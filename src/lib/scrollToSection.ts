let pendingId: string | null = null;

/** Rola até a seção. Se ela ainda não carregou, guarda o pedido. */
export function scrollToSection(id: string) {
  const element = document.getElementById(id);
  pendingId = element ? null : id;
  element?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/** Atende o clique feito antes de as seções carregarem. */
export function flushPendingScroll() {
  if (pendingId) scrollToSection(pendingId);
}
