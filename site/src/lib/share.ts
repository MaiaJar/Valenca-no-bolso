/** WhatsApp share links (wa.me): no script, no tracking, the person picks who gets it. */
export function whatsappUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
