import {useEffect, useRef, useState} from 'react';
import {Button, Field, useForm} from '../portal/ui';
import {contactError, contactWhatsAppUrl, type ContactValues} from '../lib/contact';
const initial: ContactValues = {name: '', phone: '', reason: ''};
const schema = {
  name: [(value: string) => contactError('name', value)],
  phone: [(value: string) => contactError('phone', value)],
  reason: [(value: string) => contactError('reason', value)],
};
export default function ContactForm() {
  const form = useForm(initial, schema);
  const busy = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    const reset = () => {busy.current = false; setPending(false);};
    window.addEventListener('pageshow', reset);
    return () => window.removeEventListener('pageshow', reset);
  }, []);
  return <form className="form ebook-form-card" noValidate onSubmit={form.submit(values => {
    if (busy.current) return;
    busy.current = true; setPending(true); setError('');
    try {window.location.assign(contactWhatsAppUrl(values));}
    catch {busy.current = false; setPending(false); setError('Não foi possível abrir o WhatsApp. Tente novamente.');}
  })}>
    <Field id="f-name" label="Nome completo (obrigatório)" error={form.error('name')}><input {...form.field('name')} autoComplete="name" aria-required="true" disabled={pending} /></Field>
    <Field id="f-phone" label="WhatsApp com DDD (obrigatório)" error={form.error('phone')}><input {...form.field('phone')} type="tel" autoComplete="tel" placeholder="(21) 98765-4321" aria-required="true" disabled={pending} /></Field>
    <Field id="f-reason" label="Motivo do contato (obrigatório)" error={form.error('reason')} hint="Conte como podemos ajudar. Use até 1.000 caracteres."><textarea {...form.field('reason')} rows={5} aria-required="true" disabled={pending} /></Field>
    {error && <p className="field-error" role="alert">{error}</p>}
    <Button type="submit" pending={pending} pendingLabel="Abrindo WhatsApp…">Falar com a equipe pelo WhatsApp →</Button>
    <p className="small">Você será direcionado ao WhatsApp +55 21 98734-2393 com a mensagem preenchida. Revise e toque em enviar para concluir o contato.</p>
  </form>;
}
