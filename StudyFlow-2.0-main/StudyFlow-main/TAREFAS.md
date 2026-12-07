# StudyFlow — Lista de tarefas

Atualizada conforme as tarefas forem resolvidas.
Legenda: `[x]` feito · `[ ]` a fazer · `[~]` em andamento

Última atualização: 07/12/2026

---

## Fase atual: o que dá para fazer SEM servidor, banco e IA

### A. Ajustes rápidos
- [x] **A1. Sessão fecha com o navegador** — feito em 23/11/2026.
- [x] **A2. Cartão da prefeitura no menu lateral** — feito em 23/11/2026.
- [x] **A3. Menu da engrenagem** — feito em 23/11/2026.
- [x] **A4. Dados de exemplo** — feito em 23/11/2026.
- [x] **A5. Leitores de PDF e Word e fontes sem site externo** — feito em 23/11/2026.

### B. Navegação no celular
> Decisão de 23/11/2026: o projeto será **só web** (sem app instalável/PWA). Em troca, a experiência no celular pelo navegador tem que ser tão boa quanto a de um app.
- [x] **B1. Barra de navegação inferior** — feito em 23/11/2026.
- [x] **B2. Barra do topo enxuta** — feito em 23/11/2026.
- [x] **B3. Revisar cada tela no celular** — feito em 23/11/2026.
- [x] **B4. Lembretes** — feito em 23/11/2026.

### C. LGPD e textos legais (rascunhos para o jurídico da prefeitura revisar)
- [x] **C1. Termo de uso** — rascunho feito em 23/11/2026 (`termos.html`). Falta revisão jurídica.
- [x] **C2. Política de privacidade** — rascunho feito em 23/11/2026 (`privacidade.html`). Falta revisão jurídica e do Encarregado (DPO).
- [x] **C3. Aceite no primeiro acesso** + modelo de autorização dos responsáveis — feito em 23/11/2026 (`js/aceite.js`, `autorizacao-responsaveis.html`).
- [~] **C4. Preencher os trechos em amarelo** — em 07/12/2026 preenchido o que é público (CNPJ, endereço, contatos, Encarregado, comarca, servidor). **Falta a Prefeitura**: a base legal, o acordo por escrito com o RExLab/UFSC (que já concordou em responder pelo servidor), o fornecedor de IA, os dois prazos de guarda e o endereço definitivo do site.

### D. Telas para a apresentação (com dados de exemplo, prontas para ligar no banco depois)
- [x] **D4. Uma conta por função** (aluno, professor, gestão da Secretaria e admin com tudo) — feito em 30/11/2026.
- [x] **D1. Painel do professor** — feito em 23/11/2026 (`professor.html`).
- [x] **D2. Painel da Secretaria de Educação** — feito em 23/11/2026 (`secretaria.html`).
- [x] **D3. Cadastro de alunos em lote** — feito em 23/11/2026 (`cadastro.html`).

### E. Qualidade
- [~] **E2. Teste em celulares** (Android e iPhone) e navegadores (Chrome, Edge, Firefox, Safari). iPhone/Safari ok em 23/11/2026; falta Android e Firefox.
- [x] **E3. Preparar a troca para o banco** — feito em 30/11/2026 (`js/auth.js`).

---

## Servidor e banco (na VPS: PostgreSQL + API em Python)
> Decisão de 30/11/2026: o banco fica na própria VPS (PostgreSQL + um programa pequeno em Python), no lugar do Supabase. Feito em partes.
- [x] **F1. Banco e API no servidor** — feito em 30/11/2026 (`servidor/api/`), com cópia de segurança diária.
- [x] **F2. Login de verdade** — no ar em 30/11/2026. As 4 contas estão no banco real **sem senha**: o dono define a de cada uma com `contas.py senha MATRÍCULA` (ver Feito).
- [x] **F3. Dados do aluno no banco** (no ar em 07/12/2026, ver Feito).
- [x] **F4. Painéis no banco** (no ar em 07/12/2026, ver Feito).
- [x] **F5. Cadastro que cria as contas** (no ar em 07/12/2026, ver Feito).
- [x] **F6. Professores e Secretaria** (no ar em 07/12/2026, ver Feito).
- [x] "Esqueceu a senha?" e "Alterar senha" (no ar em 07/12/2026). Quem esquece pede uma senha nova à secretaria.
- [ ] IA de verdade no Assistente, com limites de uso e regras para menores; anexo de arquivos no chat.
- [ ] Cópia do banco fora da VPS (backup da Hostinger ou outro lugar) — hoje as cópias diárias ficam só no próprio servidor.
- [~] **Colocar online** — no ar em 30/11/2026 numa VPS da Hostinger (AlmaLinux 10), em `https://gabrielcaio.tech` (HTTPS desde 30/11/2026). Aberto a todos desde 07/12/2026 (sem a senha extra da demonstração). Falta o endereço `.gov.br`.
- [ ] Piloto com uma turma.

## Pendências com a prefeitura
- [ ] Data da apresentação.
- [ ] Quem paga as contas (servidor e IA).
- [ ] Endereço `studyflow.santarosadosul.sc.gov.br`.
- [x] Responsável pela LGPD — Encarregado confirmado em 07/12/2026: Diego Oliveira Hergesell (Portaria 289/2025). Nome nos textos, publicado em 07/12/2026; contato pela Ouvidoria.
- [ ] Brasão oficial em alta resolução e versão oficial da Idebinha.

---

## Feito
### 23/11/2026
- **A1. Sessão fecha com o navegador** — a sessão saiu do `localStorage` e foi para o `sessionStorage` (`js/auth.js`). Fechou o navegador, precisa entrar de novo. Os dados do aluno continuam salvos. Efeito colateral: abrir o app numa aba nova também pede login.
- **A2. Cartão da prefeitura** — brasão, "Prefeitura Municipal de Santa Rosa do Sul" e a faixa vermelho-amarelo-vermelho, acima do cartão do usuário (`js/layout.js`, `css/app.css`). No celular ele fica escondido (o menu vira barra no topo).
- **A3. Menu da engrenagem** — Meu perfil, Configurações, Modo escuro (com interruptor) e Sair. Funciona com mouse e teclado (setas, Home/End, Esc devolve o foco). Fecha ao clicar fora.
- **A4. Dados de exemplo só na conta de demonstração** — contas com `demo: true` em `data/contas.js` (a `admin`) começam com eventos, planos, metas, conversas e a Idebinha no nível 8. As outras começam vazias, com a Idebinha no nível 1 e os 3 itens grátis. Criada a conta de teste `aluno` (senha em `data/contas.js`) para ver o app como aluno novo.
- **A5. Nada de sites externos** — `pdf.js` 3.11.174, `mammoth` 1.6.0 e as fontes Inter e Outfit (que vinham do Google Fonts) agora ficam na pasta `vendor/`, com as licenças (Apache-2.0, BSD-2 e SIL OFL). O app não faz mais nenhuma requisição fora do próprio endereço: funciona sem internet (base para o PWA) e não envia o IP do aluno a terceiros. Testado: leitura de PDF e de Word funcionando.
- **Decisão: projeto só web, sem PWA** — o antigo bloco B (manifest, service worker) saiu; virou "Navegação no celular".
- **B1. Barra de navegação inferior** — no celular (até 760 px) os 4 itens ficam numa barra fixa embaixo, com ícone, nome ("Assistente" no lugar de "Assistente de IA") e um tracinho em cima do item ativo. Respeita a área da barra de gestos do iPhone. O conteúdo e os avisos sobem para não ficar atrás dela. No computador nada mudou.
- **B2. Barra do topo enxuta** — no celular: logo + "StudyFlow" à esquerda, avatar (abre o perfil) e engrenagem (abre o menu da conta) à direita. A barra antiga, que rolava para o lado, saiu.
- **B3. Revisão das telas no celular** — novo arquivo `css/celular.css`, carregado por último em todas as páginas (vale para celular e tablet de toque):
  - Tudo o que se toca tem pelo menos 44 × 44 px (filtros, "Comprar", "Resgatar", enviar/anexar do chat, interruptores, "x" do histórico...). Links de texto ("← Mascote", "Ver todas", "Esqueceu a senha?") ganharam uma área de toque invisível maior, sem mudar o visual.
  - Campos com letra de 16 px: o iPhone não dá mais zoom sozinho ao tocar num campo.
  - Janelas (modais) usam a altura real da tela (desconta a barra de endereço), ocupam a largura toda e rolam por dentro quando são altas.
  - Assistente: corrigido um bug em que o chat encolhia para 232 px no celular e no tablet. Agora o chat preenche a tela entre as duas barras, com o campo de digitar sempre visível.
  - Conferido em 360, 375 e 414 px: nenhuma tela vaza para o lado. Os dias do calendário ficam com 38 × 69 px (a largura vem das 7 colunas). No computador nada mudou.
- **Testado num iPhone de verdade** pelo Wi-Fi (`http://192.168.0.111:5500`) — funcionando.
- **Idebinha redesenhada como capivara** (estava parecendo um ursinho) — `js/idebinha.js`: cabeça quadradona, focinho largo e mais escuro quase da largura da cabeça, narinas grandes no alto do focinho, boca em "Y", orelhas pequenas no alto e olhos com pálpebra meio caída (o olhar tranquilo de capivara). Corpo e acessórios da loja continuam nos mesmos lugares; conferidos todos os 21 itens. Muda em todas as telas (Mascote, Loja, Perfil).
- **Idebinha com visual 3D** (estilo "massinha") — luz vindo do alto à esquerda, degradês que dão volume à cabeça, corpo, focinho, orelhas e patas, sombra da cabeça no corpo e do focinho na cara, brilhos no alto da cabeça e nos olhos, bochechas esfumadas, sombra no chão e uma sombrinha embaixo de cada acessório. Continua sendo desenho em SVG: leve, funciona em qualquer celular e os 21 acessórios seguem funcionando. Conferido no tema claro e escuro.
  - **Mais feminina** — saiu o olhar de pálpebra caída (parecia brava/masculina). Agora: olhos grandes e brilhantes com cílios, bochechas mais rosadas, narinas menores, boquinha delicada com linguinha rosa, pelo num tom mais claro e quente e uma florzinha rosa na orelha (fica por baixo dos chapéus da loja).
- **Idebinha — estilo final escolhido: "Ovinho"** (substitui o 3D e as versões anteriores). Escolhido numa página de prévia (`previa-idebinha.html`, pode ser apagada) entre 4 estilos e depois 4 formatos. Contorno escuro e cores chapadas, no mesmo estilo do mascote do Figma; cabeça em forma de ovo, focinho oval com narinas no alto, olhos grandes com cílios, bochechas rosadas, orelhinhas com o rosa de dentro e laço rosa fixo (some quando ela usa o "Laço rosa" da loja). Todos os 21 acessórios conferidos.
  - `previa-idebinha.html` apagado depois da escolha.
  - Ideia para depois: um modelo 3D de verdade (que gira) exigiria modelagem por um artista e refazer os acessórios em 3D — vale considerar junto com a versão oficial da Idebinha.
- **B4. Lembretes** — novo `js/lembretes.js`, em todas as telas internas. Funciona enquanto o StudyFlow estiver aberto em alguma aba:
  - **Resumo do dia**: na primeira abertura do dia, "Hoje você tem N compromissos" com os nomes.
  - **Antes de cada evento** com horário: "Daqui a 30 minutos: Prova de Matemática — Prova • Matemática • às 08:00". Antecedência escolhida nas Configurações (10 min a 2 horas).
  - **Fim do Pomodoro** mesmo com o aluno em outra tela ("Abra Estudar para ganhar as moedas").
  - Com a aba visível: aviso dentro do site + bipe (se o som estiver ligado). Com a aba escondida: notificação do navegador, se o aluno permitir (botão "Permitir" nas Configurações).
  - Cada lembrete aparece uma vez só, mesmo com várias abas abertas.
  - Configurações → nova seção "Lembretes": ligar/desligar, antecedência, permissão de notificação (mostra se está permitida, bloqueada ou indisponível) e botão "Testar". Vem ligado por padrão.
  - **Limite conhecido**: notificações fora do site só funcionam em endereço seguro (https ou localhost). No celular pelo IP do Wi-Fi (`http://192.168.0.111`) e no iPhone (que só libera notificação para app instalado) os lembretes aparecem **dentro do site**. Quando o site estiver no ar com https, funciona no Android e no computador.
  - Não testado: a notificação do sistema de verdade (o navegador de testes bloqueia). Testados: aviso no site, resumo do dia, antecedência, fim do Pomodoro em outra tela e não repetir.
- **Bloco C — textos de LGPD (rascunhos para o jurídico)**. Todos com o aviso "Rascunho para revisão jurídica" e os trechos que só a Prefeitura sabe destacados em amarelo. Abrem sem login, funcionam no celular e no tema escuro.
  - **`termos.html` — Termos de Uso**: resumo fácil para o aluno + 10 itens (o que é, quem pode usar, conta e senha, uso adequado/bullying, Assistente pode errar e hoje é demonstração, moedas sem valor em dinheiro, materiais enviados, disponibilidade, mudanças, contato e leis — ECA, LGPD, Marco Civil).
  - **`privacidade.html` — Política de Privacidade**: resumo fácil + controlador e Encarregado, tabela de dados usados, o que NÃO coletamos, finalidades, base legal (LGPD art. 7º III e 23, melhor interesse art. 14), onde os dados ficam hoje (só no aparelho, sem scripts de terceiros) e quando houver servidor/IA, compartilhamento, prazos, segurança, direitos do art. 18 (já com os botões Baixar/Apagar), mudanças.
  - **`autorizacao-responsaveis.html` — termo para os pais**, pronto para imprimir (botão "Imprimir"; o aviso de rascunho não sai na impressão): ciência + autorização separada para o StudyFlow e para o Assistente com IA, revogável.
  - **Aceite no primeiro acesso** (`js/aceite.js`): janela de boas-vindas com 4 regrinhas, links para os textos e a caixa "Li e concordo… meu responsável sabe que eu uso o StudyFlow". Não fecha com Esc nem clicando fora; "Começar" só libera com a caixa marcada; "Sair" encerra a sessão. Guarda versão e data do aceite; se a versão dos Termos mudar (`VERSAO` em `js/aceite.js`), todo mundo aceita de novo com o título "Os Termos foram atualizados". Os lembretes esperam o aceite.
  - Links: tela de login (rodapé "Termos de Uso · Privacidade") e Configurações → Privacidade e dados.
  - Importante: são rascunhos técnicos; a validade jurídica depende da revisão da Procuradoria da Prefeitura.
- **Bloco D — telas de gestão** (com dados de exemplo, prontas para ligar no banco):
  - **Perfis de acesso** (`data/contas.js` → `acessos`): conta nova `professor` (senha no mesmo arquivo) com "Minhas turmas"; a `admin` tem também "Painel da rede" e "Cadastro de alunos". O `aluno` agora é do 5º ano A da EM Ipê Amarelo (exemplo). Menu: seção "Gestão" na lateral (computador) e no menu da engrenagem (celular). Quem não tem acesso volta ao calendário (`Auth.exigir`) — **só conferência no navegador; a segurança de verdade virá das regras do banco**.
  - **`js/rede.js`** — única fonte de dados das telas de gestão: 5 escolas, 20 turmas e ~390 alunos **fictícios** (sempre os mesmos), todas as funções já devolvem Promise como um banco. Com o Supabase, troca-se só este arquivo. O "Aluno Teste" aparece no 5º ano A com a atividade real dele neste navegador.
  - **D1 `professor.html` — Minhas turmas**: troca de turma, indicadores (ativos na semana, precisam de atenção, sessões de foco, progresso médio), tabela de alunos ordenada por quem precisa de atenção (nunca entrou / 7+ dias sem entrar / planos atrasados / em dia) com filtro, e **evento para a turma**: aparece no calendário e nos lembretes de todos os alunos da turma, com selo "Turma" e sem poder apagar. Professor cancela pela lista. Testado ponta a ponta (professor cria → aluno vê na agenda e recebe lembrete).
  - **D2 `secretaria.html` — Painel da rede**: só números agregados, sem nomes (LGPD). Indicadores da rede, barras de alunos ativos por escola (laranja abaixo de 60%), "turmas que precisam de apoio", tabela por escola que abre as turmas, e **Baixar planilha** (CSV que abre direto no Excel em português).
  - **D3 `cadastro.html` — Cadastro em lote**: baixar modelo, enviar CSV (arrastar ou escolher) ou colar linhas. Aceita `;` `,` ou tab, aspas, arquivo do Excel em UTF-8 ou Windows-1252, títulos com ou sem acento. Confere: campos vazios, matrícula inválida/repetida/já cadastrada, escola fora da rede, turma que não existe na escola (e lista as que existem), aviso de nome incompleto. Salva só as linhas prontas. Hoje guarda no navegador; com o servidor, cria as contas e senhas.
  - Também: o último acesso de cada conta é registrado (aparece para o professor); corrigido o "Nível 1" que aparecia na conta de demonstração no primeiro carregamento.
- **Escolas reais da rede** em `js/rede.js`: EMEB Governador Pedro Ivo Campos, EMEB Alzira Ramos de Souza, EMEB Professor Hercílio de Faveri e EMEB Ana Régis Arantes, com turmas do 1º ao 9º ano (40 turmas, ~870 alunos). **As turmas, professores e alunos continuam fictícios** até o banco chegar (a quantidade real de turmas por escola precisa vir da Secretaria). Contas de teste `aluno` e `professor` agora são do 8º ano da EMEB Pedro Ivo.
- **Ranking da turma** (`ranking.html`, `js/ranking.js`, `css/ranking.css`) — **nova aba do app** (5ª do menu: Calendário, Mascote, Assistente, Estudar, Ranking; no celular, 5 itens na barra de baixo):
  - **Cada turma tem o seu ranking**: só os colegas da mesma turma competem entre si, sem misturar turmas ou escolas. O aluno vê o da turma dele; o professor escolhe entre as turmas dele.
  - (A primeira versão era por série, juntando turmas e escolas; foi trocada a pedido em 23/11/2026.)
  - Pontos só por estudo: sessão de foco +10, dia de plano concluído +15, conquista +20, meta da semana +5, cada dia da sequência +5 (perguntas ao Assistente não contam).
  - Pódio com os 3 primeiros, lista até o 10º e a posição do aluno com "faltam X pontos para passar Fulano".
  - **Cuidado com menores**: só primeiro nome + inicial ("Maria S."); não mostra "de N alunos" para ninguém se ver como último; quem nunca entrou não aparece; o aluno pode **sair do ranking** em Configurações → Privacidade ("Aparecer no ranking").
  - Para decidir com a Prefeitura: zerar os pontos a cada bimestre (mais justo para quem chega depois) e se o ranking vale prêmio/reconhecimento na escola.

### 30/11/2026
- **Lista revisada** — a tarefa E1 (acessibilidade) saiu da lista, a pedido. A apresentação ainda não tem data (o "7/12" foi retirado; segue em "Pendências com a prefeitura").
- **E3. Camada `Dados` pronta para o banco** (`js/auth.js`) — continua funcionando só no navegador (não há servidor, banco nem IA), mas a troca agora é num lugar só:
  - **Armazém**: um objeto diz *onde* os dados ficam. Hoje é o `ArmazemLocal` ("Neste navegador"). Com o banco, troca-se a linha `var Armazem = ArmazemLocal` por um armazém do servidor. Há um **modelo comentado para o Supabase** no fim do arquivo (tabela `dados_aluno`, uma linha por chave, com regra de acesso "cada um só vê as próprias linhas").
  - **As telas não mudam**: `Dados.ler` e `Dados.salvar` continuam respondendo na hora, a partir da cópia no aparelho. Cada mudança entra numa **fila de envio** (guardada no aparelho; junta várias mudanças num envio só). Se a internet cair, tenta de novo, cada vez esperando mais (até 1 min), e envia também ao voltar a internet, ao trocar de página e na próxima visita.
  - **Login** (`Auth.entrar`) agora devolve uma Promise, como vai ser com o servidor. A tela de login espera e depois baixa os dados do aluno (`Dados.sincronizar`), mostrando "Carregando seus dados..." e uma mensagem se a internet falhar.
  - **Sair** tenta enviar o que faltar (até 3 s). Com o servidor, apaga a cópia do aparelho (importante nos computadores da escola) e guarda só o que não subiu, para enviar no próximo login. Hoje, sem servidor, não apaga nada.
  - **Eventos da turma** agora passam por `Dados.eventosDaTurma()` (antes, `js/eventos.js` e `js/lembretes.js` liam o navegador direto).
  - `lembretes-avisados` fica só no aparelho (não vai para o servidor).
  - Testado: login e sair (aluno e admin), as 12 telas sem erro no console, evento da turma chegando ao aluno, celular em 375 px. Com um **servidor de mentira** pelo console (`Dados.usarArmazem`): mudança sem internet fica pendente e sobe quando a internet volta; o download não apaga o que ainda não subiu; sair apaga a cópia e guarda só o pendente.
  - Os dados da conta de teste `aluno` neste navegador foram zerados durante o teste.
  - Fica de fora: `js/rede.js` (gestão e ranking), que já tem a sua própria troca planejada, e `js/tema.js` (configurações de aparência, que são do aparelho).
- **Quatro contas de teste, cada uma com a sua função** (`data/contas.js`; as 4 usam a mesma senha, `admin26`, só para a demonstração):
  - `aluno`: as 5 abas do aluno (Calendário, Mascote, Assistente, Estudar, Ranking). Entra no Calendário.
  - `professor`: só **Minhas turmas** e o **Ranking** das turmas dele. Entra em Minhas turmas.
  - `gestao` (**nova**, fica com a Secretaria Municipal de Educação): só **Painel da rede** e **Cadastro de alunos**. Entra no Painel.
  - `admin`: tudo, ou seja, as telas do aluno (com os dados de exemplo) + a seção "Gestão" com as três telas de gestão.
  - Como funciona: cada conta tem `acessos` (`aluno`, `professor`, `secretaria`). Em `js/auth.js` há a lista de qual tela pede qual acesso (`PAGINAS`); quem abre uma tela que não é sua volta para a própria tela inicial (`Auth.inicio()`). Conta sem `acessos` é tratada como aluno. **Só conferência no navegador; com o servidor, quem garante são as regras do banco.**
  - Menu: professor e gestão têm as telas da função como menu principal (no celular, 2 itens na barra de baixo, que agora divide o espaço conforme a quantidade de abas). Sem nível da Idebinha no cartão do usuário.
  - Perfil e Configurações: para professor e gestão somem as partes do aluno (progresso, conquistas, Idebinha, Pomodoro, Assistente, lembretes, "Aparecer no ranking"), marcadas com `data-so-aluno`. Conquistas e lembretes também não rodam para eles.
  - Perfil: nomes longos (escola, "Secretaria de Educação") agora quebram a linha em vez de serem cortados.
  - Testado: as 4 contas abrem só as telas certas e são devolvidas à tela inicial nas outras; celular (375 px) e computador.
  - (Resolvido em 07/12/2026: professor e Secretaria têm texto próprio na janela de aceite.)
- **Site no ar na VPS** (Hostinger KVM 1, AlmaLinux 10.3, IP 189.24.34.21, domínio `gabrielcaio.tech`, que já apontava para a VPS):
  - Servidor: sistema atualizado; atualizações de segurança automáticas (`dnf-automatic`); firewall ligado só com SSH, HTTP e HTTPS; Nginx servindo `/var/www/studyflow`.
  - SSH: só entra com a chave `studyflow_vps` (do computador de casa); login por senha desligado, inclusive o do root.
  - Arquivos do servidor ficam na pasta `servidor/` (fora do site): `studyflow.conf` (configuração do Nginx) e `publicar.ps1` (envia o site; `-Voltar` volta para a versão anterior). Vão só as páginas `.html` e as pastas `assets`, `css`, `data`, `js` e `vendor`; `TAREFAS.md`, `servidor.py` e as imagens do Figma ficam de fora (dão 404).
  - Proteção da demonstração: quem não está na internet de casa precisa de usuário e senha para abrir o site (o arquivo de senhas ainda está vazio, então hoje só abre de casa). O site também pede para não aparecer no Google.
  - HTML, JS e CSS sempre são conferidos pelo navegador (as edições publicadas aparecem na hora); imagens ficam guardadas por 7 dias.
  - Testado: os 68 arquivos no servidor são iguais aos daqui; as 15 páginas e os arquivos da tela de login respondem; sem senha, de fora, o site recusa (401); pelo IP, vai para o domínio; celular (375 px) sem rolagem para o lado.
- **HTTPS (cadeado)** — certificado gratuito do Let's Encrypt (registrado sem e-mail), válido até 28/02/2027 e renovado sozinho (`certbot-renew.timer`). Tudo vai para `https://gabrielcaio.tech`: `http://`, `www.` e o IP. O navegador passa a exigir HTTPS neste domínio (HSTS, 1 ano).
  - Testado: os redirecionamentos, as 15 páginas e os arquivos da tela de login pelo HTTPS, e o celular (375 px).
- **F1. Banco e API no servidor** (decisão: PostgreSQL + Python na própria VPS, no lugar do Supabase):
  - PostgreSQL 16 na VPS, só aceitando conexões de dentro dela. Dois bancos: `studyflow` (real) e `studyflow_teste` (para os testes no computador).
  - Tabelas (`servidor/api/migracoes/001_inicial.sql`): escolas (as 4 da rede), turmas, usuários, turmas do professor, sessões, tentativas de login erradas, dados do aluno e eventos da turma. Mudanças futuras no banco entram como novos arquivos nessa pasta (`migrar.py` roda cada um uma vez só).
  - API em Python (Flask + Waitress) em `servidor/api/`. Na VPS roda como serviço `studyflow-api`, com um usuário próprio sem poderes, e o Nginx repassa `https://gabrielcaio.tech/api/` para ela. Por enquanto só tem `/api/saude` (confere se API e banco respondem).
  - Publicar a API: `servidor\publicar-api.ps1` (copia o código, atualiza bibliotecas, aplica as migrações no banco real e reinicia).
  - **Testes no computador agora são com `servidor\api\.venv\Scripts\python servidor\api\dev.py`** (no lugar do `servidor.py`): site + API em `http://localhost:5500`, usando o banco de TESTE da VPS por um túnel SSH. O `.claude/launch.json` já usa ele.
  - **Cópia de segurança** do banco real todo dia às 3h (horário de Brasília), guardando 14 dias em `/var/backups/studyflow` (só root lê). A primeira já foi feita e conferida. Como restaurar: comentário em `servidor/backup/studyflow-backup.sh`.
- **Revisão de segurança (30/11/2026)**:
  - **Corrigido — leitor de PDF** (`js/fontes.js`): o pdf.js 3.11.174 tem a falha CVE-2024-4367 (um PDF preparado podia rodar código na página do aluno). Desligado o recurso que permitia isso (`isEvalSupported: false`). Testado: o texto do PDF continua sendo lido.
  - **Corrigido — eventos da turma** (`js/eventos.js`): o tipo e a prioridade dos eventos que vêm do professor agora só aceitam valores conhecidos (viravam classe CSS sem filtro). Testado com um evento com código no título e no tipo: nada roda, o título aparece como texto.
  - Conferido e ok: só as portas 22, 80 e 443 abertas; SSH só com chave; banco e API só acessíveis de dentro da VPS; TLS 1.2/1.3; sem atualizações de segurança pendentes; textos na tela passam por `Util.escapar`.
  - As duas correções foram publicadas no site em 30/11/2026.
  - **Servidor endurecido (30/11/2026)**:
    - **SELinux ligado (modo ativo)**. Primeiro ficou em modo de observação, com os arquivos reetiquetados e a VPS reiniciada. O único bloqueio foi o Nginx repassando para a API na porta 8000; liberado só isso (porta 8000 marcada como porta web + `httpd_can_network_relay`). A API ficou fora do ar por uns 2 minutos durante o ajuste. Conferido depois com ele ativo: site, API, publicação do site e da API, backup, renovação do certificado e túnel de testes.
    - **Docker desligado e bloqueado** (veio com a VPS e não é usado; ele mexe no firewall por conta própria).
    - **SSH** (`servidor/ssh/00-studyflow.conf`): 3 tentativas por conexão, 30 s para entrar, sem encaminhamento de janelas/agente/túnel reverso; túnel só local (o do `dev.py`).
  - **Ainda falta**: cópia do banco fora da VPS (a Hostinger ainda não tem nenhum backup desta VPS).
- **F2. Login de verdade** (publicado em 30/11/2026):
  - **No ar**: API nova, Nginx com limite de login e site sem `data/contas.js` (dá 404). As 4 contas de teste foram criadas no banco real **sem nenhuma senha** (ninguém entra até o dono definir; a senha antiga deixou de valer). Para definir, no CMD, uma por conta (`admin`, `aluno`, `professor`, `gestao`):
    `ssh -t -i "%USERPROFILE%\.ssh\studyflow_vps" root@189.24.34.21 "cd /opt/studyflow/api && sudo -u studyflow /opt/studyflow/venv/bin/python contas.py senha admin"`
  - Conferido no ar: sem login `/api/eu` recusa (401); login sem o cabeçalho recusado (403); tela de login carrega sem erros e sem a lista de contas. O login com senha no ar não foi testado por mim (não digito senhas no site no ar).
  - O banco de TESTE (computador) continua com a senha antiga de teste nas 4 contas.
  - **Senhas só no servidor**, guardadas com argon2id (não dá para ler de volta). `data/contas.js` **apagado** do site.
  - **Sessão**: cookie que o JavaScript não consegue ler (HttpOnly), só vale para `/api`, só por https, nunca enviado a partir de outro site (SameSite=Strict); some ao fechar o navegador. Vence 12 h depois do login ou 4 h parada. No banco fica só o resumo do código da sessão.
  - **Trava**: 5 senhas erradas na mesma matrícula em 15 min (ou 30 no mesmo endereço de internet) bloqueiam por 15 min; o Nginx também limita o login a 10 tentativas por minuto por endereço. Matrícula que não existe demora o mesmo tanto para responder.
  - Pedidos que mudam algo precisam do cabeçalho `X-StudyFlow` (proteção contra CSRF).
  - Ao abrir qualquer tela, o site confere com o servidor se a sessão ainda vale; se venceu (ou a senha foi trocada / conta desativada), volta para o login com "Sua sessão terminou. Entre de novo.". Sem internet, deixa continuar.
  - `js/auth.js` ganhou `Api.pedir(...)`, que as próximas partes (F3, F4) usam.
  - **Contas**: ferramenta `servidor/api/contas.py` (listar, trocar senha, ativar/desativar, criar as 4 de teste). A senha é pedida sem aparecer na tela. No computador: `dev.py contas listar` (banco de teste).
  - Testado no computador (banco de teste): as 4 contas entram e caem na tela certa, com os mesmos dados de antes (turma, escola, turmas do professor); senha errada recusada; trava na 6ª tentativa; pedido sem o cabeçalho recusado; cookie invisível ao JavaScript; Sair encerra a sessão no servidor; sessão encerrada volta ao login com aviso; as 12 telas abrem sem erro; celular (375 px).
  - **Continua aberto até o F2/F4**: senhas das contas de teste no `data/contas.js` (público) e a regra de quem vê o quê só no navegador.

### 07/12/2026
- **C4. Textos legais preenchidos com dados públicos** (publicado em 07/12/2026; arquivos conferidos no servidor.). Fontes: portal oficial `santarosadosul.atende.net` (Acesso à Informação, Secretaria de Educação e LGPD) e TJSC.
  - Preenchido: CNPJ 80.989.965/0001-98 e endereço; contato do Encarregado pela Ouvidoria (nome a confirmar); contato da Secretaria de Educação; Comarca de Santa Rosa do Sul; servidor (a pedido, sob responsabilidade do RExLab/UFSC, hoje na Hostinger em Campinas/SP; falta confirmar o acordo Prefeitura-RExLab); endereço provisório do site.
  - O e-mail do Encarregado no portal (`@santarosadosul.gov.br`, sem o `.sc`) parece ter erro de digitação, por isso não foi usado.
  - **Corrigido na Política**: dizia que nada ia para servidores, o que deixou de valer com o login novo (F2). Agora explica o que fica no aparelho e no servidor, os registros de acesso e o cookie de login. **Atualizar de novo na F3.**
  - Aceite com versão nova (`js/aceite.js`, 2026-12-07): todos aceitam de novo no próximo acesso.
  - Testado: os três textos no celular (375 px), a Política também no computador, e o pedido de novo aceite.
- **Senha extra da demonstração retirada** (a pedido): o site abre direto no login, de qualquer lugar (`servidor/studyflow.conf`). Antes do piloto, revisar. Testado: site, textos e API abertos; `/api/eu` sem login recusa (401); arquivos internos não abrem; continua fora do Google. Para voltar atrás: `/root/studyflow.conf.com-senha` na VPS.
- **F3. Dados do aluno no banco** (publicado em 07/12/2026; falta o dono testar o login no ar):
  - Os estudos (calendário, planos, metas, Pomodoro, conversas, Idebinha, conquistas, perfil, aceite) ficam no banco do servidor (`servidor/api/dados.py`, migração `003`). O aluno entra de qualquer aparelho e continua de onde parou.
  - Cada conta só lê e grava os próprios dados. Se outra conta entrar em outra aba do mesmo navegador, a aba antiga volta ao login (não mistura dados). Limites: 1 MB por tipo de dado e 5 MB por conta.
  - **Outro aparelho mudou algo**: ao abrir uma tela ou voltar para a aba, o site percebe, baixa e atualiza (sem recarregar se o aluno estiver digitando ou com uma janela aberta). Se dois aparelhos mudarem a mesma coisa ao mesmo tempo, vale a última gravação.
  - **Sem internet**: continua funcionando e envia depois. No login, se os dados não baixarem, o site não abre (para não gravar listas vazias por cima).
  - **Primeiro login depois da mudança**: o que já existia no navegador sobe para o banco, quando o banco ainda não tem (ou tem vazio). Se os dois tiverem, vale o do banco.
  - **Sair** apaga a cópia do aparelho. "Apagar meus dados" apaga também no servidor.
  - Ficam só no aparelho: preferências e o texto dos arquivos anexados aos planos (este **continua no aparelho depois de Sair**; a Política avisa).
  - Corrigido de passagem: salvar o Perfil desfazia a escolha de não aparecer no ranking (`js/perfil.js`).
  - Política (versão 3), Termos (versão 2) e aceite atualizados: todos aceitam de novo.
  - Testado no computador (banco de teste): dados antigos subindo, dois aparelhos, sem internet, falha no login, duas contas no mesmo navegador, Sair, Apagar, limites da API, as 12 telas no celular (375 px) e no computador.
  - **IA de teste (Gemini), só no computador** (não publicada; `servidor/api/dev_ia.py` e `js/ia.js`): Assistente e planos usam o Gemini em `localhost` quando há uma chave em `servidor/api/chave-gemini.txt`; sem chave, continua a demonstração. **Não usar com alunos**: os termos da API do Gemini proíbem sites para menores de 18, e na versão gratuita o Google pode ler o que é enviado. Sem rodízio de chaves (contra as regras do Google). Testado com respostas simuladas; falta testar com a chave de verdade. Para os alunos: ver RExLab/UFSC (modelo aberto) ou fornecedor que aceite uso escolar.
  - **Até a F4**: os eventos da turma continuam só no navegador do professor, e a atividade do "Aluno Teste" em Minhas turmas some quando o aluno sai da conta.
- **F4. Painéis, ranking e eventos da turma no banco** (publicado em 07/12/2026):
  - API nova em `servidor/api/painel.py`; `js/rede.js` agora busca nela. As permissões são conferidas **no servidor**: aluno só vê o ranking e os eventos da própria turma; professor só as turmas dele (e só cancela eventos que criou); Secretaria só números, sem nomes de alunos.
  - **Conta `admin`** (demonstração): continua com alunos e números fictícios para apresentar, com o aviso "Dados de exemplo". As outras contas veem só dados reais (hoje, só o "Aluno Teste").
  - **Eventos da turma** chegam ao calendário e aos lembretes do aluno em qualquer aparelho, ao abrir uma tela ou voltar para a aba.
  - Ranking: o navegador do aluno recebe só os 10 primeiros, ele e quem está logo acima.
  - Aluno sem nenhum plano aparece como "Sem planos" (antes contaria como "Planos atrasados").
  - Política (versão 4): explica o que professores e colegas veem; todos aceitam de novo.
  - **Limites conhecidos**: os pontos vêm do navegador do aluno, então quem souber mexer pode inflar os próprios (há um teto); o ranking não deve valer nota. Em turma com pouquíssimos alunos, os números da Secretaria quase identificam a pessoa.
  - Testado (banco de teste, com 14 alunos temporários já apagados): permissões das 4 contas, dados malformados, evento do professor chegando ao aluno e sendo cancelado, celular (375 px) e computador.
- **F5. Cadastro que cria as contas** (publicado em 07/12/2026):
  - A Secretaria envia a planilha, confere os erros e cria as contas de verdade (`servidor/api/cadastro.py`). Turma que não existe é criada; aceita "8º ano A" ou "8A" e parte do nome da escola ("Pedro Ivo").
  - **Senha inicial**: uma para cada aluno, fácil de digitar (palavra + 4 números). Sai numa folha por turma, com cartões para recortar. Só aparece na hora: no banco fica embaralhada. Quem perder usa "Nova senha".
  - **Primeiro acesso**: o aluno entra com a senha da escola e precisa criar a dele; antes disso o servidor não libera mais nada. Senhas muito fáceis (123456, a matrícula...) são recusadas.
  - Lista de alunos por turma, com a situação ("Já entrou", "Ainda não entrou") e os botões "Nova senha" e "Excluir" (só para quem nunca entrou). Não mexe em contas de professor, Secretaria ou admin.
  - **Configurações → Alterar senha** funcionando; trocar a senha tira a conta dos outros aparelhos.
  - **Limite de login**: passou de 10 para 60 por minuto por internet (e de 30 para 100 senhas erradas em 15 min), senão uma turma inteira entrando junto na escola seria bloqueada. Cada matrícula continua travando com 5 erros.
  - Política (versão 5): explica o que a Secretaria vê no cadastro; todos aceitam de novo.
  - Testado (banco de teste, 27 contas temporárias já apagadas): permissões, planilha com erros, primeiro acesso, troca de senha, celular (375 px) e computador. A impressão foi vista só na tela, não no papel.
- **F6. Contas de professores e da Secretaria** (publicado em 07/12/2026):
  - Tela nova **Professores** (`equipe.html`, `js/equipe.js`, `servidor/api/equipe.py`): criar a conta, escolher as turmas, editar, gerar senha nova, desativar e reativar. Excluir, só quem nunca entrou.
  - A **Secretaria** cuida dos professores; só o **admin** cria e altera contas da Secretaria; conta de admin não se cria pelo site. Ninguém mexe na própria conta por essa tela. Tudo conferido no servidor.
  - Senha inicial igual à do aluno. Mudança de turma e desativação valem na hora.
  - A parte das senhas para imprimir virou `js/senhas.js` (usada no cadastro de alunos e aqui). Da lista de palavras saíram as que poderiam virar apelido maldoso.
  - Testado (banco de teste): permissões das 4 contas, primeiro acesso de um professor, troca de turmas, desativação, celular (375 px) e computador.
- **Excluir contas, só o admin** (publicado em 07/12/2026): o botão Excluir aparece só para o admin, em Cadastro de alunos e Professores, e agora vale também para quem já entrou (apaga junto o que a pessoa guardou). Se ela já entrou, é preciso digitar a matrícula para confirmar. A Secretaria não exclui mais nenhuma conta. O servidor confere tudo; o admin não pode ser excluído.
- **Aceite para professor e Secretaria** (publicado em 07/12/2026): a janela do primeiro acesso agora fala do cuidado com os dados dos alunos (sigilo, senha pessoal, uso só no trabalho) em vez do texto feito para alunos. Alunos e admin continuam com o texto de antes. Texto a revisar pelo jurídico da Prefeitura.
- **Editar aluno** (publicado em 07/12/2026): em Cadastro de alunos, a Secretaria corrige o nome, troca de escola ou turma, desativa e reativa a conta (sem apagar os estudos) e busca por nome ou matrícula. A matrícula não muda, porque é o login.
- **Virada do ano letivo** (publicado em 07/12/2026): a planilha do ano novo muda de turma quem já tem conta (mesma senha e estudos) e cria conta para quem é novo. Se o nome não bater com o da matrícula, não mexe. Botão "Desativar a turma toda" para os formandos (pede para digitar DESATIVAR). O passo a passo está na própria tela. Observação: os pontos do ranking não zeram na virada.
- **Preparação para o teste de verdade** (publicado em 07/12/2026): tirados do código os alunos, turmas, números, eventos, planos, metas e conversas inventados que a conta admin mostrava; todas as contas usam só o banco. `contas.py demo` agora só funciona no banco de teste. Testados: login, senha inicial, troca e nova senha, saída, permissões e sincronização. No banco real, apagadas as 3 contas e as 3 turmas fictícias e os estudos de exemplo do admin; ficou só a conta `admin` e as 4 escolas (cópia de antes: `studyflow-2026-12-07_1916.dump`). O Assistente continua com respostas prontas, sem IA.
- **Calendário: abrir o que há no dia** (publicado em 07/12/2026): tocar num dia com eventos mostra a lista dele (ver, editar, apagar ou criar outro); antes sempre abria "Novo evento". Os eventos do professor agora abrem, só para ler. Dia vazio continua criando direto.
- **Ranking do professor sem as instruções do aluno** (publicado em 07/12/2026): "Como ganhar pontos" e "Regras do ranking" só aparecem para o aluno.
- **Ranking com visual novo** (publicado em 07/12/2026): pódio em palco colorido, com coroa, avatares e animação de subida; cartão da posição com barra até o próximo colega; lista com avatares; ícones coloridos em "Como ganhar pontos"; lugares livres quando há menos de 3 alunos. Respeita a opção de reduzir animações.
