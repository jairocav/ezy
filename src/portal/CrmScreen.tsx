import { useEffect, useRef, useState } from "react";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { api, read } from "./api";
import { Button, Field, useForm, rules } from "./ui";
import {
  STAGES,
  AREAS,
  pdfUrlError,
  followupDateError,
  type CrmContact,
  type CrmPage,
  type EbookSettings,
} from "../lib/crm";
import type { Abilities, Viewer } from "../lib/types";
class FormError extends Error {
  fields?: Record<string, string>;
}
async function result<T>(req: Promise<Response>): Promise<T> {
  const r = await req;
  const b = await r.json();
  if (!r.ok) {
    const e = new FormError(
      b.message || "Não foi possível concluir. Tente novamente.",
    );
    e.fields = b.fields;
    throw e;
  }
  return b;
}
const useMe = () =>
  useQuery({
    queryKey: ["me"],
    queryFn: () =>
      read<{ viewer: Viewer; abilities: Abilities }>(api.me.$get()),
  });
const date = (v: string | null) =>
  v
    ? new Intl.DateTimeFormat("pt-BR", {
        dateStyle: "short",
        timeZone: "UTC",
      }).format(new Date(v))
    : "—";
function State({ error }: { error?: Error | null }) {
  return error ? (
    <p className="notice" role="alert">
      {error.message}
    </p>
  ) : null;
}
export function CrmScreen() {
  const me = useMe(),
    client = useQueryClient();
  const can = me.data?.abilities.viewCrm,
    edit = me.data?.abilities.editCrm;
  const [filter, setFilter] = useState({
      search: "",
      stage: "",
      source: "",
      area: "",
    }),
    [selected, setSelected] = useState<CrmContact | null>(null);
  const filterForm = useForm(
    { search: "", stage: "", source: "", area: "" },
    { search: [rules.maxLength(80, "Use até 80 caracteres.")] },
  );
  const list = useInfiniteQuery({
    queryKey: ["crm", filter],
    initialPageParam: undefined as number | undefined,
    enabled: !!can,
    queryFn: ({ pageParam }) =>
      read<CrmPage>(
        api.crm.contacts.$get({
          query: { ...filter, before: pageParam ? String(pageParam) : "" },
        }),
      ),
    getNextPageParam: (last) => last.nextBefore ?? undefined,
  });
  const [cursor, setCursor] = useState<string | null>(null),
    [syncMessage, setSyncMessage] = useState("");
  const auto = useRef(false);
  const sync = useMutation({
    mutationFn: (cursor: string) =>
      read<{ processed: number; nextCursor: string | null }>(
        api.crm["sync-members"].$post({ json: { cursor } }),
      ),
    onSuccess: (b) => {
      setCursor(b.nextCursor);
      setSyncMessage(
        `${b.processed} perfis verificados neste lote.${b.nextCursor ? " Há mais membros para incorporar." : " Sincronização deste percurso concluída."}`,
      );
      void client.invalidateQueries({ queryKey: ["crm"] });
    },
  });
  useEffect(() => {
    if (edit && !auto.current) {
      auto.current = true;
      sync.mutate("");
    }
  }, [edit]);
  if (me.isPending) return <p role="status">Verificando acesso ao CRM…</p>;
  if (me.error) return <State error={me.error} />;
  if (!can)
    return (
      <div className="app-empty">
        Seu perfil não tem permissão para consultar o CRM.
      </div>
    );
  const contacts = list.data?.pages.flatMap((p) => p.contacts) || [];
  return (
    <>
      <div className="app-page-head">
        <div>
          <h2>Relacionamento e acompanhamento</h2>
          <p>
            Solicitações do e-book e membros da comunidade, com origens
            identificadas.
          </p>
        </div>
        {me.data?.abilities.configureCrm && (
          <Link className="button ghost" to="/crm/ebook">
            Configurar e-book
          </Link>
        )}
      </div>
      <div className="stat-grid">
        <a href="#crm-list" className="stat">
          <strong>
            {contacts.length}
            {list.hasNextPage ? "+" : ""}
          </strong>
          <span>Contatos carregados no filtro</span>
        </a>
        <a href="#crm-list" className="stat">
          <strong>
            {contacts.filter((c) => c.source === "ebook").length}
            {list.hasNextPage ? "+" : ""}
          </strong>
          <span>Solicitações nesta lista</span>
        </a>
        <a href="#crm-list" className="stat">
          <strong>
            {contacts.filter((c) => c.profileId).length}
            {list.hasNextPage ? "+" : ""}
          </strong>
          <span>Membros nesta lista</span>
        </a>
      </div>
      <section className="app-card">
        <h3>Comunidade conectada ao CRM</h3>
        <p className="muted">
          A abertura do CRM verifica um lote de até 24 membros. Continue pelos
          próximos lotes para percorrer o diretório. Membros que visitam o site
          autenticados também entram automaticamente. Isso não cria matrícula em
          um curso.
        </p>
        {edit && (
          <Button
            variant="ghost"
            onClick={() => sync.mutate(cursor || "")}
            pending={sync.isPending}
            pendingLabel="Sincronizando…"
          >
            {cursor ? "Incorporar próximo lote" : "Atualizar membros"}
          </Button>
        )}
        {syncMessage && <p role="status">{syncMessage}</p>}
        <State error={sync.error} />
        <p className="small muted">
          Pessoas com o mesmo nome não são unidas automaticamente. A API não
          disponibiliza e-mails de membros para fazer essa associação.
        </p>
      </section>
      <section className="app-card" id="crm-list">
        <form
          className="crm-filters form"
          noValidate
          onSubmit={filterForm.submit((v) => {
            setFilter(v);
            setSelected(null);
          })}
        >
          <Field
            id="f-search"
            label="Nome começa com"
            error={filterForm.error("search")}
          >
            <input {...filterForm.field("search")} />
          </Field>
          <Field id="f-stage" label="Etapa">
            <select {...filterForm.field("stage")}>
              <option value="">Todas</option>
              {STAGES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Field>
          <Field id="f-source" label="Origem">
            <select {...filterForm.field("source")}>
              <option value="">Todas</option>
              <option value="ebook">E-book</option>
              <option value="community">Comunidade</option>
              <option value="community-request">Solicitação de convite</option>
            </select>
          </Field>
          <Field id="f-area" label="Área de interesse">
            <select {...filterForm.field("area")}>
              <option value="">Todas</option>
              {AREAS.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </Field>
          <Button
            type="submit"
            pending={list.isFetching && !list.isFetchingNextPage}
            pendingLabel="Filtrando…"
          >
            Filtrar
          </Button>
        </form>
        <State error={list.error} />
        {list.isPending ? (
          <p role="status">Carregando contatos…</p>
        ) : contacts.length === 0 ? (
          <div className="app-empty">
            <h3>Nenhum contato neste filtro</h3>
            <p>
              As solicitações aparecerão após ativar o e-book. Você também pode
              incorporar os membros da comunidade.
            </p>
            <a href="/ebook">Ver página do e-book →</a>
          </div>
        ) : (
          <div className="crm-table-scroll">
            <table className="app-table">
              <thead>
                <tr>
                  <th>Nome e origem</th>
                  <th>E-mail</th>
                  <th>Interesse</th>
                  <th>Etapa</th>
                  <th>Próximo contato</th>
                  <th>Ação</th>
                </tr>
              </thead>
              <tbody>
                {contacts.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <strong>{c.name}</strong>
                      <small>
                        {c.source === "ebook" ? "E-book" : c.source === "community-request" ? "Solicitação de convite" : "Comunidade"} ·{" "}
                        {date(c.createdAt)}
                      </small>
                    </td>
                    <td>{c.emailRegistered ? "Registrado" : "Não informado"}</td>
                    <td>{c.area || "Não informado"}</td>
                    <td>{c.stage}</td>
                    <td>
                      {date(c.nextActionAt)}
                      <small>{c.owner || "Sem responsável"}</small>
                    </td>
                    <td>
                      <Button
                        id={`crm-open-${c.id}`}
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelected(c)}
                      >
                        Abrir
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {list.hasNextPage && (
          <Button
            onClick={() => list.fetchNextPage()}
            pending={list.isFetchingNextPage}
            pendingLabel="Carregando…"
          >
            Carregar mais contatos
          </Button>
        )}
      </section>
      {selected && (
        <ContactEditor
          key={selected.id}
          contact={selected}
          canEdit={!!edit}
          onClose={() => {
            const id = selected.id;
            setSelected(null);
            requestAnimationFrame(() =>
              document.getElementById(`crm-open-${id}`)?.focus(),
            );
          }}
        />
      )}
      <section className="app-card">
        <h3>Convites por e-mail</h3>
        <p>
          O envio automático ainda não está disponível nesta plataforma para o
          Site. O CRM registra a escolha de receber o convite e mantém o texto
          preparado, mas não envia mensagens nem marca contatos como convidados.
        </p>
        <p className="small muted">
          Antes de ativar um serviço de envio, será necessário confirmar os
          destinatários e evitar convites para quem já é membro. Os endereços de
          e-mail não são expostos no painel.
        </p>
      </section>
    </>
  );
}
function ContactEditor({
  contact: c,
  canEdit,
  onClose,
}: {
  contact: CrmContact;
  canEdit: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    document.getElementById("crm-contact-title")?.focus();
  }, [c.id]);
  const client = useQueryClient();
  const [saved, setSaved] = useState(false);
  const [baseline, setBaseline] = useState({
    stage: c.stage,
    notes: c.notes,
    owner: c.owner,
    nextAction: c.nextAction,
    nextActionAt: c.nextActionAt?.slice(0, 10) || "",
  });
  const form = useForm(
    {
      stage: c.stage,
      notes: c.notes,
      owner: c.owner,
      nextAction: c.nextAction,
      nextActionAt: c.nextActionAt?.slice(0, 10) || "",
    },
    {
      stage: [
        (v) =>
          (STAGES as readonly string[]).includes(v)
            ? null
            : "Selecione uma etapa válida.",
      ],
      notes: [rules.maxLength(5000, "Use até 5.000 caracteres.")],
      owner: [rules.maxLength(100, "Use até 100 caracteres.")],
      nextAction: [rules.maxLength(250, "Use até 250 caracteres.")],
      nextActionAt: [followupDateError],
    },
    "contact",
  );
  const save = useMutation({
    mutationFn: (v: typeof form.values) =>
      result(
        api.crm.contacts[":id"].$patch({
          param: { id: String(c.id) },
          json: v,
        }),
      ),
    onSuccess: (_, values) => {
      setBaseline(values);
      form.reset(values);
      setSaved(true);
      void client.invalidateQueries({ queryKey: ["crm"] });
    },
    onError: (e: FormError) => form.setServerErrors(e.fields || {}),
  });
  const changed = JSON.stringify(form.values) !== JSON.stringify(baseline);
  return (
    <section className="app-card crm-editor" aria-label={`Contato ${c.name}`}>
      <div className="app-page-head">
        <div>
          <h2 id="crm-contact-title" tabIndex={-1}>
            {c.name}
          </h2>
          <p>
            {c.profileId
              ? "Membro da comunidade"
              : "Solicitação de e-book · vínculo com a comunidade não verificado"}
          </p>
        </div>
        <Button variant="ghost" disabled={save.isPending} onClick={onClose}>
          Fechar
        </Button>
      </div>
      <dl className="crm-facts">
        <div><dt>E-mail</dt><dd>{c.emailRegistered ? "Registrado no cadastro; endereço não exibido por restrição da plataforma" : "Não informado neste cadastro"}</dd></div>
        <div>
          <dt>Objetivo</dt>
          <dd>{c.interest || "Não informado"}</dd>
        </div>
        <div>
          <dt>Experiência</dt>
          <dd>{c.experience || "Não informada"}</dd>
        </div>
        <div>
          <dt>WhatsApp informado</dt>
          <dd>{c.phone || "Não informado"}</dd>
        </div>
        <div>
          <dt>Convite por e-mail</dt>
          <dd>
            {c.invitationConsent
              ? `Autorizado em ${date(c.consentAt)} · não enviado`
              : "Sem autorização registrada"}
          </dd>
        </div>
        <div>
          <dt>Acesso ao arquivo</dt>
          <dd>
            {c.downloadClickedAt
              ? `Clique registrado em ${date(c.downloadClickedAt)}`
              : "Nenhum clique registrado"}
          </dd>
        </div>
      </dl>
      <form
        className="form"
        noValidate
        onSubmit={form.submit((v) => {
          setSaved(false);
          save.mutate(v);
        })}
      >
        <div className="crm-form-grid">
          <Field id="contact-stage" label="Etapa" error={form.error("stage")}>
            <select
              {...form.field("stage")}
              disabled={!canEdit || save.isPending}
            >
              {STAGES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Field>
          {(["owner", "nextAction", "nextActionAt"] as const).map((key) => (
            <Field
              key={key}
              id={`contact-${key}`}
              label={
                {
                  owner: "Responsável pelo atendimento",
                  nextAction: "Próxima ação",
                  nextActionAt: "Data do próximo contato",
                }[key]
              }
              error={form.error(key)}
            >
              <input
                {...form.field(key)}
                type={key === "nextActionAt" ? "date" : "text"}
                disabled={!canEdit || save.isPending}
              />
            </Field>
          ))}
        </div>
        <Field
          id="contact-notes"
          label="Anotações de atendimento"
          hint="Registre apenas informações necessárias ao acompanhamento. Até 5.000 caracteres."
          error={form.error("notes")}
        >
          <textarea
            {...form.field("notes")}
            rows={5}
            disabled={!canEdit || save.isPending}
          />
        </Field>
        <State error={save.error} />
        {saved && !changed && <p role="status">Acompanhamento salvo.</p>}
        {canEdit && (
          <Button
            type="submit"
            pending={save.isPending}
            pendingLabel="Salvando…"
            disabled={!changed}
          >
            Salvar acompanhamento
          </Button>
        )}
      </form>
    </section>
  );
}
export function CrmSettingsScreen() {
  const me = useMe();
  const allowed = me.data?.abilities.configureCrm;
  const q = useQuery({
    queryKey: ["crm-settings"],
    enabled: !!allowed,
    queryFn: () =>
      read<{ settings: EbookSettings; emailDelivery: string }>(
        api.crm["ebook-config"].$get(),
      ),
  });
  if (me.isPending || (allowed && q.isPending))
    return <p role="status">Carregando configurações…</p>;
  if (!allowed)
    return (
      <div className="app-empty">
        Seu perfil não tem permissão para configurar o e-book.
      </div>
    );
  if (q.error) return <section className="app-card">
    <h2>E-book e convite</h2><p>Configure o arquivo do e-book e o texto do convite para a comunidade.</p>
    <p role="alert">{q.error.message.includes("404") ? "A rota de configurações não foi encontrada nesta versão do site. Verifique se as alterações mais recentes foram publicadas." : q.error.message}</p>
    <Button pending={q.isFetching} pendingLabel="Carregando…" onClick={() => void q.refetch()}>Tentar novamente</Button>
    <Link to="/crm" className="button ghost">Voltar ao CRM</Link>
  </section>;
  return q.data ? <SettingsForm initial={q.data.settings} /> : null;
}
function SettingsForm({ initial }: { initial: EbookSettings }) {
  const form = useForm(
    { ...initial },
    {
      title: [
        rules.required("Informe o título."),
        rules.minLength(2, "Use pelo menos 2 caracteres."),
        rules.maxLength(120, "Use até 120 caracteres."),
      ],
      description: [
        rules.minLength(10, "Use pelo menos 10 caracteres."),
        rules.required("Descreva o material."),
        rules.maxLength(500, "Use até 500 caracteres."),
      ],
      downloadUrl: [pdfUrlError],
      inviteSubject: [
        rules.required("Informe o assunto."),
        rules.minLength(2, "Use pelo menos 2 caracteres."),
        rules.maxLength(150, "Use até 150 caracteres."),
      ],
      inviteBody: [
        rules.required("Informe o texto."),
        rules.minLength(10, "Use pelo menos 10 caracteres."),
        rules.maxLength(4000, "Use até 4.000 caracteres."),
      ],
    },
  );
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const save = useMutation({
    mutationFn: (v: EbookSettings) =>
      result<{ settings: EbookSettings }>(api.crm["ebook-config"].$put({ json: v })),
    onSuccess: (r) => {
      form.reset(r.settings);
      setSaved(true);
    },
    onError: (e: FormError) => form.setServerErrors(e.fields || {}),
  });
  const copy = useMutation({
    mutationFn: async () => {
      await navigator.clipboard.writeText(
        `${form.values.inviteSubject}\n\n${form.values.inviteBody}`,
      );
    },
    onSuccess: () => setCopied(true),
  });
  return (
    <>
      <div className="app-page-head">
        <div>
          <h2>E-book e convite</h2>
          <p>Cadastre o arquivo real antes de ativar o formulário.</p>
        </div>
        <Link to="/crm" className="button ghost">
          Voltar ao CRM
        </Link>
      </div>
      <form
        className="app-card form"
        noValidate
        onSubmit={form.submit((v) => {
          setSaved(false);
          if (v.enabled && !v.downloadUrl) {
            form.setServerErrors({
              downloadUrl: "Cadastre o PDF antes de ativar.",
            });
            document.getElementById("f-downloadUrl")?.focus();
            return;
          }
          save.mutate(v);
        })}
      >
        {(["title", "description", "downloadUrl"] as const).map((key) => (
          <Field
            key={key}
            id={`f-${key}`}
            label={
              {
                title: "Título do e-book",
                description: "Descrição do material",
                downloadUrl: "Link público HTTPS do PDF",
              }[key]
            }
            error={form.error(key)}
            hint={
              key === "downloadUrl"
                ? "Cole o link do arquivo já publicado. Confirme que abre sem exigir login."
                : undefined
            }
          >
            <input {...form.field(key)} disabled={save.isPending} />
          </Field>
        ))}
        <label className="consent-row">
          <input
            type="checkbox"
            checked={form.values.enabled}
            disabled={save.isPending}
            onChange={(e) => form.set("enabled", e.target.checked)}
          />
          <span>Ativar solicitação e download do e-book</span>
        </label>
        {form.values.downloadUrl && !pdfUrlError(form.values.downloadUrl) && (
          <p>
            <a
              href={form.values.downloadUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Conferir arquivo em nova aba ↗
            </a>
          </p>
        )}
        <h3>Texto do convite</h3>
        <p className="notice">
          Modelo preparado. O Site não tem integração de envio de e-mail; salvar
          este texto não dispara mensagens. Use [nome] e [link] como campos a
          personalizar.
        </p>
        <Field
          id="f-inviteSubject"
          label="Assunto"
          error={form.error("inviteSubject")}
        >
          <input {...form.field("inviteSubject")} disabled={save.isPending} />
        </Field>
        <Field
          id="f-inviteBody"
          label="Mensagem"
          error={form.error("inviteBody")}
        >
          <textarea
            {...form.field("inviteBody")}
            rows={10}
            disabled={save.isPending}
          />
        </Field>
        <State error={save.error} />
        {saved && <p role="status">Configurações salvas.</p>}
        <div className="actions">
          <Button
            type="submit"
            pending={save.isPending}
            pendingLabel="Salvando…"
          >
            Salvar configurações
          </Button>
          <Button
            variant="ghost"
            disabled={save.isPending}
            pending={copy.isPending}
            pendingLabel="Copiando…"
            onClick={() => copy.mutate()}
          >
            Copiar modelo
          </Button>
          <a href="/ebook" target="_blank" rel="noopener noreferrer">
            Ver página do e-book ↗
          </a>
        </div>
        {copied && (
          <p role="status">Modelo copiado. Nenhum e-mail foi enviado.</p>
        )}
        <State error={copy.error} />
      </form>
    </>
  );
}
