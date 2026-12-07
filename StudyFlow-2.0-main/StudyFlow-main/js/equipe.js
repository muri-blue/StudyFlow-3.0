/* =========================================================
   StudyFlow — equipe.js (Professores e equipe)
   A Secretaria cria as contas dos professores e escolhe as turmas.
   Só o admin vê e cria contas da Secretaria. Quem garante isso é o
   servidor (servidor/api/equipe.py).
   ========================================================= */
(function () {
  "use strict";

  function id(x) {
    return document.getElementById(x);
  }

  var el = {
    novo: id("btn-novo"),
    sub: id("equipe-sub"),
    tabela: id("equipe-tabela"),
    linhas: id("equipe-linhas"),
    modal: id("modal-pessoa"),
    form: id("form-pessoa"),
    titulo: id("pessoa-titulo"),
    campoTipo: id("campo-tipo"),
    tipo: id("pessoa-tipo"),
    nome: id("pessoa-nome"),
    matricula: id("pessoa-matricula"),
    campoTurmas: id("campo-turmas"),
    turmas: id("pessoa-turmas"),
    escola: id("turma-escola"),
    serie: id("turma-serie"),
    letra: id("turma-letra"),
    adicionar: id("btn-turma"),
    erro: id("pessoa-erro"),
    salvar: id("pessoa-salvar"),
  };

  var TIPOS = { professor: "Professor(a)", secretaria: "Secretaria de Educação" };
  var SITUACOES = {
    ok: ["ok", "Já entrou"],
    nunca: ["atencao", "Ainda não entrou"],
    provisoria: ["atencao", "Falta criar a senha nova"],
    desativada: ["nunca", "Conta desativada"],
  };

  var dados = null; // { escolas, turmas, pessoas, podeSecretaria }
  var editando = null; // pessoa aberta na janela (null = nova)
  var turmas = []; // ids escolhidos na janela
  var ocupado = false;

  Senhas.ligar({
    grupo: function (s) {
      return TIPOS[s.tipo] || "";
    },
    ocupado: function () {
      return ocupado;
    },
  });

  function falhou(e) {
    Layout.aviso(e.message || "Não deu certo. Tente de novo.", { icone: "alert", duracao: 5000 });
  }

  /** "pedroivo-8a" → "8º ano A — EMEB ..." */
  function nomeDaTurma(t) {
    var m = t.match(/^(.+)-(\d)([a-z])$/);
    if (!m) return t;
    var escola = dados.escolas.filter(function (e) {
      return e.id === m[1];
    })[0];
    return m[2] + "º ano " + m[3].toUpperCase() + (escola ? " — " + escola.nome : "");
  }

  /** "EMEB Alzira: 3º A, 4º A" — uma linha por escola. */
  function turmasPorEscola(lista) {
    return dados.escolas.map(function (e) {
      var daqui = lista.filter(function (t) {
        return t.slice(0, t.lastIndexOf("-")) === e.id;
      }).map(function (t) {
        var m = t.match(/(\d)([a-z])$/);
        return m ? m[1] + "º " + m[2].toUpperCase() : t;
      });
      return daqui.length ? "<div><strong>" + Util.escapar(daqui.join(", ")) + "</strong> <small>" + Util.escapar(e.nome) + "</small></div>" : "";
    }).join("");
  }

  /* ---------------- Lista ---------------- */
  function botao(acao, p, texto, perigo) {
    return '<button type="button" class="link-acao' + (perigo ? " link-acao--perigo" : "") + '" data-acao="' + acao + '" data-matricula="' +
      Util.escapar(p.matricula) + '" aria-label="' + texto + ": " + Util.escapar(p.nome) + '">' + texto + "</button>";
  }

  function render() {
    var n = dados.pessoas.length;
    el.sub.textContent = n ? n + (n === 1 ? " conta" : " contas") : "Nenhuma conta ainda.";
    el.tabela.hidden = !n;
    el.novo.disabled = false;
    el.linhas.innerHTML = dados.pessoas.map(function (p) {
      var s = SITUACOES[p.situacao] || SITUACOES.ok;
      var desativada = p.situacao === "desativada";
      var detalhe = p.tipo === "secretaria"
        ? TIPOS.secretaria
        : turmasPorEscola(p.turmas) || "Sem turma";
      var acoes = desativada
        ? botao("ativar", p, "Reativar")
        : botao("editar", p, "Editar") + botao("senha", p, "Nova senha") + botao("desativar", p, "Desativar");
      if (dados.podeExcluir) acoes += botao("excluir", p, "Excluir", true);
      return "<tr><td><strong>" + Util.escapar(p.nome) + "</strong><br /><small>Matrícula " + Util.escapar(p.matricula) + "</small></td><td>" + detalhe +
        '</td><td><span class="situacao situacao--' + s[0] + '">' + s[1] + '</span></td><td><div class="acoes-aluno">' + acoes + "</div></td></tr>";
    }).join("");
  }

  function carregar() {
    return Rede.equipe().then(
      function (r) {
        dados = r;
        render();
      },
      function (e) {
        if (!dados) el.sub.textContent = "Não foi possível carregar as contas. Confira a internet e recarregue a página.";
        throw e;
      }
    );
  }

  /** Faz o pedido, avisa e atualiza a lista. */
  function fazer(pedido, texto, depois) {
    ocupado = true;
    pedido
      .then(function (r) {
        if (depois) depois(r);
        if (texto) Layout.aviso(texto, { icone: "check", tipo: "sucesso" });
      })
      .catch(falhou)
      .then(function () {
        ocupado = false;
        return carregar();
      })
      .catch(function () {});
  }

  function mostrarSenha(r) {
    Senhas.guardar([r]);
    Senhas.mostrar(true);
  }

  el.linhas.addEventListener("click", function (e) {
    var b = e.target.closest("[data-acao]");
    if (!b || ocupado) return;
    var p = dados.pessoas.filter(function (x) {
      return x.matricula === b.getAttribute("data-matricula");
    })[0];
    if (!p) return;
    var acao = b.getAttribute("data-acao");
    function esquecer() {
      Senhas.esquecer(p.matricula);
      Senhas.mostrar();
    }
    if (acao === "editar") abrir(p);
    else if (acao === "senha") {
      if (confirm("Gerar uma senha nova para " + p.nome + "?\n\nA senha de agora para de funcionar.")) fazer(Rede.novaSenhaDaEquipe(p.matricula), "", mostrarSenha);
    } else if (acao === "desativar") {
      if (confirm("Desativar a conta de " + p.nome + "?\n\nA pessoa sai na hora e não entra mais. Dá para reativar depois.")) fazer(Rede.ativarDaEquipe(p.matricula, false), "Conta desativada.", esquecer);
    } else if (acao === "ativar") fazer(Rede.ativarDaEquipe(p.matricula, true), "Conta reativada.");
    else if (Senhas.confirmarExclusao(p, "Para só tirar o acesso, use Desativar. Excluir não dá para desfazer.")) fazer(Rede.excluirDaEquipe(p.matricula), "Conta excluída.", esquecer);
  });

  /* ---------------- Janela: nova conta / editar ---------------- */
  function erro(texto) {
    el.erro.textContent = texto;
    el.erro.hidden = !texto;
  }

  function renderTurmas() {
    el.turmas.innerHTML = turmas.length
      ? turmas.map(function (t) {
          var nome = Util.escapar(nomeDaTurma(t));
          return "<li>" + nome + '<button type="button" class="botao-icone" data-tirar="' + Util.escapar(t) + '" aria-label="Tirar ' + nome + '"><span data-icone="x" data-tamanho="16"></span></button></li>';
        }).join("")
      : '<li class="turmas-escolhidas__vazio">Nenhuma turma ainda.</li>';
  }

  function ajustarTipo() {
    el.campoTurmas.hidden = el.tipo.value !== "professor";
  }

  function abrir(p) {
    editando = p;
    el.form.reset();
    erro("");
    el.titulo.textContent = p ? "Editar conta" : "Nova conta";
    el.salvar.textContent = p ? "Salvar" : "Criar conta";
    el.tipo.value = p ? p.tipo : "professor";
    el.campoTipo.hidden = !!p || !dados.podeSecretaria;
    el.nome.value = p ? p.nome : "";
    el.matricula.value = p ? p.matricula : "";
    el.matricula.disabled = !!p; // a matrícula é o login: não muda
    turmas = p ? p.turmas.slice() : [];
    el.escola.innerHTML = dados.escolas.map(function (e) {
      return '<option value="' + Util.escapar(e.id) + '">' + Util.escapar(e.nome) + "</option>";
    }).join("");
    ajustarTipo();
    renderTurmas();
    Layout.abrirModal(el.modal);
    el.nome.focus();
  }

  el.novo.addEventListener("click", function () {
    if (dados && !ocupado) abrir(null);
  });
  el.tipo.addEventListener("change", ajustarTipo);

  el.adicionar.addEventListener("click", function () {
    var t = el.escola.value + "-" + el.serie.value + el.letra.value;
    if (turmas.indexOf(t) === -1) turmas.push(t);
    turmas.sort();
    renderTurmas();
  });

  el.turmas.addEventListener("click", function (e) {
    var b = e.target.closest("[data-tirar]");
    if (!b) return;
    turmas = turmas.filter(function (t) {
      return t !== b.getAttribute("data-tirar");
    });
    renderTurmas();
  });

  el.form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (ocupado) return;
    var p = editando;
    var corpo = { nome: el.nome.value.trim(), turmas: turmas };
    var matricula = el.matricula.value.trim();
    if (corpo.nome.split(/\s+/).length < 2) return erro("Digite o nome completo.");
    if (!p && !/^[A-Za-z0-9][A-Za-z0-9.\-]{2,19}$/.test(matricula)) return erro("A matrícula precisa ter de 3 a 20 letras e números.");
    if (el.tipo.value === "professor" && !turmas.length && !confirm("Salvar sem nenhuma turma?\n\nA pessoa só vai ver alunos depois que você adicionar as turmas.")) return;
    if (!p) {
      corpo.tipo = el.tipo.value;
      corpo.matricula = matricula;
    }
    erro("");
    ocupado = true;
    el.salvar.disabled = true;
    (p ? Rede.alterarDaEquipe(p.matricula, corpo) : Rede.criarDaEquipe(corpo))
      .then(function (r) {
        Layout.fecharModal(el.modal);
        Layout.aviso(p ? "Conta atualizada." : "Conta criada!", { icone: "check", tipo: "sucesso" });
        if (!p) mostrarSenha(r);
        return carregar().catch(function () {});
      })
      .catch(function (x) {
        erro(x.message);
      })
      .then(function () {
        ocupado = false;
        el.salvar.disabled = false;
      });
  });

  carregar().catch(function () {});
})();
