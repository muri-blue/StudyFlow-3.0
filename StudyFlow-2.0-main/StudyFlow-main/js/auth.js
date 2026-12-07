/* =========================================================
   StudyFlow — auth.js
   Sessão do usuário, armazenamento por usuário (Dados)
   e utilitários de data/texto (Util).
   Os dados ficam no banco do servidor: ver "ARMAZÉM".
   ========================================================= */
(function () {
  "use strict";

  /* ---------------- Utilitários ---------------- */
  var MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
  var MESES_CURTOS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

  function dois(n) {
    return (n < 10 ? "0" : "") + n;
  }

  var Util = {
    MESES: MESES,
    MESES_CURTOS: MESES_CURTOS,

    /** Date → "AAAA-MM-DD" (horário local) */
    iso: function (d) {
      return d.getFullYear() + "-" + dois(d.getMonth() + 1) + "-" + dois(d.getDate());
    },

    /** "AAAA-MM-DD" → Date (meia-noite local) */
    data: function (iso) {
      var p = String(iso).split("-");
      return new Date(+p[0], +p[1] - 1, +p[2]);
    },

    hoje: function () {
      var d = new Date();
      d.setHours(0, 0, 0, 0);
      return d;
    },

    hojeISO: function () {
      return Util.iso(new Date());
    },

    somarDias: function (d, n) {
      var r = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
      return r;
    },

    /** Diferença em dias inteiros (b - a) */
    diasEntre: function (a, b) {
      var ua = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
      var ub = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
      return Math.round((ub - ua) / 86400000);
    },

    /** "14 Ago" */
    dataCurta: function (d) {
      return d.getDate() + " " + MESES_CURTOS[d.getMonth()];
    },

    /** "Hoje", "Ontem" ou "12 Ago" */
    dataRelativa: function (iso) {
      var d = Util.data(iso);
      var dif = Util.diasEntre(d, Util.hoje());
      if (dif === 0) return "Hoje";
      if (dif === 1) return "Ontem";
      return Util.dataCurta(d);
    },

    /** Segunda-feira da semana de d */
    inicioSemana: function (d) {
      var dia = (d.getDay() + 6) % 7; // 0 = segunda
      return Util.somarDias(d, -dia);
    },

    escapar: function (txt) {
      return String(txt == null ? "" : txt)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    },

    id: function () {
      return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    },

    limitar: function (n, min, max) {
      return Math.max(min, Math.min(max, n));
    },

    iniciais: function (nome) {
      var partes = String(nome || "?").trim().split(/\s+/);
      var a = partes[0] ? partes[0][0] : "?";
      var b = partes.length > 1 ? partes[partes.length - 1][0] : "";
      return (a + b).toUpperCase();
    },

    semAcento: function (txt) {
      return String(txt || "")
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase();
    },
  };

  /* ---------------- Sessão ---------------- */
  /* A sessão fica no sessionStorage: some ao fechar o navegador
     (importante em computadores compartilhados da escola).
     Os dados ficam no servidor, com uma cópia no localStorage. */
  var CHAVE_SESSAO = "studyflow:sessao";

  /* ---------------- API (servidor da VPS) ----------------
     Api.pedir("POST", "/api/entrar", { ... }) → Promise com a resposta (JSON).
     A sessão vai num cookie que o JavaScript não lê (HttpOnly).
     Erros viram exceção com .status (401 sessão/senha, 429 travado, 0 sem internet). */
  function erroApi(status, texto) {
    var e = new Error(texto || (status === 429 ? "Muitas tentativas. Espere um pouco e tente de novo." : "Erro ao falar com o servidor."));
    e.status = status;
    return e;
  }

  var Api = {
    pedir: function (metodo, caminho, corpo) {
      var u = lerSessao();
      var opcoes = {
        method: metodo,
        credentials: "same-origin",
        cache: "no-store",
        headers: { "X-StudyFlow": "1" },
      };
      // De qual conta é esta aba (o servidor recusa se a sessão for de outra)
      if (u) opcoes.headers["X-StudyFlow-Conta"] = encodeURIComponent(u.matricula);
      if (corpo !== undefined) {
        opcoes.headers["Content-Type"] = "application/json";
        opcoes.body = JSON.stringify(corpo);
        // Pedido pequeno termina mesmo se a página fechar
        if (opcoes.body.length < 20000) opcoes.keepalive = true;
      }
      return fetch(caminho, opcoes).then(
        function (r) {
          return r
            .json()
            .catch(function () {
              return {};
            })
            .then(function (j) {
              if (!r.ok || j.ok === false) throw erroApi(r.status, j.erro);
              return j;
            });
        },
        function () {
          throw erroApi(0, "Sem conexão com o servidor.");
        }
      );
    },
  };

  /* ---------------- Perfis de acesso ----------------
     Cada conta tem uma lista "acessos" (vem do servidor no login):
       "aluno"      → telas do aluno (Calendário, Mascote, Assistente, Estudar, Ranking)
       "professor"  → Minhas turmas e o ranking das turmas dele
       "secretaria" → gestão da Secretaria de Educação (Painel da rede e Cadastro)
     O admin tem os três. Conta sem "acessos" é aluno.
     ATENÇÃO: aqui é só para mostrar as telas certas. Quem garante o
     acesso aos DADOS é a API (cada rota confere a conta). */
  var PAGINAS = {
    "calendario.html": ["aluno"],
    "mascote.html": ["aluno"],
    "loja.html": ["aluno"],
    "conquistas.html": ["aluno"],
    "assistente.html": ["aluno"],
    "estudar.html": ["aluno"],
    "ranking.html": ["aluno", "professor"],
    "professor.html": ["professor"],
    "secretaria.html": ["secretaria"],
    "cadastro.html": ["secretaria"],
    "equipe.html": ["secretaria"],
  };

  // Versões antigas guardavam a sessão no localStorage: limpa
  try {
    localStorage.removeItem(CHAVE_SESSAO);
    localStorage.removeItem("studyflow:rede:alunos-importados"); // cadastro de antes do banco
    localStorage.removeItem("studyflow:rede:eventos-turma"); // eventos da turma de antes do banco
  } catch (e) {}

  function lerSessao() {
    try {
      return JSON.parse(sessionStorage.getItem(CHAVE_SESSAO) || "null");
    } catch (e) {
      return null;
    }
  }

  var Auth = {
    /**
     * Confere matrícula e senha no servidor. Promise → usuário, ou null se
     * estiverem erradas. Outros problemas (travado, sem internet) viram erro
     * com .status e a mensagem do servidor.
     */
    entrar: function (matricula, senha) {
      return Api.pedir("POST", "/api/entrar", { matricula: matricula, senha: senha }).then(
        function (r) {
          // Com a senha inicial, a conta só abre depois de criar a própria senha
          if (!r.usuario.trocarSenha) sessionStorage.setItem(CHAVE_SESSAO, JSON.stringify(r.usuario));
          return r.usuario;
        },
        function (e) {
          if (e.status === 401) return null;
          throw e;
        }
      );
    },

    /** Troca a senha da conta (encerra as outras sessões). Promise → usuário; erro com a mensagem do servidor. */
    trocarSenha: function (atual, nova) {
      return Api.pedir("POST", "/api/senha", { atual: atual, nova: nova }).then(function (r) {
        sessionStorage.setItem(CHAVE_SESSAO, JSON.stringify(r.usuario));
        return r.usuario;
      });
    },

    /** Sai da conta: antes, tenta enviar o que faltar (no máximo 3 s). */
    sair: function () {
      var u = lerSessao();
      var espera = new Promise(function (ok) {
        setTimeout(ok, 3000);
      });
      Promise.race([enviarFila(), espera])
        .then(function () {
          // Encerra a sessão no servidor (se a internet falhar, ela vence sozinha)
          return Promise.race([Api.pedir("POST", "/api/sair").catch(function () {}), espera]);
        })
        .then(function () {
          if (u) limparCopia(u);
          sessionStorage.removeItem(CHAVE_SESSAO);
          window.location.href = "index.html";
        });
    },

    /** O login deu certo mas os dados não vieram: desfaz. */
    desistir: function () {
      Api.pedir("POST", "/api/sair").catch(function () {});
      sessionStorage.removeItem(CHAVE_SESSAO);
    },

    usuario: function () {
      return lerSessao();
    },

    /**
     * A conta pode abrir esta tela de gestão? ("professor" ou "secretaria")
     * Só para mostrar as telas certas: quem garante o acesso é a API.
     */
    pode: function (acesso) {
      var u = lerSessao();
      if (!u) return false;
      var acessos = u.acessos && u.acessos.length ? u.acessos : ["aluno"]; // sem lista = aluno
      return acessos.indexOf(acesso) !== -1;
    },

    /** Para as telas de gestão: quem não tem acesso volta à sua tela inicial. */
    exigir: function (acesso) {
      if (!Auth.pode(acesso)) window.location.replace(Auth.inicio());
    },

    /** Tela inicial da conta: aluno → Calendário, professor → Minhas turmas, gestão → Painel da rede. */
    inicio: function () {
      if (Auth.pode("aluno")) return "calendario.html";
      if (Auth.pode("professor")) return "professor.html";
      if (Auth.pode("secretaria")) return "secretaria.html";
      return "perfil.html";
    },

    /** Esta conta pode abrir a página (nome do arquivo)? */
    podeAbrir: function (pagina) {
      var precisa = PAGINAS[pagina];
      if (!precisa) return true; // perfil, configurações, textos legais: todos
      return precisa.some(function (a) {
        return Auth.pode(a);
      });
    },

    /** Nome exibido: apelido escolhido no perfil, se houver. */
    nomeExibido: function () {
      var u = lerSessao();
      if (!u) return "";
      var perfil = Dados.ler("perfil", {});
      return (perfil.apelido && perfil.apelido.trim()) || u.nome;
    },

    corAvatar: function () {
      return Dados.ler("perfil", {}).cor || "#4f46e5";
    },
  };

  /* =========================================================
     ARMAZÉM — onde os dados do aluno ficam guardados de verdade:
     no banco do servidor (/api/dados, ver servidor/api/dados.py).

     As telas usam Dados.ler e Dados.salvar, que respondem na hora a
     partir da cópia guardada no aparelho. O que muda vai para uma
     fila e é enviado em segundo plano (e de novo, se a internet cair).

     "__versao" (no aparelho) é o número da versão dos dados que temos.
     Se o servidor tiver outro número, outro aparelho mudou algo.
     Sem "__versao" não há cópia: nenhuma tela abre antes de baixar
     (senão as telas criariam listas vazias por cima dos dados bons).
     ========================================================= */
  var CHAVE_EVENTOS_TURMA = "__eventos-turma"; // eventos que o professor criou (cópia, só leitura)
  var LOTE_MAXIMO = 1.5 * 1024 * 1024; // o servidor aceita até 2 MB por pedido

  var Armazem = {
    /** Promise → { versao, dados: { chave: valor } } */
    baixar: function () {
      return Api.pedir("GET", "/api/dados");
    },
    /** m = [{ chave, valor }] (valor null = apagar). Manda em lotes, um depois do outro. */
    enviar: function (u, m) {
      var lotes = [];
      var tamanho = Infinity;
      m.forEach(function (x) {
        var t = new Blob([JSON.stringify(x)]).size;
        if (t > LOTE_MAXIMO) return avisarRecusadas([x.chave]); // nem caberia num pedido
        if (tamanho + t > LOTE_MAXIMO) {
          lotes.push([]);
          tamanho = 0;
        }
        lotes[lotes.length - 1].push(x);
        tamanho += t;
      });
      return lotes.reduce(function (antes, lote) {
        return antes
          .then(function () {
            return Api.pedir("POST", "/api/dados", { mudancas: lote });
          })
          .then(function (r) {
            // Só avança a nossa versão se ninguém mais gravou no meio
            // (senão a próxima conferência percebe e baixa tudo)
            if (lerSessao() && lerBruto(CHAVE_VERSAO, null, u) === r.antes) gravarBruto(CHAVE_VERSAO, r.versao, u);
            if (r.recusadas && r.recusadas.length) avisarRecusadas(r.recusadas);
          });
      }, Promise.resolve());
    },
  };

  function avisarRecusadas(chaves) {
    console.warn("StudyFlow: o servidor não guardou (grande demais?):", chaves.join(", "));
    if (window.Layout && Layout.aviso) {
      Layout.aviso("Parte dos seus dados ficou grande demais e não foi guardada no servidor.", { icone: "info", duracao: 6000 });
    }
  }

  /* ---------------- Dados por usuário ---------------- */
  /* Cópia no aparelho: localStorage, chave "studyflow:<matricula>:<chave>".
     Chaves que começam com "__" são de controle (não são dados do aluno). */
  var CHAVE_FILA = "__fila";
  var CHAVE_VERSAO = "__versao";
  // Ficam só neste aparelho (não vão para o servidor)
  var SO_NESTE_APARELHO = { "lembretes-avisados": true, "ultimo-acesso": true };

  var sinc = { enviando: null, baixando: null, segurar: false, timer: null, tentativas: 0, estado: "ok" };

  function prefixo(u) {
    u = u || lerSessao();
    return "studyflow:" + (u ? u.matricula : "anonimo") + ":";
  }

  function lerBruto(chave, padrao, u) {
    try {
      var v = localStorage.getItem(prefixo(u) + chave);
      return v === null ? padrao : JSON.parse(v);
    } catch (e) {
      return padrao;
    }
  }

  function gravarBruto(chave, valor, u) {
    try {
      localStorage.setItem(prefixo(u) + chave, JSON.stringify(valor));
    } catch (e) {}
  }

  function apagarBruto(chave, u) {
    try {
      localStorage.removeItem(prefixo(u) + chave);
    } catch (e) {}
  }

  /** Chaves guardadas no aparelho para este usuário (sem o prefixo). */
  function chavesNoAparelho(u) {
    var p = prefixo(u);
    var lista = [];
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf(p) === 0) lista.push(k.slice(p.length));
      }
    } catch (e) {}
    return lista;
  }

  /* ---------------- Fila de envio ---------------- */
  /* A fila guarda a ÚLTIMA versão de cada chave mudada: { chave: { valor, v } }.
     Fica salva no aparelho: se a aba fechar antes de enviar, envia na próxima vez. */
  function lerFila(u) {
    return lerBruto(CHAVE_FILA, {}, u) || {};
  }

  function gravarFila(fila, u) {
    if (Object.keys(fila).length) gravarBruto(CHAVE_FILA, fila, u);
    else apagarBruto(CHAVE_FILA, u);
  }

  function avisarEstado(estado) {
    sinc.estado = estado;
    try {
      document.dispatchEvent(
        new CustomEvent("studyflow:sincronizacao", {
          detail: { estado: estado, pendentes: Object.keys(lerFila()).length },
        })
      );
    } catch (e) {}
  }

  function enfileirar(chave, valor) {
    if (!lerSessao() || SO_NESTE_APARELHO[chave] || chave.indexOf("__") === 0) return;
    var fila = lerFila();
    fila[chave] = { valor: valor === undefined ? null : valor, v: Util.id() };
    gravarFila(fila);
    agendarEnvio(800); // junta várias mudanças seguidas num envio só
  }

  function agendarEnvio(ms) {
    clearTimeout(sinc.timer);
    sinc.timer = setTimeout(enviarFila, ms);
  }

  /** Envia o que está na fila. Promise → true (tudo enviado) ou false (ficou pendente). */
  function enviarFila() {
    clearTimeout(sinc.timer);
    var u = lerSessao();
    if (!u) return Promise.resolve(true);
    if (sinc.enviando) return sinc.enviando;
    if (sinc.segurar) {
      var depois = function () {
        return enviarFila();
      };
      return sinc.baixando.then(depois, depois);
    }

    var fila = lerFila(u);
    var mudancas = Object.keys(fila).map(function (k) {
      return { chave: k, valor: fila[k].valor, v: fila[k].v };
    });
    if (!mudancas.length) return Promise.resolve(true);

    avisarEstado("enviando");
    sinc.enviando = Promise.resolve()
      .then(function () {
        return Armazem.enviar(
          u,
          mudancas.map(function (m) {
            return { chave: m.chave, valor: m.valor };
          })
        );
      })
      .then(
        function () {
          // Tira da fila só o que foi enviado e não mudou de novo enquanto isso
          var atual = lerFila(u);
          mudancas.forEach(function (m) {
            if (atual[m.chave] && atual[m.chave].v === m.v) delete atual[m.chave];
          });
          gravarFila(atual, u);
          sinc.tentativas = 0;
          sinc.enviando = null;
          var restam = Object.keys(atual).length;
          avisarEstado(restam ? "pendente" : "ok");
          if (restam) agendarEnvio(800);
          return !restam;
        },
        function (e) {
          if (e && e.status === 409) {
            sinc.enviando = null;
            encerrarSessao();
            return false;
          }
          // Sem internet ou servidor fora: tenta de novo, cada vez esperando mais (até 1 min)
          sinc.enviando = null;
          sinc.tentativas++;
          avisarEstado("pendente");
          agendarEnvio(Math.min(60000, 2000 * Math.pow(2, sinc.tentativas - 1)));
          return false;
        }
      );
    return sinc.enviando;
  }

  /* Compara valores sem ligar para a ordem dos campos (o banco muda a ordem). */
  function ordenado(v) {
    if (Array.isArray(v)) return v.map(ordenado);
    if (v && typeof v === "object") {
      var o = {};
      Object.keys(v).sort().forEach(function (k) {
        o[k] = ordenado(v[k]);
      });
      return o;
    }
    return v;
  }

  function iguais(a, b) {
    return JSON.stringify(ordenado(a)) === JSON.stringify(ordenado(b));
  }

  function vazio(v) {
    return !!v && typeof v === "object" && !Object.keys(v).length;
  }

  /** Põe na cópia do aparelho o que veio do servidor. Devolve true se algo mudou. */
  function aplicarBaixado(u, r) {
    var tudo = r.dados;
    var nossa = lerBruto(CHAVE_VERSAO, null, u);
    if (nossa !== null && r.versao < nossa) return false; // resposta atrasada
    var pendentes = lerFila(u); // o que ainda não subiu vale mais que o do servidor
    var mudou = false;
    // Primeira vez com o servidor: este navegador pode ter dados de antes do
    // banco existir. O que o servidor não tem (ou tem vazio) sobe daqui.
    var subir = {};
    if (nossa === null) {
      chavesNoAparelho(u).forEach(function (k) {
        if (k.indexOf("__") === 0 || pendentes[k] || SO_NESTE_APARELHO[k]) return;
        var v = lerBruto(k, null, u);
        if (v !== null && (!(k in tudo) || (vazio(tudo[k]) && !vazio(v)))) subir[k] = v;
      });
    }
    Object.keys(tudo).forEach(function (k) {
      if (pendentes[k] || k in subir || SO_NESTE_APARELHO[k]) return;
      if (!iguais(lerBruto(k, null, u), tudo[k])) {
        gravarBruto(k, tudo[k], u);
        mudou = true;
      }
    });
    chavesNoAparelho(u).forEach(function (k) {
      if (k.indexOf("__") === 0 || k in tudo || k in subir || pendentes[k] || SO_NESTE_APARELHO[k]) return;
      apagarBruto(k, u);
      mudou = true;
    });
    if (guardarEventosDaTurma(u, r.eventosTurma)) mudou = true;
    gravarBruto(CHAVE_VERSAO, r.versao, u);
    Object.keys(subir).forEach(function (k) {
      enfileirar(k, subir[k]);
    });
    return mudou;
  }

  /** Envia o que falta e baixa tudo do servidor. Promise → { mudou } (ou erro, se não deu). */
  function baixarTudo() {
    var u = lerSessao();
    if (!u) return Promise.reject(erroApi(401));
    if (sinc.baixando) return sinc.baixando;
    sinc.baixando = enviarFila()
      .then(function () {
        sinc.segurar = true; // nada é enviado enquanto baixa (para não misturar versões)
        return Armazem.baixar();
      })
      .then(function (r) {
        var atual = lerSessao();
        if (!atual || atual.matricula !== u.matricula) throw erroApi(409);
        return { mudou: aplicarBaixado(u, r) };
      });
    function fim() {
      sinc.baixando = null;
      sinc.segurar = false;
      if (Object.keys(lerFila(u)).length) agendarEnvio(800);
    }
    sinc.baixando.then(fim, fim);
    return sinc.baixando;
  }

  /** No login: Promise → true (pode abrir as telas) ou false (não conseguiu baixar). */
  function sincronizar() {
    var u = lerSessao();
    return baixarTudo().then(
      function () {
        limparOutrasContas(u);
        return enviarFila().then(function () {
          return true;
        });
      },
      function () {
        avisarEstado("pendente");
        return false;
      }
    );
  }

  /** Guarda os eventos da turma. Devolve true se mudaram. */
  function guardarEventosDaTurma(u, lista) {
    lista = lista || [];
    if (iguais(lerBruto(CHAVE_EVENTOS_TURMA, [], u), lista)) return false;
    gravarBruto(CHAVE_EVENTOS_TURMA, lista, u);
    return true;
  }

  /** Os dados mudaram por baixo da tela: recarrega, se não atrapalhar
      (nada aberto nem sendo digitado), e sem repetir. */
  function recarregarSePuder() {
    document.dispatchEvent(new CustomEvent("studyflow:dados-atualizados"));
    var foco = document.activeElement;
    var digitando = foco && /^(INPUT|TEXTAREA|SELECT)$/.test(foco.tagName);
    var ultima = +sessionStorage.getItem("studyflow:recarregou") || 0;
    if (digitando || document.querySelector("dialog[open]") || Date.now() - ultima < 10000) return;
    sessionStorage.setItem("studyflow:recarregou", Date.now());
    window.location.reload();
  }

  /** Outro aparelho mudou algo: atualiza a cópia e, se der, a tela. */
  function atualizarDeOutroAparelho(jaMudou) {
    baixarTudo().then(
      function (r) {
        if (r.mudou || jaMudou) recarregarSePuder();
      },
      function () {}
    );
  }

  /** No login: tira deste navegador a cópia de outras contas que já está no servidor. */
  function limparOutrasContas(u) {
    var donos = [];
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var p = /^studyflow:(.+):__versao$/.exec(localStorage.key(i));
        if (p && p[1] !== u.matricula) donos.push(p[1]);
      }
    } catch (e) {}
    donos.forEach(function (m) {
      limparCopia({ matricula: m });
    });
  }

  /** Ao sair: apaga a cópia do aparelho (computador da escola),
      mas guarda a fila do que não conseguiu subir, para enviar no próximo login. */
  function limparCopia(u) {
    chavesNoAparelho(u).forEach(function (k) {
      if (k !== CHAVE_FILA) apagarBruto(k, u);
    });
  }

  var Dados = {
    ler: function (chave, padrao) {
      return lerBruto(chave, padrao);
    },
    salvar: function (chave, valor) {
      // Igual ao que já está guardado: não precisa enviar de novo
      var antes = lerBruto(chave, null);
      gravarBruto(chave, valor);
      if (antes === null || JSON.stringify(antes) !== JSON.stringify(valor)) enfileirar(chave, valor);
      return valor;
    },
    remover: function (chave) {
      apagarBruto(chave);
      enfileirar(chave, null);
    },
    /** Todas as chaves deste usuário (sem o prefixo e sem as de controle). */
    chaves: function () {
      return chavesNoAparelho().filter(function (k) {
        return k.indexOf("__") !== 0;
      });
    },
    exportar: function () {
      var out = {};
      Dados.chaves().forEach(function (k) {
        out[k] = Dados.ler(k, null);
      });
      return out;
    },
    apagarTudo: function () {
      Dados.chaves().forEach(function (k) {
        Dados.remover(k);
      });
      return enviarFila();
    },

    /** Eventos que o professor criou para a turma do aluno (só leitura). */
    eventosDaTurma: function () {
      return lerBruto(CHAVE_EVENTOS_TURMA, []);
    },

    /* --- Sincronização com o servidor --- */
    sincronizar: sincronizar,
    enviarAgora: enviarFila,
    /** Quantas mudanças ainda não foram enviadas. */
    pendentes: function () {
      return Object.keys(lerFila()).length;
    },
    /** "ok", "enviando" ou "pendente". */
    estado: function () {
      return sinc.estado;
    },
  };

  window.Util = Util;
  window.Auth = Auth;
  window.Dados = Dados;
  window.Api = Api;

  /* ---------------- Proteção das páginas ---------------- */
  var naTelaDeLogin = !!document.getElementById("form-login");
  /** A sessão desta aba não vale mais: volta para o login (os dados por enviar ficam na fila). */
  function encerrarSessao() {
    sessionStorage.removeItem(CHAVE_SESSAO);
    window.location.replace("index.html?sessao=encerrada");
  }

  /** Confere com o servidor se a sessão vale (venceu, senha trocada, conta
      desativada, outra conta entrou em outra aba → login) e se outro aparelho
      mudou os dados. Sem internet, deixa continuar. */
  function conferirSessao() {
    var u = lerSessao();
    if (!u) return;
    Api.pedir("GET", "/api/eu").then(
      function (r) {
        var atual = lerSessao();
        if (!atual) return;
        if (r.usuario.matricula !== atual.matricula) return encerrarSessao();
        sessionStorage.setItem(CHAVE_SESSAO, JSON.stringify(r.usuario));
        var novos = guardarEventosDaTurma(atual, r.eventosTurma);
        if (r.dadosVersao !== lerBruto(CHAVE_VERSAO, null)) atualizarDeOutroAparelho(novos);
        else if (novos) recarregarSePuder();
      },
      function (e) {
        // 403: a escola gerou uma senha nova, que precisa ser trocada no login
        if ((e.status === 401 || e.status === 403) && lerSessao()) encerrarSessao();
      }
    );
  }

  // Sem a cópia dos dados (nunca baixou neste navegador), precisa passar pelo login
  if (lerSessao() && lerBruto(CHAVE_VERSAO, null) === null) sessionStorage.removeItem(CHAVE_SESSAO);

  if (naTelaDeLogin) {
    if (lerSessao()) window.location.replace(Auth.inicio());
  } else if (!lerSessao()) {
    window.location.replace("index.html");
  } else {
    // Tela que não é do perfil desta conta: volta para a tela inicial dela
    var pagina = window.location.pathname.split("/").pop() || "index.html";
    if (!Auth.podeAbrir(pagina)) window.location.replace(Auth.inicio());
    conferirSessao();
    // Voltou para esta aba (ou para esta página pelo "voltar" do navegador)
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible") conferirSessao();
    });
    window.addEventListener("pageshow", function (e) {
      if (!e.persisted) return;
      if (lerSessao()) conferirSessao();
      else window.location.replace("index.html");
    });
  }

  /* ---------------- Envio em segundo plano ---------------- */
  if (lerSessao()) {
    // Sobrou algo de uma visita anterior (aba fechada, sem internet)? Envia agora.
    setTimeout(enviarFila, 1500);
    window.addEventListener("online", enviarFila);
    // Ao trocar de página ou esconder a aba, envia o que estiver esperando
    window.addEventListener("pagehide", enviarFila);
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") enviarFila();
    });
  }

})();
