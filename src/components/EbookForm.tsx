import {COMMUNITY_JOIN_URL, COMMUNITY_JOIN_LABEL} from '../content/community';
import { useEffect, useState } from "react";
import { Button, Field, useForm } from "../portal/ui";
import { api } from "../portal/api";
import {
  AREAS,
  EXPERIENCES,
  INTERESTS,
  captureError,
  contactReady,
  type CaptureValues,
} from "../lib/crm";
const initial: CaptureValues = {
  name: "",
  email: "",
  phone: "",
  interest: "",
  experience: "",
  area: "",
  privacy: "",
  invitation: false,
  website: "",
};
const schema = Object.fromEntries(
  ["name", "email", "phone", "interest", "experience", "area", "privacy"].map(
    (key) => [key, [(value: string) => captureError(key, value)]],
  ),
);
export default function EbookForm() {
  const [info, setInfo] = useState<{
    title: string;
    description: string;
    available: boolean;
  } | null>(null);
  const [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [pending, setPending] = useState(false);
  const [result, setResult] = useState<{
    token: string;
    downloadUrl: string;
  } | null>(null);
  const form = useForm(initial, schema);
  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const r = await api.crm.ebook.$get();
      if (!r.ok)
        throw Error(
          "Não foi possível consultar o material. Tente novamente em instantes.",
        );
      setInfo(await r.json());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    void load();
  }, []);
  const submit = async (values: CaptureValues) => {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const r = await api.crm.capture.$post({ json: values });
      const b = (await r.json()) as {
        message?: string;
        fields?: Record<string, string>;
        token: string;
        downloadUrl: string;
      };
      if (!r.ok) {
        if (b.fields) form.setServerErrors(b.fields);
        throw Error(
          b.message ||
            "Não foi possível concluir. Seus dados continuam no formulário.",
        );
      }
      setResult({ token: b.token, downloadUrl: b.downloadUrl });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setPending(false);
    }
  };
  if (loading)
    return (
      <div className="ebook-form-card" role="status">
        Consultando a disponibilidade do e-book…
      </div>
    );
  if (!info)
    return (
      <div className="ebook-form-card">
        <p role="alert">{error}</p>
        <Button onClick={load} pending={loading} pendingLabel="Consultando…">
          Tentar novamente
        </Button>
      </div>
    );
  if (!info.available)
    return (
      <div className="ebook-form-card">
        <h2>Estamos preparando este material.</h2>
        <p>
          O download ainda não está disponível. Assim que o e-book estiver
          pronto, você poderá solicitá-lo por aqui.
        </p>
        <p>Nenhum dado será solicitado antes de o arquivo estar disponível.</p>
        <a className="button" href={COMMUNITY_JOIN_URL}>
          {COMMUNITY_JOIN_LABEL}
        </a>
      </div>
    );
  if (result)
    return (
      <div className="ebook-form-card" role="status">
        <h2>Seu e-book gratuito está liberado!</h2>
        <p>
          Obrigado pelo interesse em conhecer mais sobre capelania. Use o botão
          abaixo para abrir o arquivo e salvá-lo no seu dispositivo.
        </p>
        <a
          className="button"
          href={result.downloadUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => {
            void api.crm.download
              .$post({ json: { token: result.token } })
              .catch(() => {});
          }}
        >
          Acessar meu e-book gratuito ↗
        </a>
        <p className="small">
          O arquivo abre em uma nova aba. Se necessário, use a opção de download
          do seu navegador.
        </p>
        <hr />
        <h3>Vamos continuar essa caminhada?</h3>
        <p>
          Conheça a comunidade Capelania Saúde da Alma e conecte-se com pessoas
          que compartilham o propósito de cuidar.
        </p>
        <p><strong>Apenas 100 vagas para a comunidade de capelania.</strong> Responda às perguntas obrigatórias na plataforma para participar.</p>
        <a className="button" href={COMMUNITY_JOIN_URL}>
          {COMMUNITY_JOIN_LABEL}
        </a>
      </div>
    );
  return (
    <form
      className="ebook-form-card form"
      noValidate
      onSubmit={form.submit(submit)}
    >
      <p className="section-label">SEU PRÓXIMO PASSO COMEÇA AQUI</p>
      <h2>Quero meu e-book gratuito</h2>
      <p><strong>{info.title}</strong></p>
      <p>{info.description}</p>
      <p>Conte um pouco sobre você para conhecermos seus interesses. Ao enviar, você recebe acesso ao material nesta página.</p>
      {(["name", "email", "phone"] as const).map((key) => (
        <Field
          key={key}
          id={`f-${key}`}
          label={
            { name: "Seu nome (obrigatório)", email: "E-mail (obrigatório)", phone: "WhatsApp (obrigatório)" }[
              key
            ]
          }
          error={form.error(key)}
        >
          <input
            {...form.field(key)}
            type={key === "email" ? "email" : key === "phone" ? "tel" : "text"}
            autoComplete={{ name: "name", email: "email", phone: "tel" }[key]}
            disabled={pending}
            aria-required="true"
          />
        </Field>
      ))}
      {(
        [
          ["interest", "O que você busca?", INTERESTS],
          ["experience", "Já tem experiência com capelania?", EXPERIENCES],
          ["area", "Qual área mais interessa?", AREAS],
        ] as const
      ).map(([key, label, options]) => (
        <Field key={key} id={`f-${key}`} label={label} error={form.error(key)}>
          <select {...form.field(key)} disabled={pending}>
            <option value="">Selecione uma opção</option>
            {options.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </Field>
      ))}
      <div className="bot-field" aria-hidden="true">
        <label htmlFor="ebook-website">Site pessoal</label>
        <input
          id="ebook-website"
          tabIndex={-1}
          autoComplete="off"
          value={form.values.website}
          onChange={(e) => form.set("website", e.target.value)}
        />
      </div>
      <p className="small">
        A Capelania Saúde da Alma usará seus dados para registrar a solicitação,
        conhecer seu interesse e organizar o atendimento. Nome, e-mail e WhatsApp são obrigatórios.
        Leia a <a href="/privacy">política de privacidade</a>.
      </p>
      <Field
        id="f-privacy"
        label="Ciência sobre o uso dos dados"
        error={form.error("privacy")}
      >
        <select {...form.field("privacy")} disabled={pending}>
          <option value="">Selecione</option>
          <option value="yes">
            Li e compreendi como meus dados serão utilizados
          </option>
        </select>
      </Field>

      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      <p className="small">Para enviar, preencha nome, e-mail válido e WhatsApp com código de área.</p>
      <Button type="submit" disabled={!contactReady(form.values)} pending={pending} pendingLabel="Preparando acesso…">
        Liberar meu e-book gratuito
      </Button>
      <p className="small muted">
        A solicitação não cria uma conta nem efetua matrícula.
      </p>
    </form>
  );
}
