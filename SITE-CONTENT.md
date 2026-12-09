# Capelania Saúde da Alma — site e CRM

## Páginas públicas
- `/`: proposta da escola, programas, apresentação do professor Jairo Cavalcante, história ilustrativa e matrícula.
- `/programas`: três propostas de formação, conteúdo por semana, formato, duração e preços demonstrativos.
- `/professores`: apresentação de Jairo Cavalcante, único professor. A biografia, as qualificações, a experiência e a filosofia de ensino foram fornecidas pelo professor em sua apresentação atualizada. Nenhum retrato fictício representa o professor.
- `/historias`: situações ilustrativas de aplicação do aprendizado, claramente identificadas.
- `/matriculas`: orientações e perguntas frequentes expansíveis.
- `/blog`: publicações reais da comunidade, busca e paginação.
- `/contato`: orientações e espaço para canais oficiais.
- `/ebook`: questionário e acesso ao e-book real **Quatro Ferramentas de Relacionamento do Capelão Hospitalar**, de 19 páginas. A página está ativa.

## Identidade e acessos
As cores oficiais estão em `DESIGN.md`: títulos azul-marinho, botões azul institucional,
superfícies claras e detalhes dourados e azul luminoso. O site continua claro.
A Área do aluno fica destacada no desktop e fora do menu recolhido no celular.
`/join` e `/login` continuam sendo páginas da plataforma; nenhum login próprio foi criado.
A marca e o blog continuam usando os helpers do starter em `src/platform/` e `src/server/`.

## CRM
- Painel: `/portal/crm`. Permissão `community:member:read` para consultar e
  `community:member:update` para editar ou incorporar membros.
- Configurações: `/portal/crm/ebook`, exige também `community:site:update`.
- O formulário registra nome, e-mail, WhatsApp opcional, objetivo, experiência e área.
  A autorização opcional para convite por e-mail é separada e começa desmarcada.
- Reenvios anônimos não alteram informações nem consentimentos de um contato existente.
- E-mails ficam no banco e não são expostos ao navegador ou ao painel.
- O CRM tem filtros por nome/origem/etapa/área, notas, responsável e próxima ação/data.
- O clique no arquivo é registrado; não significa download completo ou leitura.
- O diretório é incorporado em lotes de até 24 membros: primeiro ao abrir o CRM,
  demais pelo botão. Membros autenticados que visitam o site também são registrados.
  Não há cron, webhook de cadastro ou sincronização contínua fora dessas visitas.
- Solicitar o e-book não cria conta nem matrícula. Ser membro não comprova matrícula
  em curso. A identificação de membros usa profileId; leads não são unidos por nome/e-mail.
- O convite tem modelo editável e copiável, mas **não há envio automático**: o Site
  não tem endpoint autorizado de envio e não pode chamar provedores externos.
  Uma solução compatível da plataforma ainda é necessária, inclusive para verificar
  destinatários e evitar convidar quem já entrou na comunidade.

## PDF configurado
Link fornecido pelo proprietário e verificado sem login:
https://drive.google.com/file/d/1kKw7RO6lBclDxfrJoWE_E7N1FRVCBXwA/view?usp=sharing

A leitura abre no Google Drive, onde o visitante pode baixar o PDF. O servidor do
Site não chama o Google Drive. O link foi salvo no banco de prévia e também é o padrão
inicial no código para a primeira publicação, quando a tabela de configurações ainda
não tiver uma linha. Configurações salvas no painel prevalecem sobre esse padrão.

## Ainda substituir ou confirmar
1. Preços, datas, carga horária, formatos e conteúdos oficiais em `src/content/academy.ts`.
2. Condições de certificação, pagamento, requisitos e cancelamento no FAQ.
3. Foto real do professor em `src/content/teacher.ts`.
4. Histórias ilustrativas por depoimentos autorizados em `/historias` e na página inicial.
5. E-mail institucional, WhatsApp e horários reais na página de contato.
6. Automação de e-mail compatível com a plataforma, antes de prometer convites enviados.

## Validação e publicação
- Migração aditiva aplicada ao banco de prévia. A plataforma aplica em produção no Publish.
- Testes: `node --test tests/crm-validation.test.mjs`.
- Testados em prévia: captação desativada/ativa, configuração, validação, consentimento
  opcional, gravação, reenvio sem sobrescrita, acesso ao arquivo, filtros e edição do CRM.
- Navegação mobile verificada em 320, 390 e 768 pixels, sem transbordamento horizontal.
- Tipos TypeScript e build verificados, com cache Vite separado para preservar o Preview.
- O Preview usa o perfil administrativo fictício da plataforma; permissões e sessões
  reais precisam ser conferidas no site publicado.
- Registros fictícios de teste removidos. Nenhum e-mail enviado.
- O proprietário publica pelo editor; nada foi publicado automaticamente.

Acesso administrativo: link permanente “Área administrativa · CRM” no rodapé; atalho no menu para visitantes com permissão. `/portal/crm` exige a sessão da comunidade e permissão de leitura de membros; edição exige também atualização de membros. `/portal/crm/ebook` permite configuração a quem também pode atualizar o site. Textos e valores das páginas públicas continuam sendo editados neste projeto/editor; o CRM não é um editor geral do site.

## Catálogo substituído
Somente quatro cursos, na ordem fornecida pelo proprietário: Capelania Atípica; Capelania Saúde da Alma; Capelania Hospitalar; Formação do Capelão de Saúde da Alma. Conteúdo centralizado em `src/content/academy.ts`, com detalhes na página Programas e resumos na inicial. Preços regulares/de lançamento são propostas comerciais sinalizadas; não há checkout nem lista de interesse fictícia. Aguardam confirmação: datas, condições definitivas, links de inscrição/pagamento e capas oficiais. Fotos atuais são ilustrativas.

Foto oficial de Jairo recebida pelo proprietário e instalada em `public/images/professor-jairo-cavalcante.png`, exibida na página Professor e na inicial. Substitui a pendência anterior de retrato.
