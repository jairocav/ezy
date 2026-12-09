import {useState} from 'react';
import {Button, Field, rules, useForm} from '../portal/ui';
export default function AtipicaEnrollment() {
  const [opened, setOpened] = useState(false);
  const [ready, setReady] = useState('');
  const form = useForm({name: '', message: ''}, {
    name: [rules.required('Informe seu nome.'), rules.minLength(2, 'Use pelo menos 2 caracteres.'), rules.maxLength(100, 'Use até 100 caracteres.')],
    message: [rules.required('Escreva o que gostaria de saber sobre o curso.'), rules.minLength(5, 'Descreva sua dúvida com pelo menos 5 caracteres.'), rules.maxLength(1000, 'Use até 1.000 caracteres.')],
  }, 'atipica');
  return <div className="enrollment-content">
    <div className="choices">
      <article><span className="eyebrow">QUERO COMEÇAR</span><h3>Fazer minha matrícula</h3><p>Acesse a página do curso e confira as condições para dar o próximo passo.</p><a className="lp-button" href="https://www.academia.capelaniasaudedaalma.com.br/courses/capelaniaatipica">Ir para o curso</a></article>
      <article><span className="eyebrow">QUERO CONVERSAR</span><h3>Tirar minhas dúvidas</h3><p>Conte o que precisa saber. Nossa equipe pode orientar você pelo WhatsApp.</p><Button className="lp-button secondary" aria-expanded={opened} aria-controls="atipica-form" onClick={() => setOpened(!opened)}>{opened ? 'Fechar formulário' : 'Pedir informações'}</Button></article>
    </div>
    {opened && <form id="atipica-form" className="info-form" noValidate onSubmit={form.submit(values => {
      const message = `Olá! Tenho interesse no curso de Capelania Atípica.\n\nNome: ${values.name.trim()}\nPedido de informações: ${values.message.trim()}`;
      const url = `https://wa.me/5521987342393?text=${encodeURIComponent(message)}`;
      setReady(url);
      window.open(url, '_blank', 'noopener,noreferrer');
    })}>
      <h3>Como podemos ajudar você?</h3>
      <Field label="Seu nome" id="atipica-name" error={form.error('name')} hint="Como você gostaria de ser chamado(a)?"><input {...form.field('name')} autoComplete="name" placeholder="Digite seu nome" /></Field>
      <Field label="O que você gostaria de saber?" id="atipica-message" error={form.error('message')} hint="Escreva sua dúvida em até 1.000 caracteres."><textarea {...form.field('message')} rows={4} placeholder="Quero saber mais sobre a matrícula e o funcionamento do curso…" /></Field>
      <p className="fine">O WhatsApp abrirá com seu nome e sua mensagem. Você confere e toca em enviar para iniciar a conversa.</p>
      <Button type="submit" className="lp-button">Continuar no WhatsApp</Button>
      {ready && <p role="status">Sua mensagem está pronta. Se o WhatsApp não abriu, <a href={ready} target="_blank" rel="noopener noreferrer">abra a conversa aqui</a>.</p>}
    </form>}
    <noscript>Para pedir informações, ative o JavaScript ou <a href="https://wa.me/5521987342393">fale com nossa equipe no WhatsApp</a>.</noscript>
  </div>;
}
