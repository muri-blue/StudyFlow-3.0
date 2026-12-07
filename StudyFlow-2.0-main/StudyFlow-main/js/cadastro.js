/* =========================================================
   StudyFlow — cadastro.js (Cadastro de alunos em lote)
   Lê uma planilha CSV, confere cada linha e cria as contas no
   servidor (servidor/api/cadastro.py, que confere tudo de novo).
   As senhas iniciais aparecem pelo js/senhas.js.
   ========================================================= */
(function () {
  "use strict";

  var el = {
    modelo: document.getElementById("btn-modelo"),
    zona: document.getElementById("zona"),
    arquivo: document.getElementById("arquivo"),
    colar: document.getElementById("colar"),
    conferir: document.getElementById("btn-conferir"),
    resultado: document.getElementById("resultado"),
    resultadoSub: document.getElementById("resultado-sub"),
    resumo: document.getElementById("resumo"),
    linhas: document.getElementById("linhas"),
    limpar: document.getElementById("btn-limpar"),
    salvar: document.getElementById("btn-salvar"),
    salvosSub: document.getElementById("salvos-sub"),
    filtro: document.getElementById("filtro-turma"),
    busca: document.getElementById("busca-aluno"),
    salvosTabela: document.getElementById("salvos-tabela"),
    salvosLinhas: document.getElementById("salvos-linhas"),
    senhasTurma: document.getElementById("btn-senhas-turma"),
    desativarTurma: document.getElementById("btn-desativar-turma"),
  };

  var LOTE = 25; // mesmo limite do servidor
  var rede = null; // { escolas, turmas, alunos } que vieram do servidor
  var ocupado = false;
  var conferidos = [];

  /* ---------------- Texto → linhas ---------------- */
  function normal(txt) {
    return Util.semAcento(txt)
      .replace(/\(exemplo\)/g, "")
      .replace(/[º°ª]/g, "")
      .replace(/^(emeb|e\.m\.e\.b\.|em|e\.m\.|escola municipal( de educacao basica)?)\s+/, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  /** Lê CSV com ; , ou tab, aspas e quebras de linha dentro de aspas. */
  function lerCSV(texto) {
    texto = String(texto || "").replace(/^﻿/, "");
    var primeira = texto.split(/\r?\n/)[0] || "";
    var sep = [";", "\t", ","].sort(function (a, b) {
      return primeira.split(b).length - primeira.split(a).length;
    })[0];
    var linhas = [], campo = "", linha = [], aspas = false;
    for (var i = 0; i < texto.length; i++) {
      var c = texto[i];
      if (aspas) {
        if (c === '"' && texto[i + 1] === '"') {
          campo += '"';
          i++;
        } else if (c === '"') aspas = false;
        else campo += c;
      } else if (c === '"') aspas = true;
      else if (c === sep) {
        linha.push(campo);
        campo = "";
      } else if (c === "\n" || c === "\r") {
        if (c === "\r" && texto[i + 1] === "\n") i++;
        linha.push(campo);
        linhas.push(linha);
        linha = [];
        campo = "";
      } else campo += c;
    }
    if (campo || linha.length) {
      linha.push(campo);
      linhas.push(linha);
    }
    return linhas.filter(function (l) {
      return l.some(function (x) {
        return x.trim();
      });
    });
  }

  var COLUNAS = {
    nome: ["nome", "nome completo", "aluno", "nome do aluno"],
    matricula: ["matricula", "matricula do aluno", "codigo", "ra"],
    escola: ["escola", "unidade", "unidade escolar"],
    turma: ["turma", "serie", "ano/turma", "classe"],
  };

  function mapearCabecalho(cab) {
    var mapa = {};
    cab.forEach(function (c, i) {
      var n = Util.semAcento(c).trim();
      Object.keys(COLUNAS).forEach(function (k) {
        if (mapa[k] === undefined && COLUNAS[k].indexOf(n) !== -1) mapa[k] = i;
      });
    });
    return mapa;
  }

  /* ---------------- Conferência ---------------- */
  /** Escola pelo nome (aceita só um pedaço, se não houver dúvida: "Pedro Ivo"). */
  function acharEscola(txt) {
    var n = normal(txt);
    var iguais = rede.escolas.filter(function (e) {
      return normal(e.nome) === n;
    });
    if (!iguais.length && n.length >= 4) {
      iguais = rede.escolas.filter(function (e) {
        return normal(e.nome).indexOf(n) !== -1;
      });
    }
    return iguais.length === 1 ? iguais[0] : null;
  }

  /** "8º ano A", "8 ano A", "8A", "8º A" → { serie: 8, letra: "A" } */
  function lerTurma(txt) {
    var m = normal(txt).match(/^([1-9])o?\s*-?\s*(?:ano)?\s*-?\s*([a-z])$/);
    return m ? { serie: +m[1], letra: m[2].toUpperCase() } : null;
  }

  function turmaPorId(id) {
    return rede.turmas.filter(function (t) {
      return t.id === id;
    })[0] || null;
  }

  function escolaPorId(id) {
    return rede.escolas.filter(function (e) {
      return e.id === id;
    })[0] || null;
  }

  /** "8º ano A — EMEB ..." a partir do id da turma. */
  function nomeDaTurma(id) {
    var t = turmaPorId(id);
    if (!t) return "Sem turma";
    var e = escolaPorId(t.escolaId);
    return t.nome + (e ? " — " + e.nome : "");
  }

  /** Aluno que já tem conta: muda de turma (virada do ano) ou fica como está. */
  function conferirExistente(a, conta) {
    function nome(x) {
      return Util.semAcento(x).replace(/[^a-z]+/g, " ").trim();
    }
    if (nome(a.nome) !== nome(conta.nome)) {
      // Pode ser outra pessoa com a matrícula trocada: melhor não mexer
      a.erros.push("Esta matrícula é de " + conta.nome + ". Se for a mesma pessoa, use Editar");
    } else if (conta.situacao === "desativada") {
      a.erros.push("Conta desativada: reative antes");
    } else if (conta.turmaId === a.escolaId + "-" + a.serie + a.letra.toLowerCase()) {
      a.acao = "igual";
      a.avisos = [];
    } else {
      a.acao = "mudar";
      a.avisos.unshift("Hoje: " + nomeDaTurma(conta.turmaId));
      a.nome = conta.nome;
      a.matricula = conta.matricula;
    }
  }

  function conferir(texto) {
    var linhas = lerCSV(texto);
    if (!linhas.length) return { erroGeral: "O arquivo está vazio." };
    var mapa = mapearCabecalho(linhas[0]);
    var faltando = Object.keys(COLUNAS).filter(function (k) {
      return mapa[k] === undefined;
    });
    if (faltando.length) {
      return { erroGeral: "Não achei a(s) coluna(s): " + faltando.join(", ") + ". A primeira linha precisa ter os títulos nome; matricula; escola; turma — baixe o modelo." };
    }

    var salvos = {};
    rede.alunos.forEach(function (a) {
      salvos[a.matricula.toLowerCase()] = a;
    });
    var vistas = {};

    var resultado = linhas.slice(1).map(function (l, i) {
      var a = {
        linha: i + 2,
        nome: (l[mapa.nome] || "").trim().replace(/\s+/g, " "),
        matricula: (l[mapa.matricula] || "").trim(),
        escola: (l[mapa.escola] || "").trim(),
        turma: (l[mapa.turma] || "").trim(),
        erros: [],
        avisos: [],
      };
      var chave = a.matricula.toLowerCase();
      if (!a.nome) a.erros.push("Falta o nome");
      else if (a.nome.length > 100 || !/^\p{L}[\p{L} '’.\-]+$/u.test(a.nome.normalize("NFC"))) a.erros.push("Nome inválido (use só letras)");
      else if (a.nome.split(" ").length < 2) a.avisos.push("Só um nome — confira se é o nome completo");
      if (!a.matricula) a.erros.push("Falta a matrícula");
      else if (!/^[A-Za-z0-9][A-Za-z0-9.\-]{2,19}$/.test(a.matricula)) a.erros.push("Matrícula inválida (de 3 a 20 letras e números)");
      else if (vistas[chave]) a.erros.push("Matrícula repetida (linha " + vistas[chave] + ")");
      if (a.matricula) vistas[chave] = vistas[chave] || a.linha;

      var escola = acharEscola(a.escola);
      var turma = lerTurma(a.turma);
      if (!a.escola) a.erros.push("Falta a escola");
      else if (!escola) a.erros.push("Escola não encontrada na rede");
      else a.escola = escola.nome;
      if (!a.turma) a.erros.push("Falta a turma");
      else if (!turma) a.erros.push('Turma não entendida (escreva como "8º ano A")');
      else a.turma = turma.serie + "º ano " + turma.letra;
      if (escola && turma) {
        a.escolaId = escola.id;
        a.serie = turma.serie;
        a.letra = turma.letra;
        if (!turmaPorId(escola.id + "-" + turma.serie + turma.letra.toLowerCase())) a.avisos.push("Turma nova: será criada");
      }
      a.acao = "criar";
      if (!a.erros.length && salvos[chave]) conferirExistente(a, salvos[chave]);
      return a;
    });
    return { alunos: resultado };
  }

  /* ---------------- Desenho ---------------- */
  function chip(classe, texto) {
    return '<span class="situacao situacao--' + classe + '">' + texto + "</span>";
  }

  var PRONTO = { criar: chip("ok", "Conta nova"), mudar: chip("atencao", "Muda de turma"), igual: chip("ok", "Sem mudança") };

  function comAcao(acao) {
    return conferidos.filter(function (a) {
      return !a.erros.length && a.acao === acao;
    });
  }

  function mostrar(r) {
    el.resultado.hidden = false;
    if (r.erroGeral) {
      conferidos = [];
      el.resultadoSub.textContent = "";
      el.resumo.innerHTML = chip("nunca", "Não deu para ler");
      el.linhas.innerHTML = '<tr><td colspan="6"><div class="vazio-gestao">' + Util.escapar(r.erroGeral) + "</div></td></tr>";
      el.salvar.hidden = true;
      return;
    }
    conferidos = r.alunos;
    var ok = conferidos.filter(function (a) {
      return !a.erros.length;
    });
    var ruins = conferidos.length - ok.length;
    el.resultadoSub.textContent = conferidos.length + " linha(s) lida(s)";
    var criar = comAcao("criar").length, mudar = comAcao("mudar").length, iguais = comAcao("igual").length;
    el.resumo.innerHTML =
      (criar ? chip("ok", plural(criar, "conta nova", "contas novas")) : "") +
      (mudar ? chip("atencao", plural(mudar, "muda de turma", "mudam de turma")) : "") +
      (iguais ? chip("ok", iguais + " sem mudança") : "") +
      (ruins ? chip("nunca", ruins + " com erro") : "");
    el.linhas.innerHTML = conferidos
      .slice()
      .sort(function (a, b) {
        return (b.erros.length ? 1 : 0) - (a.erros.length ? 1 : 0) || a.linha - b.linha;
      })
      .map(function (a) {
        var sit = a.erros.length
          ? a.erros.map(function (e) {
              return '<span class="erro-celula">' + Util.escapar(e) + "</span>";
            }).join("")
          : PRONTO[a.acao] + a.avisos.map(function (e) {
              return '<span class="erro-celula" style="color:#b45309">' + Util.escapar(e) + "</span>";
            }).join("");
        return (
          '<tr class="' + (a.erros.length ? "linha-erro" : "") + '">' +
          "<td>" + a.linha + "</td>" +
          "<td>" + Util.escapar(a.nome || "—") + "</td>" +
          "<td>" + Util.escapar(a.matricula || "—") + "</td>" +
          "<td>" + Util.escapar(a.escola || "—") + "</td>" +
          "<td>" + Util.escapar(a.turma || "—") + "</td>" +
          "<td>" + sit + "</td></tr>"
        );
      })
      .join("");
    el.salvar.hidden = !criar && !mudar;
    el.salvar.textContent = [
      criar ? "Criar " + plural(criar, "conta", "contas") : "",
      mudar ? (criar ? "mudar " : "Mudar ") + plural(mudar, "aluno de turma", "alunos de turma") : "",
    ].filter(Boolean).join(" e ");
    el.resultado.scrollIntoView({ behavior: Layout.semAnimacao() ? "auto" : "smooth", block: "start" });
  }

  /* ---------------- Alunos cadastrados ---------------- */
  var SITUACOES = {
    ok: ["ok", "Já entrou"],
    nunca: ["atencao", "Ainda não entrou"],
    provisoria: ["atencao", "Falta criar a senha nova"],
    desativada: ["nunca", "Conta desativada"],
  };

  function daTurma() {
    var busca = Util.semAcento(el.busca.value.trim());
    if (busca) {
      return rede.alunos.filter(function (a) {
        return Util.semAcento(a.nome + " " + a.matricula).indexOf(busca) !== -1;
      }).slice(0, 50);
    }
    return rede.alunos.filter(function (a) {
      return (a.turmaId || "") === el.filtro.value;
    });
  }

  function plural(n, um, varios) {
    return n + " " + (n === 1 ? um : varios);
  }

  function renderSalvos() {
    var n = rede.alunos.length;
    el.salvosSub.textContent = n ? plural(n, "aluno na rede", "alunos na rede") : "Nenhum ainda.";
    el.busca.hidden = el.filtro.hidden = el.salvosTabela.hidden = !n;
    el.senhasTurma.hidden = el.desativarTurma.hidden = true;
    if (!n) return;

    var quantos = {};
    rede.alunos.forEach(function (a) {
      quantos[a.turmaId || ""] = (quantos[a.turmaId || ""] || 0) + 1;
    });
    var antes = el.filtro.value;
    function opcao(id, nome) {
      return '<option value="' + Util.escapar(id) + '">' + Util.escapar(nome) + " (" + quantos[id] + ")</option>";
    }
    el.filtro.innerHTML = rede.escolas.map(function (e) {
      var turmas = rede.turmas.filter(function (t) {
        return t.escolaId === e.id && quantos[t.id];
      });
      if (!turmas.length) return "";
      return '<optgroup label="' + Util.escapar(e.nome) + '">' + turmas.map(function (t) {
        return opcao(t.id, t.nome + " — " + e.nome);
      }).join("") + "</optgroup>";
    }).join("") + (quantos[""] ? opcao("", "Sem turma") : "");
    if (quantos[antes]) el.filtro.value = antes;
    renderTurma();
  }

  function renderTurma() {
    var lista = daTurma();
    var buscando = !!el.busca.value.trim();
    el.filtro.disabled = buscando;
    el.salvosLinhas.innerHTML = lista.map(function (a) {
      var s = SITUACOES[a.situacao] || SITUACOES.ok;
      var m = Util.escapar(a.matricula);
      function botao(acao, texto, perigo) {
        return '<button type="button" class="link-acao' + (perigo ? " link-acao--perigo" : "") + '" data-acao="' + acao + '" data-matricula="' + m + '" aria-label="' + texto + ": " + Util.escapar(a.nome) + '">' + texto + "</button>";
      }
      var acoes = a.situacao === "desativada"
        ? botao("ativar", "Reativar")
        : botao("editar", "Editar") + botao("senha", "Nova senha") + botao("desativar", "Desativar");
      if (rede.podeExcluir) acoes += botao("excluir", "Excluir", true);
      return "<tr><td><strong>" + Util.escapar(a.nome) + "</strong>" + (buscando ? "<br /><small>" + Util.escapar(nomeDaTurma(a.turmaId)) + "</small>" : "") + '</td><td data-rotulo="Matrícula">' + m + "</td><td>" + chip(s[0], s[1]) +
        '</td><td><div class="acoes-aluno">' + acoes + "</div></td></tr>";
    }).join("") || '<tr><td colspan="4"><div class="vazio-gestao">Nenhum aluno encontrado.</div></td></tr>';
    var faltam = semEntrar().length;
    el.senhasTurma.hidden = !faltam || buscando;
    var ativos = ativosDaTurma().length;
    el.desativarTurma.hidden = !ativos || buscando;
    el.desativarTurma.textContent = "Desativar a turma toda (" + ativos + ")";
    el.senhasTurma.textContent = "Novas senhas para quem ainda não entrou (" + faltam + ")";
  }

  function ativosDaTurma() {
    return daTurma().filter(function (a) {
      return a.situacao !== "desativada";
    });
  }

  function semEntrar() {
    return daTurma().filter(function (a) {
      return a.situacao === "nunca";
    });
  }

  function carregar() {
    return Rede.cadastro().then(
      function (r) {
        rede = r;
        renderSalvos();
      },
      function (e) {
        if (!rede) el.salvosSub.textContent = "Não foi possível carregar os alunos. Confira a internet e recarregue a página.";
        throw e;
      }
    );
  }

  Senhas.ligar({
    grupo: function (s) {
      return nomeDaTurma(s.turmaId);
    },
    ocupado: function () {
      return ocupado;
    },
  });

  function falhou(e) {
    Layout.aviso(e.message || "Não deu certo. Tente de novo.", { icone: "alert", duracao: 5000 });
  }

  /** Uma senha nova para cada aluno da lista, um por vez. */
  function novasSenhas(lista) {
    if (ocupado) return;
    ocupado = true;
    el.senhasTurma.disabled = true;
    var i = 0;
    function proxima() {
      if (i >= lista.length) return;
      return Rede.novaSenhaDoAluno(lista[i].matricula).then(function (r) {
        Senhas.guardar([r]);
        i++;
        if (lista.length > 1) el.senhasTurma.textContent = "Gerando… " + i + " de " + lista.length;
        return proxima();
      });
    }
    Promise.resolve(proxima())
      .catch(falhou)
      .then(function () {
        ocupado = false;
        el.senhasTurma.disabled = false;
        Senhas.mostrar(true);
        return carregar().catch(function () {});
      });
  }

  el.filtro.addEventListener("change", renderTurma);
  el.busca.addEventListener("input", renderTurma);

  // Fim do ano: quem se formou no 9º ano (ou turma que fechou)
  el.desativarTurma.addEventListener("click", function () {
    if (ocupado) return;
    var lista = ativosDaTurma();
    var r = prompt(
      "Desativar " + plural(lista.length, "conta", "contas") + " de: " + nomeDaTurma(el.filtro.value) +
        "?\n\nEles saem na hora e não entram mais. Os estudos ficam guardados e dá para reativar um por um.\n\nPara confirmar, digite DESATIVAR:"
    );
    if (r === null) return;
    if (r.trim().toUpperCase() !== "DESATIVAR") return Layout.aviso("A palavra não confere. Nada mudou.", { icone: "info", duracao: 4000 });
    ocupado = true;
    el.desativarTurma.disabled = true;
    var i = 0;
    function proximo() {
      if (i >= lista.length) return;
      el.desativarTurma.textContent = "Desativando… " + i + " de " + lista.length;
      return Rede.ativarAluno(lista[i].matricula, false).then(function () {
        Senhas.esquecer(lista[i].matricula);
        i++;
        return proximo();
      });
    }
    Promise.resolve(proximo())
      .catch(falhou)
      .then(function () {
        ocupado = false;
        el.desativarTurma.disabled = false;
        Senhas.mostrar();
        if (i) Layout.aviso(plural(i, "conta desativada.", "contas desativadas."), { icone: "check", tipo: "sucesso" });
        return carregar();
      })
      .catch(function () {});
  });

  /* ---------------- Janela: editar aluno ---------------- */
  var janela = {
    modal: document.getElementById("modal-aluno"),
    form: document.getElementById("form-aluno"),
    matricula: document.getElementById("aluno-matricula"),
    nome: document.getElementById("aluno-nome"),
    escola: document.getElementById("aluno-escola"),
    serie: document.getElementById("aluno-serie"),
    letra: document.getElementById("aluno-letra"),
    erro: document.getElementById("aluno-erro"),
    salvar: document.getElementById("aluno-salvar"),
  };
  var editando = null;

  function erroNaJanela(texto) {
    janela.erro.textContent = texto;
    janela.erro.hidden = !texto;
  }

  function editar(a) {
    editando = a;
    erroNaJanela("");
    janela.matricula.textContent = "Matrícula " + a.matricula;
    janela.nome.value = a.nome;
    janela.escola.innerHTML = rede.escolas.map(function (e) {
      return '<option value="' + Util.escapar(e.id) + '">' + Util.escapar(e.nome) + "</option>";
    }).join("");
    var m = (a.turmaId || "").match(/^(.+)-(\d)([a-z])$/);
    if (m) {
      janela.escola.value = m[1];
      janela.serie.value = m[2];
      // Turma com letra fora da lista (ex.: "G"): entra na lista para não se perder
      if (!janela.letra.querySelector('option[value="' + m[3] + '"]')) janela.letra.add(new Option(m[3].toUpperCase(), m[3]));
      janela.letra.value = m[3];
    }
    Layout.abrirModal(janela.modal);
    janela.nome.focus();
  }

  janela.form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (ocupado) return;
    var nome = janela.nome.value.trim();
    if (!nome) return erroNaJanela("Digite o nome do aluno.");
    ocupado = true;
    janela.salvar.disabled = true;
    Rede.alterarAluno(editando.matricula, {
      nome: nome,
      escolaId: janela.escola.value,
      serie: +janela.serie.value,
      letra: janela.letra.value.toUpperCase(),
    })
      .then(function () {
        Layout.fecharModal(janela.modal);
        Layout.aviso("Aluno atualizado.", { icone: "check", tipo: "sucesso" });
        return carregar().catch(function () {});
      })
      .catch(function (x) {
        erroNaJanela(x.message);
      })
      .then(function () {
        ocupado = false;
        janela.salvar.disabled = false;
      });
  });

  function ativar(a, ativo) {
    ocupado = true;
    Rede.ativarAluno(a.matricula, ativo)
      .then(function () {
        if (!ativo) {
          Senhas.esquecer(a.matricula);
          Senhas.mostrar();
        }
        Layout.aviso(ativo ? "Conta reativada." : "Conta desativada.", { icone: "check", tipo: "sucesso" });
      })
      .catch(falhou)
      .then(function () {
        ocupado = false;
        return carregar();
      })
      .catch(function () {});
  }

  el.senhasTurma.addEventListener("click", function () {
    var lista = semEntrar();
    if (confirm("Gerar senhas novas para " + plural(lista.length, "aluno", "alunos") + " que ainda não entraram?\n\nAs senhas já entregues a eles param de funcionar.")) novasSenhas(lista);
  });

  el.salvosLinhas.addEventListener("click", function (e) {
    var b = e.target.closest("[data-acao]");
    if (!b || ocupado) return;
    var a = rede.alunos.filter(function (x) {
      return x.matricula === b.getAttribute("data-matricula");
    })[0];
    if (!a) return;
    var acao = b.getAttribute("data-acao");
    if (acao === "editar") editar(a);
    else if (acao === "ativar") ativar(a, true);
    else if (acao === "desativar") {
      if (confirm("Desativar a conta de " + a.nome + "?\n\nO aluno sai na hora e não entra mais. Os estudos ficam guardados e dá para reativar depois.")) ativar(a, false);
    } else if (acao === "senha") {
      if (confirm("Gerar uma senha nova para " + a.nome + "?\n\nA senha de agora para de funcionar. Os estudos continuam guardados.")) novasSenhas([a]);
    } else if (Senhas.confirmarExclusao(a, "Os estudos, planos e conquistas somem junto. Não dá para desfazer.")) {
      Rede.excluirAluno(a.matricula)
        .then(function () {
          Senhas.esquecer(a.matricula);
          Senhas.mostrar();
          Layout.aviso("Conta excluída.", { icone: "trash" });
        })
        .catch(falhou)
        .then(carregar)
        .catch(function () {});
    }
  });

  function processar(texto) {
    if (ocupado) return;
    // Lista fresquinha, para apontar quem já tem conta
    carregar().then(function () {
      mostrar(conferir(texto));
    }).catch(falhou);
  }

  /* ---------------- Ações ---------------- */
  el.modelo.addEventListener("click", function () {
    var csv =
      "﻿nome;matricula;escola;turma\r\n" +
      "Maria Eduarda Souza;202600101;EMEB Governador Pedro Ivo Campos;8º ano A\r\n" +
      "João Pedro Schmidt;202600102;EMEB Ana Régis Arantes;6º ano A\r\n";
    var url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    var a = document.createElement("a");
    a.href = url;
    a.download = "modelo-cadastro-alunos.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
  });

  function lerArquivo(arq) {
    if (!arq) return;
    if (/\.xlsx?$/i.test(arq.name)) {
      Layout.aviso("Esse é um arquivo do Excel. Abra no Excel e use Salvar como → CSV.", { icone: "info", duracao: 5000 });
      return;
    }
    var leitor = new FileReader();
    leitor.onload = function () {
      var texto = String(leitor.result);
      // Excel antigo salva em Windows-1252: se vierem caracteres quebrados, lê de novo assim
      if (texto.indexOf("�") !== -1) {
        var outro = new FileReader();
        outro.onload = function () {
          processar(String(outro.result));
        };
        outro.readAsText(arq, "windows-1252");
        return;
      }
      processar(texto);
    };
    leitor.readAsText(arq, "utf-8");
  }

  el.arquivo.addEventListener("change", function () {
    lerArquivo(el.arquivo.files[0]);
    el.arquivo.value = "";
  });

  ["dragenter", "dragover"].forEach(function (t) {
    el.zona.addEventListener(t, function (e) {
      e.preventDefault();
      el.zona.classList.add("arrastando");
    });
  });
  ["dragleave", "drop"].forEach(function (t) {
    el.zona.addEventListener(t, function (e) {
      e.preventDefault();
      el.zona.classList.remove("arrastando");
    });
  });
  el.zona.addEventListener("drop", function (e) {
    lerArquivo(e.dataTransfer.files[0]);
  });

  el.conferir.addEventListener("click", function () {
    if (!el.colar.value.trim()) return;
    processar(el.colar.value);
  });

  el.limpar.addEventListener("click", function () {
    conferidos = [];
    el.resultado.hidden = true;
    el.colar.value = "";
  });

  el.salvar.addEventListener("click", function () {
    var fila = comAcao("criar"), mudancas = comAcao("mudar");
    if ((!fila.length && !mudancas.length) || ocupado) return;
    if (mudancas.length && !confirm(plural(mudancas.length, "aluno vai", "alunos vão") + " mudar de turma, como está na planilha.\n\nAs senhas e os estudos continuam os mesmos. Continuar?")) return;
    ocupado = true;
    el.salvar.disabled = el.limpar.disabled = true;
    var total = fila.length, criados = 0, mudados = 0, recusas = {}, parou = false;

    function mudarTurma() {
      var a = mudancas[mudados];
      if (!a) return;
      el.salvar.textContent = "Mudando de turma… " + mudados + " de " + mudancas.length;
      return Rede.alterarAluno(a.matricula, { nome: a.nome, escolaId: a.escolaId, serie: a.serie, letra: a.letra }).then(function () {
        mudados++;
        return mudarTurma();
      });
    }

    function lote(inicio) {
      if (inicio >= total) return;
      el.salvar.textContent = "Criando… " + inicio + " de " + total;
      return Rede.criarAlunos(fila.slice(inicio, inicio + LOTE).map(function (a) {
        return { matricula: a.matricula, nome: a.nome, escolaId: a.escolaId, serie: a.serie, letra: a.letra };
      })).then(function (r) {
        criados += r.criados.length;
        Senhas.guardar(r.criados);
        r.recusados.forEach(function (x) {
          recusas[x.matricula] = x.erro;
        });
        return lote(inicio + LOTE);
      });
    }

    Promise.resolve(mudarTurma())
      .then(function () {
        return lote(0);
      })
      .catch(function (e) {
        parou = true;
        falhou({ message: "Parou no meio: " + e.message + " Envie a planilha de novo: quem já foi feito é pulado." });
      })
      .then(function () {
        return carregar().catch(function () {});
      })
      .then(function () {
        ocupado = false;
        el.salvar.disabled = el.limpar.disabled = false;
        var feito = [
          criados ? plural(criados, "conta criada", "contas criadas") : "",
          mudados ? plural(mudados, "aluno mudou de turma", "alunos mudaram de turma") : "",
        ].filter(Boolean).join(" e ");
        if (feito) Layout.aviso(feito + "!", { icone: "check", tipo: "sucesso" });
        // Continuam na tela só as linhas com erro, para corrigir na planilha
        fila.forEach(function (a) {
          if (recusas[a.matricula]) a.erros = [recusas[a.matricula]];
        });
        var sobraram = conferidos.filter(function (a) {
          return a.erros.length;
        });
        if (sobraram.length && !parou) {
          mostrar({ alunos: sobraram });
        } else {
          el.resultado.hidden = true;
        }
        if (!parou) el.colar.value = "";
        Senhas.mostrar(true);
      });
  });

  carregar().catch(function () {});
})();
