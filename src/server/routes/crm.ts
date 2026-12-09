import { Hono, type Context } from "hono";
import { validator } from "hono/validator";
import { bodyLimit } from "hono/body-limit";
import {
  problem,
  withDb,
  withViewer,
  requireMember,
  requirePermission,
} from "../../platform/guards";
import { CODENAMES } from "../../platform/permissions";
import {
  captureError,
  contactForBrowser,
  communityCaptureError,
  pdfUrlError,
  followupDateError,
  AREAS,
  STAGES,
  DEFAULT_INVITE,
} from "../../lib/crm";
import { memberRoutes } from "./members";
import type { Member } from "../../lib/types";

const READ = CODENAMES.MEMBER_READ,
  WRITE = CODENAMES.MEMBER_UPDATE;
const digest = async (s: string) =>
  Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)),
    ),
  )
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
const select = {
  email: true,
  id: true,
  name: true,
  phone: true,
  profileId: true,
  profileSlug: true,
  source: true,
  stage: true,
  interest: true,
  experience: true,
  area: true,
  invitationConsent: true,
  consentAt: true,
  downloadClickedAt: true,
  notes: true,
  owner: true,
  nextAction: true,
  nextActionAt: true,
  createdAt: true,
  updatedAt: true,
} as const;
const defaults = {
  title: "Quatro Ferramentas de Relacionamento do Capelão Hospitalar",
  description:
    "Solidariedade, empatia, resiliência e compaixão: 19 páginas para refletir sobre o acolhimento na capelania hospitalar.",
  downloadUrl:
    "https://drive.google.com/file/d/1kKw7RO6lBclDxfrJoWE_E7N1FRVCBXwA/view?usp=sharing",
  enabled: true,
  inviteSubject: "Vamos continuar essa caminhada na capelania?",
  inviteBody: DEFAULT_INVITE,
};
const settingSelect = {
  title: true,
  description: true,
  downloadUrl: true,
  enabled: true,
  inviteSubject: true,
  inviteBody: true,
} as const;
const inputError = (c: Context, field: string, message: string) =>
  c.json(
    { ...problem("invalid_input", message), fields: { [field]: message } },
    422,
  );
const captureValidator = (community = false) => validator("json", (value, c) => {
  const v = (value && typeof value === "object" ? value : {}) as Record<
    string,
    unknown
  >;
  const out: Record<string, string | boolean> = {};
  for (const field of [
    "name",
    "email",
    "phone",
    "interest",
    "experience",
    "area",
    "privacy",
  ]) {
    const s = typeof v[field] === "string" ? (v[field] as string).trim() : "";
    const error = (community ? communityCaptureError : captureError)(field, s);
    if (error) return inputError(c, field, error);
    out[field] = s;
  }
  if (v.invitation !== true && v.invitation !== false)
    return inputError(c, "invitation", "Informe se deseja receber o convite.");
  out.invitation = v.invitation;
  out.website = typeof v.website === "string" ? v.website : "";
  return out;
});
const captureBody = captureValidator();
const editBody = validator("json", (v, c) => {
  if (!v || typeof v !== "object")
    return inputError(c, "stage", "Envie um formulário válido.");
  const out: {
    notes: string;
    owner: string;
    nextAction: string;
    stage: string;
    nextActionAt: string;
  } = { notes: "", owner: "", nextAction: "", stage: "", nextActionAt: "" };
  for (const [field, max] of [
    ["notes", 5000],
    ["owner", 100],
    ["nextAction", 250],
  ] as const) {
    if (typeof v[field] !== "string" || v[field].trim().length > max)
      return inputError(c, field, `Use até ${max} caracteres.`);
    out[field] = v[field].trim();
  }
  if (!(STAGES as readonly string[]).includes(v.stage))
    return inputError(c, "stage", "Selecione uma etapa válida.");
  out.stage = v.stage;
  if (typeof v.nextActionAt !== "string" || followupDateError(v.nextActionAt))
    return inputError(c, "nextActionAt", "Informe uma data válida.");
  out.nextActionAt = v.nextActionAt;
  return out;
});
const settingsBody = validator("json", (v, c) => {
  if (!v || typeof v !== "object")
    return inputError(c, "title", "Envie um formulário válido.");
  for (const [field, max, min] of [
    ["title", 120, 2],
    ["description", 500, 10],
    ["downloadUrl", 1000, 0],
    ["inviteSubject", 150, 2],
    ["inviteBody", 4000, 10],
  ] as const) {
    if (
      typeof v[field] !== "string" ||
      v[field].trim().length < min ||
      v[field].trim().length > max
    )
      return inputError(c, field, `Use de ${min} a ${max} caracteres.`);
  }
  const error = pdfUrlError(v.downloadUrl.trim());
  if (error) return inputError(c, "downloadUrl", error);
  if (typeof v.enabled !== "boolean")
    return inputError(c, "enabled", "Escolha se a captação está ativa.");
  if (v.enabled && !v.downloadUrl.trim())
    return inputError(
      c,
      "downloadUrl",
      "Cadastre o link público do PDF antes de ativar.",
    );
  return {
    title: v.title.trim(),
    description: v.description.trim(),
    downloadUrl: v.downloadUrl.trim(),
    enabled: v.enabled,
    inviteSubject: v.inviteSubject.trim(),
    inviteBody: v.inviteBody.trim(),
  };
});
const positive = (v: unknown) =>
  typeof v === "string" &&
  /^\d+$/.test(v) &&
  Number.isSafeInteger(Number(v)) &&
  Number(v) > 0
    ? Number(v)
    : null;
const listQuery = validator("query", (v, c) => {
  if (v.search && (typeof v.search !== "string" || v.search.trim().length > 80))
    return inputError(c, "search", "Use até 80 caracteres.");
  if (v.before && !positive(v.before))
    return inputError(c, "before", "Cursor inválido.");
  if (v.stage && !(STAGES as readonly string[]).includes(String(v.stage)))
    return inputError(c, "stage", "Etapa inválida.");
  if (v.area && !(AREAS as readonly string[]).includes(String(v.area)))
    return inputError(c, "area", "Área inválida.");
  if (v.source && !["ebook", "community", "community-request"].includes(String(v.source)))
    return inputError(c, "source", "Origem inválida.");
  return {
    before: positive(v.before),
    stage: String(v.stage || ""),
    source: String(v.source || ""),
    area: String(v.area || ""),
    search: String(v.search || "")
      .trim()
      .slice(0, 80),
  };
});

export const crmRoutes = new Hono()
  .use(
    "*",
    bodyLimit({
      maxSize: 16384,
      onError: (c) =>
        c.json(
          problem("too_large", "O formulário excedeu o tamanho permitido."),
          413,
        ),
    }),
  )
  .get("/ebook", withDb, async (c) => {
    const s = await c.var.db.ebookSettings.findUnique({
      where: { id: 1 },
      select: {
        title: true,
        description: true,
        enabled: true,
        downloadUrl: true,
      },
    });
    c.header("Cache-Control", "no-store");
    return c.json({
      title: s?.title || defaults.title,
      description: s?.description || defaults.description,
      available: Boolean(
        (s ?? defaults).enabled && (s ?? defaults).downloadUrl,
      ),
    });
  })
  .post("/capture", captureBody, withDb, async (c) => {
    c.header("Cache-Control", "no-store");
    const v = c.req.valid("json");
    const db = c.var.db;
    if (v.website)
      return c.json(
        problem(
          "invalid_request",
          "Não foi possível concluir. Recarregue a página e tente novamente.",
        ),
        422,
      );
    const settings =
      (await db.ebookSettings.findUnique({
        where: { id: 1 },
        select: { enabled: true, downloadUrl: true },
      })) ?? defaults;
    if (!settings?.enabled || !settings.downloadUrl)
      return c.json(
        problem(
          "ebook_unavailable",
          "O e-book ainda não está disponível. Nenhum cadastro foi salvo.",
        ),
        503,
      );
    const key = await digest(
      "ebook-rate:" + (c.req.header("cf-connecting-ip") || "unidentified"),
    );
    const now = new Date(),
      cutoff = new Date(Date.now() - 3600000);
    await db.crmRateLimit.updateMany({
      where: { key, startedAt: { lt: cutoff } },
      data: { startedAt: now, attempts: 0 },
    });
    const rate = await db.crmRateLimit.upsert({
      where: { key },
      create: { key },
      update: { attempts: { increment: 1 } },
      select: { attempts: true },
    });
    if (rate.attempts > 20) {
      c.header("Retry-After", "3600");
      return c.json(
        problem(
          "rate_limited",
          "Muitas tentativas. Aguarde uma hora antes de tentar novamente.",
        ),
        429,
      );
    }
    // Bounded cleanup prevents the throttle table from retaining obsolete network hashes.
    const old = await db.crmRateLimit.findMany({
      where: { startedAt: { lt: new Date(Date.now() - 86400000) } },
      select: { key: true },
      take: 20,
    });
    if (old.length)
      await db.crmRateLimit.deleteMany({
        where: { key: { in: old.map((x) => x.key) } },
      });
    const token = crypto.randomUUID() + crypto.randomUUID();
    const tokenHash = await digest(token);
    const tokenData = {
      downloadTokenHash: tokenHash,
      downloadTokenExpiresAt: new Date(Date.now() + 3600000),
    };
    // Repeated anonymous requests must never overwrite an existing person's CRM data or consent.
    await db.crmContact.upsert({
      where: { email: String(v.email).toLowerCase() },
      update: tokenData,
      create: {
        name: String(v.name),
        email: String(v.email).toLowerCase(),
        phone: String(v.phone) || null,
        source: "ebook",
        interest: String(v.interest),
        experience: String(v.experience),
        area: String(v.area),
        invitationConsent: v.invitation === true,
        consentAt: v.invitation ? now : null,
        privacyVersion: "ebook-v1",
        ...tokenData,
      },
      select: { id: true },
    });
    return c.json({ ok: true, token, downloadUrl: settings.downloadUrl }, 201);
  })
  .post("/community-request", captureValidator(true), withDb, async (c) => {
    c.header("Cache-Control", "no-store");
    const v = c.req.valid("json");
    const db = c.var.db;
    if (v.website) return c.json(problem("invalid_request", "Recarregue a página e tente novamente."), 422);
    const key = await digest(
      "community-rate:" + (c.req.header("cf-connecting-ip") || "unidentified"),
    );
    const now = new Date(),
      cutoff = new Date(Date.now() - 3600000);
    await db.crmRateLimit.updateMany({
      where: { key, startedAt: { lt: cutoff } },
      data: { startedAt: now, attempts: 0 },
    });
    const rate = await db.crmRateLimit.upsert({
      where: { key },
      create: { key },
      update: { attempts: { increment: 1 } },
      select: { attempts: true },
    });
    if (rate.attempts > 20) {
      c.header("Retry-After", "3600");
      return c.json(
        problem(
          "rate_limited",
          "Muitas tentativas. Aguarde uma hora antes de tentar novamente.",
        ),
        429,
      );
    }
    // Bounded cleanup prevents the throttle table from retaining obsolete network hashes.
    const old = await db.crmRateLimit.findMany({
      where: { startedAt: { lt: new Date(Date.now() - 86400000) } },
      select: { key: true },
      take: 20,
    });
    if (old.length)
      await db.crmRateLimit.deleteMany({
        where: { key: { in: old.map((x) => x.key) } },
      });
    // Never replace an existing contact's identity or consent from an anonymous submission.
    // Record repeat requests as explicitly unverified notes for the team to review.
    await db.$transaction(async (tx) => {
      const contact = await tx.crmContact.upsert({
        where: { email: String(v.email).toLowerCase() },
        update: {},
        create: {
          name: String(v.name), email: String(v.email).toLowerCase(),
          phone: String(v.phone), source: "community-request",
          interest: String(v.interest), experience: String(v.experience), area: String(v.area),
          invitationConsent: v.invitation === true, consentAt: v.invitation ? now : null, privacyVersion: v.invitation ? "community-v1" : "community-v2",
          nextAction: v.invitation ? "Analisar solicitação de convite para a comunidade" : "Acompanhar ingresso na comunidade pelo link de acesso",
        },
        select: { id: true, notes: true },
      });
      const note = `Solicitação de convite (${now.toISOString()}) — dados declarados, não verificados: ${v.name}; WhatsApp: ${v.phone}; área: ${v.area}; experiência: ${v.experience}; objetivo: ${v.interest}. ${v.invitation ? "Solicita convite por e-mail." : "Solicita acesso à comunidade pelo link após o cadastro."}`;
      if (contact.notes.length + note.length + 2 <= 5000) {
        await tx.crmContact.update({ where: { id: contact.id }, data: { notes: [contact.notes, note].filter(Boolean).join("\n\n") }, select: { id: true } });
      } else {
        throw new Error("Não foi possível registrar a solicitação. Entre em contato com a equipe.");
      }
    });
    return c.json({ ok: true }, 201);
  })
  .post(
    "/download",
    validator("json", (v, c) =>
      typeof v?.token === "string" && v.token.length === 72
        ? { token: v.token as string }
        : inputError(
            c,
            "token",
            "Solicite o material novamente para registrar o acesso.",
          ),
    ),
    withDb,
    async (c) => {
      const hash = await digest(c.req.valid("json").token);
      await c.var.db.crmContact.updateMany({
        where: {
          downloadTokenHash: hash,
          downloadTokenExpiresAt: { gt: new Date() },
          downloadClickedAt: null,
        },
        data: { downloadClickedAt: new Date() },
      });
      return c.json({ ok: true });
    },
  )
  // This uses the visitor's verified profile, never a browser-provided id or email.
  .post("/member-visit", withViewer, requireMember, withDb, async (c) => {
    const v = c.var.viewer;
    if (v.preview) return c.json({ ok: true, preview: true });
    await c.var.db.crmContact.upsert({
      where: { profileId: v.profileId! },
      create: {
        name: (v.name || "Membro").slice(0, 100),
        profileId: v.profileId!,
        source: "community",
        stage: "Membro da comunidade",
      },
      update: { name: (v.name || "Membro").slice(0, 100) },
      select: { id: true },
    });
    return c.json({ ok: true });
  })
  .get("/overview", withViewer, requireMember, requirePermission(READ), withDb, async (c) => {
    const db = c.var.db;
    const overviewSelect = {id: true, name: true, area: true, stage: true, createdAt: true, nextAction: true, nextActionAt: true, owner: true};
    const [recent, invitations, followups] = await Promise.all([
      db.crmContact.findMany({orderBy: {id: "desc"}, take: 7, select: overviewSelect}),
      db.crmContact.findMany({where: {OR: [{source: "community-request"}, {invitationConsent: true}]}, orderBy: {id: "desc"}, take: 7, select: overviewSelect}),
      db.crmContact.findMany({where: {nextActionAt: {not: null}, stage: {notIn: ["Sem interesse", "Matriculado"]}}, orderBy: [{nextActionAt: "asc"}, {id: "asc"}], take: 7, select: overviewSelect}),
    ]);
    const page = (rows: typeof recent) => ({contacts: rows.slice(0, 6), hasMore: rows.length > 6});
    return c.json({recent: page(recent), invitations: page(invitations), followups: page(followups)});
  })
  .get(
    "/contacts",
    listQuery,
    withViewer,
    requireMember,
    requirePermission(READ),
    withDb,
    async (c) => {
      const q = c.req.valid("query");
      const rows = await c.var.db.crmContact.findMany({
        where: {
          ...(q.before ? { id: { lt: q.before } } : {}),
          ...(q.stage ? { stage: q.stage } : {}),
          ...(q.source ? { source: q.source } : {}),
          ...(q.area ? { area: q.area } : {}),
          ...(q.search
            ? { name: { startsWith: q.search, mode: "insensitive" as const } }
            : {}),
        },
        orderBy: { id: "desc" },
        take: 21,
        select,
      });
      const more = rows.length > 20;
      const contacts = rows.slice(0, 20).map(contactForBrowser);
      return c.json({
        contacts,
        nextBefore: more ? contacts.at(-1)!.id : null,
      });
    },
  )
  .patch(
    "/contacts/:id",
    editBody,
    withViewer,
    requireMember,
    requirePermission(READ),
    requirePermission(WRITE),
    withDb,
    async (c) => {
      const id = positive(c.req.param("id"));
      if (!id)
        return c.json(problem("not_found", "Contato não encontrado."), 404);
      const data = c.req.valid("json");
      const result = await c.var.db.crmContact.updateMany({
        where: { id },
        data: {
          ...data,
          nextActionAt: data.nextActionAt
            ? new Date(`${data.nextActionAt}T12:00:00Z`)
            : null,
          updatedBy: c.var.viewer.profileId,
        },
      });
      if (!result.count)
        return c.json(problem("not_found", "Contato não encontrado."), 404);
      return c.json({ ok: true });
    },
  )
  .post(
    "/sync-members",
    validator("json", (v, c) => {
      if (v?.cursor && (typeof v.cursor !== "string" || v.cursor.length > 2000))
        return inputError(c, "cursor", "Cursor inválido.");
      return { cursor: String(v?.cursor || "") };
    }),
    withViewer,
    requireMember,
    requirePermission(READ),
    requirePermission(WRITE),
    withDb,
    async (c) => {
      const url = new URL("/", c.req.url);
      const { cursor } = c.req.valid("json");
      if (cursor) url.searchParams.set("cursor", cursor);
      // Reuse the starter's documented directory adapter and its projection; no emails are requested.
      const res = await memberRoutes.fetch(
        new Request(url, { headers: c.req.raw.headers }),
      );
      if (!res.ok)
        return c.json(
          problem(
            "directory_unavailable",
            "O diretório da comunidade não está disponível. Os contatos já salvos continuam acessíveis.",
          ),
          502,
        );
      const result = (await res.json()) as {
        members: Member[];
        nextCursor: string | null;
      };
      const members = result.members
        .slice(0, 24)
        .filter((m) => Number.isSafeInteger(m.id) && m.id > 0);
      await c.var.db.$transaction(
        members.map((m) =>
          c.var.db.crmContact.upsert({
            where: { profileId: m.id },
            create: {
              name: m.name.slice(0, 100),
              profileId: m.id,
              profileSlug: m.slug.slice(0, 150),
              source: "community",
              stage: "Membro da comunidade",
              createdBy: c.var.viewer.profileId,
            },
            update: {
              name: m.name.slice(0, 100),
              profileSlug: m.slug.slice(0, 150),
            },
            select: { id: true },
          }),
        ),
      );
      return c.json({
        processed: members.length,
        nextCursor: result.nextCursor,
      });
    },
  )
  .on(
    "GET",
    ["/settings", "/ebook-config"],
    withViewer,
    requireMember,
    requirePermission(READ),
    withDb,
    async (c) =>
      c.json({
        settings:
          (await c.var.db.ebookSettings.findUnique({
            where: { id: 1 },
            select: settingSelect,
          })) || defaults,
        emailDelivery: "unavailable" as const,
      }),
  )
  .on(
    "PUT",
    ["/settings", "/ebook-config"],
    settingsBody,
    withViewer,
    requireMember,
    requirePermission(READ),
    requirePermission(CODENAMES.SITE_UPDATE),
    withDb,
    async (c) => {
      const data = {
        ...c.req.valid("json"),
        updatedBy: c.var.viewer.profileId,
      };
      const settings = await c.var.db.ebookSettings.upsert({
        where: { id: 1 },
        create: { id: 1, ...data },
        update: data,
        select: settingSelect,
      });
      return c.json({ settings });
    },
  );
