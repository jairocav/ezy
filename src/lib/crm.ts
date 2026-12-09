/** Shared input rules: no credentials or private contact data. */
export const INTERESTS = [
  "Conhecer a capelania",
  "Atuar como voluntário",
  "Aprofundar minha formação",
] as const;
export const EXPERIENCES = [
  "Ainda não tenho experiência",
  "Tenho alguma experiência",
  "Já atuo em capelania",
] as const;
export const AREAS = [
  "Hospitalar",
  "Escolar",
  "Empresarial",
  "Atípica",
  "Urbana",
  "Assistencial",
  "Veterinária",
  "Prisional",
  "Militar",
  "Esportiva",
  "Comunitária",
  "Ainda estou descobrindo",
] as const;
export const STAGES = [
  "Novo interesse",
  "Membro da comunidade",
  "Em atendimento",
  "Aguardando matrícula",
  "Matriculado",
  "Sem interesse",
] as const;
export const DEFAULT_INVITE =
  "Olá, [nome]!\n\nEspero que o e-book ajude você a dar novos passos no cuidado com o próximo.\n\nQue tal conhecer a comunidade Capelania Saúde da Alma? É um espaço para se conectar com pessoas que compartilham esse propósito e conhecer nossas oportunidades de formação.\n\nConheça a comunidade: [link]\n\nSerá um prazer caminhar com você!\nEquipe Capelania Saúde da Alma";
export type CaptureValues = {
  name: string;
  email: string;
  phone: string;
  interest: string;
  experience: string;
  area: string;
  privacy: string;
  invitation: boolean;
  website: string;
};
export function captureError(key: string, value: string): string | null {
  const v = value.trim();
  if (key === "name")
    return v.length >= 2 && v.length <= 100
      ? null
      : "Informe seu nome, com 2 a 100 caracteres.";
  if (key === "email")
    return v.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
      ? null
      : "Informe um e-mail válido, como nome@exemplo.com.";
  if (key === "phone")
    return /^\+?[\d\s()-]{8,25}$/.test(v) && v.replace(/\D/g, "").length >= 8
      ? null
      : "Informe seu WhatsApp com código de área, usando de 8 a 25 caracteres.";
  if (key === "interest")
    return (INTERESTS as readonly string[]).includes(v)
      ? null
      : "Selecione seu principal objetivo.";
  if (key === "experience")
    return (EXPERIENCES as readonly string[]).includes(v)
      ? null
      : "Selecione sua experiência com capelania.";
  if (key === "area")
    return (AREAS as readonly string[]).includes(v)
      ? null
      : "Selecione uma área de interesse.";
  if (key === "privacy")
    return v === "yes"
      ? null
      : "Confirme que leu como seus dados serão utilizados.";
  return null;
}
export function communityCaptureError(key: string, value: string): string | null {
  if (key === "phone") {
    const v = value.trim();
    return /^\+?[\d\s()-]{8,25}$/.test(v) && v.replace(/\D/g, "").length >= 8
      ? null : "Informe seu WhatsApp com código de área, usando de 8 a 25 caracteres.";
  }
  return captureError(key, value);
}
export function pdfUrlError(value: string): string | null {
  if (!value) return null;
  try {
    const u = new URL(value);
    return u.protocol === "https:" &&
      !u.username &&
      !u.password &&
      value.length <= 1000
      ? null
      : "Use um link público HTTPS com até 1.000 caracteres.";
  } catch {
    return "Use um link público completo, começando com https://.";
  }
}
export interface CrmContact {
  id: number;
  name: string;
  phone: string | null;
  emailRegistered: boolean;
  profileId: number | null;
  profileSlug: string | null;
  source: string;
  stage: string;
  interest: string | null;
  experience: string | null;
  area: string | null;
  invitationConsent: boolean;
  consentAt: string | null;
  downloadClickedAt: string | null;
  notes: string;
  owner: string;
  nextAction: string;
  nextActionAt: string | null;
  createdAt: string;
  updatedAt: string;
}
export interface CrmPage {
  contacts: CrmContact[];
  nextBefore: number | null;
}
export interface EbookSettings {
  title: string;
  description: string;
  downloadUrl: string;
  enabled: boolean;
  inviteSubject: string;
  inviteBody: string;
}

export function followupDateError(value: string): string | null {
  if (!value) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return "Informe uma data válida.";
  const d = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value
    ? null
    : "Informe uma data válida.";
}

/** Both public forms require valid contact details before enabling submission. */
export const contactReady = (values: Pick<CaptureValues, "name" | "email" | "phone">) =>
  (["name", "email", "phone"] as const).every(key => !captureError(key, values[key]));

/** Email remains server-only; the CRM receives just confirmation of its presence. */
export function contactForBrowser<T extends {email: string | null}>(row: T) {
  const {email, ...contact} = row;
  return {...contact, emailRegistered: Boolean(email)};
}
