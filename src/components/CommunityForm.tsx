import {COMMUNITY_JOIN_URL, COMMUNITY_JOIN_LABEL} from "../content/community";
import { useRef, useState } from "react";
import { Button, Field, useForm } from "../portal/ui";
import { api } from "../portal/api";
import { contactReady, AREAS, EXPERIENCES, INTERESTS, communityCaptureError, type CaptureValues } from "../lib/crm";
const initial: CaptureValues = {name:"", email:"", phone:"", interest:"", experience:"", area:"", privacy:"", invitation:false, website:""};
const schema = Object.fromEntries(["name","email","phone","interest","experience","area","privacy"].map(key => [key, [(value: string) => communityCaptureError(key,value)]]));
export default function CommunityForm() {
  const form = useForm(initial, schema);
  const busy = useRef(false);
  const [pending,setPending] = useState(false);
  const [done,setDone] = useState(false);
  const [error,setError] = useState("");
  const submit = async (values: CaptureValues) => {
    if(busy.current) return;
    busy.current=true; setPending(true); setError("");
    try {
      const response = await api.crm["community-request"].$post({json:values}, {init:{signal:AbortSignal.timeout(20000)}});
      const body = await response.json() as {fields?:Record<string,string>;message?:string};
      if(!response.ok) {
        if(body.fields) form.setServerErrors(body.fields);
        throw new Error(body.message || "Não foi possível registrar sua solicitação. Tente novamente.");
      }
      setDone(true);
      window.location.assign(COMMUNITY_JOIN_URL);
    } catch(e) {setError(e instanceof Error && e.name !== "TimeoutError" ? e.message : "O envio demorou mais que o esperado. Tente novamente; seus dados foram mantidos.");}
    finally {busy.current=false;setPending(false);}
  };
  if(done) return <div className="ebook-form-card" role="status"><h2>Interesse registrado!</h2><p>Seus dados foram recebidos. Abrindo a comunidade…</p><p><strong>Apenas 100 vagas para a comunidade de capelania.</strong> Responda às perguntas obrigatórias na plataforma para concluir seu ingresso, conforme a disponibilidade de vagas.</p><a className="button" href={COMMUNITY_JOIN_URL}>{COMMUNITY_JOIN_LABEL}</a><p className="small">Se a página não abrir automaticamente, use o botão acima. O cadastro não reserva uma vaga.</p></div>;
  return <form className="ebook-form-card form" noValidate onSubmit={form.submit(submit)}>
    <p className="section-label">CRESÇA COM OUTROS CAPELÃES</p><h2>Faça parte da comunidade</h2><p><strong>Apenas 100 vagas.</strong> Preencha seus dados para registrar seu interesse. Ao enviar, seus dados serão registrados e você seguirá para a comunidade.</p>
    {(["name","email","phone"] as const).map(key => <Field key={key} id={`f-${key}`} label={{name:"Nome completo (obrigatório)",email:"E-mail (obrigatório)",phone:"WhatsApp (obrigatório)"}[key]} error={form.error(key)}><input {...form.field(key)} type={key === "email" ? "email" : key === "phone" ? "tel" : "text"} autoComplete={{name:"name",email:"email",phone:"tel"}[key]} aria-required="true" disabled={pending}/></Field>)}
    {([ ["interest","O que você busca?",INTERESTS], ["experience","Qual é sua experiência com capelania?",EXPERIENCES], ["area","Em qual área da capelania você atua ou deseja atuar?",AREAS] ] as const).map(([key,label,options]) => <Field key={key} id={`f-${key}`} label={label} error={form.error(key)}><select {...form.field(key)} disabled={pending} aria-required="true"><option value="">Selecione uma opção</option>{options.map(value=><option key={value} value={value}>{key === "area" && value !== "Ainda estou descobrindo" ? `Capelania ${value}` : value}</option>)}</select></Field>)}
    <div className="bot-field" aria-hidden="true"><label htmlFor="community-website">Site pessoal</label><input id="community-website" tabIndex={-1} autoComplete="off" value={form.values.website} onChange={e=>form.set("website",e.target.value)}/></div>
    <p className="small">A Academia da Capelania usará seu nome, e-mail, WhatsApp e informações de atuação para registrar seu interesse e organizar o atendimento. Leia a <a href="/privacy">política de privacidade</a>.</p>
    <Field id="f-privacy" label="Ciência sobre o uso dos dados" error={form.error("privacy")}><select {...form.field("privacy")} disabled={pending} aria-required="true"><option value="">Selecione</option><option value="yes">Li e compreendi como meus dados serão utilizados</option></select></Field>
    {error && <p className="field-error" role="alert">{error}</p>}
    <p className="small">Para enviar, preencha nome, e-mail válido e WhatsApp com código de área.</p>
    <Button type="submit" disabled={!contactReady(form.values)} pending={pending} pendingLabel="Enviando solicitação…">{COMMUNITY_JOIN_LABEL}</Button>
    <p className="small muted">Após o envio, você será direcionado à plataforma para responder às perguntas obrigatórias.</p>
  </form>;
}
