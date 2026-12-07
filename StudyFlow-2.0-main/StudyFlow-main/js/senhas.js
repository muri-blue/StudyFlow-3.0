/* =========================================================
   StudyFlow — senhas.js
   Seção "Senhas para entregar" (Cadastro de alunos e Professores):
   mostra as senhas iniciais e monta os cartões para imprimir.
   Elas ficam só na memória desta página, até imprimir.

   Uso: Senhas.ligar({ grupo: function (s) → "8º ano A — ...",
                       ocupado: function () → true/false });
        Senhas.guardar([{ matricula, nome, senha, ... }]); Senhas.mostrar(true);
   ========================================================= */
(function () {
  "use strict";

  var el = {
    secao: document.getElementById("senhas"),
    titulo: document.getElementById("t-senhas"),
    total: document.getElementById("senhas-total"),
    linhas: document.getElementById("senhas-linhas"),
    entregues: document.getElementById("btn-entregues"),
    imprimir: document.getElementById("btn-imprimir"),
    folhas: document.getElementById("folhas"),
  };

  var lista = [];
  var opcoes = {
    grupo: function () {
      return "";
    },
    ocupado: function () {
      return false;
    },
  };

  function esquecer(matricula) {
    lista = lista.filter(function (s) {
      return s.matricula !== matricula;
    });
  }

  function guardar(novas) {
    novas.forEach(function (n) {
      esquecer(n.matricula);
      lista.push(n);
    });
  }

  function mostrar(rolar) {
    el.secao.hidden = !lista.length;
    document.body.classList.toggle("tem-senhas", !!lista.length);
    var grupo = opcoes.grupo;
    lista.sort(function (a, b) {
      return grupo(a).localeCompare(grupo(b), "pt-BR") || a.nome.localeCompare(b.nome, "pt-BR");
    });
    el.total.innerHTML = lista.length
      ? '<span class="situacao situacao--ok">' + lista.length + (lista.length === 1 ? " senha" : " senhas") + "</span>"
      : "";
    var grupos = {};
    el.linhas.innerHTML = lista.map(function (s) {
      var g = grupo(s);
      (grupos[g] = grupos[g] || []).push(s);
      return "<tr><td><strong>" + Util.escapar(s.nome) + "</strong></td><td>" + Util.escapar(g) + '</td><td data-rotulo="Matrícula">' +
        Util.escapar(s.matricula) + '</td><td data-rotulo="Senha"><span class="senha-inicial">' + Util.escapar(s.senha) + "</span></td></tr>";
    }).join("");
    // Papel: uma folha por grupo, com cartões para recortar
    el.folhas.innerHTML = Object.keys(grupos).map(function (g) {
      return '<section class="folha"><h2>' + Util.escapar(g) + '</h2><div class="folha__cartoes">' +
        grupos[g].map(function (s) {
          return '<div class="cartao-senha"><b>' + Util.escapar(s.nome) + "</b>StudyFlow: " + Util.escapar(window.location.host) +
            "<br />Matrícula: <code>" + Util.escapar(s.matricula) + "</code><br />Senha inicial: <code>" + Util.escapar(s.senha) +
            "</code><small>No primeiro acesso, você cria uma senha só sua.</small></div>";
        }).join("") + "</div></section>";
    }).join("");
    if (rolar && lista.length) {
      el.secao.scrollIntoView({ behavior: Layout.semAnimacao() ? "auto" : "smooth", block: "start" });
      el.titulo.focus({ preventScroll: true });
    }
  }

  el.imprimir.addEventListener("click", function () {
    window.print();
  });

  el.entregues.addEventListener("click", function () {
    if (!confirm("Esconder as senhas?\n\nElas não aparecem de novo. Se faltar alguma, use Nova senha.")) return;
    lista = [];
    mostrar();
  });

  // Sair da página sem imprimir perderia as senhas
  window.addEventListener("beforeunload", function (e) {
    if (!lista.length && !opcoes.ocupado()) return;
    e.preventDefault();
    e.returnValue = "";
  });

  /** Excluir não tem volta: quem já entrou (e tem coisas guardadas) pede a matrícula digitada. */
  function confirmarExclusao(p, oQueSome) {
    var quem = p.nome + " (matrícula " + p.matricula + ")";
    if (p.situacao === "nunca") return confirm("Excluir a conta de " + quem + "?");
    var r = prompt("Excluir PARA SEMPRE a conta de " + quem + "?\n\n" + oQueSome + "\n\nPara confirmar, digite a matrícula:");
    if (r === null) return false;
    if (r.trim().toLowerCase() === p.matricula.toLowerCase()) return true;
    Layout.aviso("A matrícula não confere. Nada foi excluído.", { icone: "info", duracao: 4000 });
    return false;
  }

  window.Senhas = {
    confirmarExclusao: confirmarExclusao,
    ligar: function (o) {
      opcoes = o;
    },
    guardar: guardar,
    esquecer: esquecer,
    mostrar: mostrar,
  };
})();
