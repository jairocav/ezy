import {useQuery} from '@tanstack/react-query';
import {Link} from '@tanstack/react-router';
import {api, read} from './api';
import {Button} from './ui';
import type {Abilities, Viewer} from '../lib/types';

type Contact = {id: number; name: string; area: string | null; stage: string; createdAt: string; nextAction: string; nextActionAt: string | null; owner: string};
type Group = {contacts: Contact[]; hasMore: boolean};
type Overview = {recent: Group; invitations: Group; followups: Group};
const date = (value: string) => new Intl.DateTimeFormat('pt-BR', {dateStyle: 'short', timeZone: 'UTC'}).format(new Date(value));
const groups = [
  {key: 'recent', title: 'Contatos recentes', description: 'Pessoas cadastradas mais recentemente no CRM.', empty: 'Ainda não há contatos cadastrados.'},
  {key: 'invitations', title: 'Solicitações de convite', description: 'Contatos que solicitaram ou autorizaram um convite. O envio é realizado pela equipe.', empty: 'Nenhuma solicitação de convite registrada.'},
  {key: 'followups', title: 'Próximos atendimentos', description: 'Contatos com data agendada, começando pelos mais antigos. Inclui atendimentos em atraso.', empty: 'Nenhum atendimento agendado. Defina a data do próximo contato no CRM.'},
] as const;

export default function CrmOverview() {
  const me = useQuery({queryKey: ['me'], queryFn: () => read<{viewer: Viewer; abilities: Abilities}>(api.me.$get())});
  const allowed = !!me.data?.abilities.viewCrm;
  const overview = useQuery({queryKey: ['crm', 'overview'], enabled: allowed, queryFn: () => read<Overview>(api.crm.overview.$get())});
  const data = overview.data;
  const today = new Date().toISOString().slice(0, 10);
  if (me.isPending) return <p role="status">Carregando visão geral…</p>;
  if (me.error) return <section className="app-card"><p role="alert">Não foi possível verificar seu acesso.</p><Button pending={me.isFetching} pendingLabel="Verificando…" onClick={() => void me.refetch()}>Tentar novamente</Button></section>;
  return <div className="app-page">
    <div className="app-page-head"><div><h2>Olá, {me.data?.viewer.name || 'bem-vindo'}!</h2><p>Acompanhe os contatos e organize os próximos passos do atendimento.</p></div>{allowed && <Link className="button" to="/crm">Abrir CRM</Link>}</div>
    {me.data?.viewer.preview && <p className="notice">Prévia do editor: os dados e as alterações deste ambiente são separados do site publicado.</p>}
    {!allowed ? <section className="app-card"><h3>Seu espaço na comunidade</h3><p>O acompanhamento de contatos está disponível apenas para a equipe autorizada.</p><Link className="button ghost" to="/uploads">Meus arquivos</Link></section> : <>
      {overview.isPending ? <p role="status">Carregando contatos e atendimentos…</p> : overview.error ? <section className="app-card"><p role="alert">Não foi possível carregar o resumo do CRM. Tente novamente.</p><Button pending={overview.isFetching} pendingLabel="Carregando…" onClick={() => void overview.refetch()}>Tentar novamente</Button></section> : data && <>
        <div className="stat-grid">{groups.map(group => <Link key={group.key} className="stat stat-link" to="/crm"><p className="stat-label">{group.title}</p><p className="stat-value">{data[group.key].contacts.length}{data[group.key].hasMore ? '+' : ''}</p><p className="stat-hint">{data[group.key].hasMore ? 'Há mais registros no CRM' : 'Registros disponíveis'}</p></Link>)}</div>
        {groups.map(group => {
          const entries = data[group.key].contacts;
          return <section className="app-card" key={group.key}>
            <div className="app-card-head"><h3>{group.title}</h3><Link to="/crm">Ver no CRM →</Link></div><p>{group.description}</p>
            {!entries.length ? <div className="app-empty"><p>{group.empty}</p><Link className="button ghost" to="/crm">Acessar contatos</Link></div> : <div className="crm-table-scroll"><table className="app-table"><thead><tr><th>Nome</th><th>{group.key === 'followups' ? 'Próxima ação' : 'Área de capelania'}</th><th>{group.key === 'followups' ? 'Data do contato' : 'Cadastro'}</th><th>{group.key === 'followups' ? 'Responsável' : 'Etapa'}</th></tr></thead><tbody>{entries.map(contact => <tr key={contact.id}><td>{contact.name}</td><td>{group.key === 'followups' ? contact.nextAction || 'Definir próxima ação' : contact.area || 'Não informada'}</td><td>{date(group.key === 'followups' ? contact.nextActionAt! : contact.createdAt)}{group.key === 'followups' && contact.nextActionAt!.slice(0,10) < today && <span className="muted"> · Em atraso</span>}</td><td>{group.key === 'followups' ? contact.owner || 'Sem responsável' : contact.stage}</td></tr>)}</tbody></table></div>}
          </section>;
        })}
      </>}
    </>}
  </div>;
}
