export type ContactValues = {name: string; phone: string; reason: string};
export function contactError(key: keyof ContactValues, value: string): string | null {
  const text = value.trim();
  if (key === 'name') return text.length >= 3 && text.length <= 100 && text.split(/\s+/).length >= 2 ? null : 'Informe seu nome completo, com nome e sobrenome (até 100 caracteres).';
  if (key === 'phone') return /^\+?[\d\s()-]{10,25}$/.test(text) && /^\d{10,15}$/.test(text.replace(/\D/g, '')) ? null : 'Informe seu WhatsApp com DDD, usando de 10 a 15 números.';
  return text.length >= 5 && text.length <= 1000 ? null : 'Descreva o motivo do contato usando de 5 a 1.000 caracteres.';
}
export function contactWhatsAppUrl(values: ContactValues) {
  const message = `Olá! Gostaria de falar com a equipe da Academia da Capelania.\n\nNome completo: ${values.name.trim()}\nWhatsApp: ${values.phone.trim()}\nMotivo do contato: ${values.reason.trim()}`;
  return `https://wa.me/5521987342393?text=${encodeURIComponent(message)}`;
}
