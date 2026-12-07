/* =========================================================
   StudyFlow — ia.js
   IA de TESTE: só funciona em localhost, com a chave no arquivo
   servidor/api/chave-gemini.txt (ver servidor/api/dev_ia.py).
   No site no ar fica sempre desligada: o Assistente e os planos
   usam o conteúdo de demonstração.
   ========================================================= */
(function () {
  "use strict";

  var local = /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname);
  var pronta = !local || !Auth.usuario()
    ? Promise.resolve(false)
    : Api.pedir("GET", "/api/ia").then(
        function (r) {
          return !!r.ligada;
        },
        function () {
          return false;
        }
      );

  /** Texto da IA → HTML seguro: escapa tudo e só depois aplica negrito, listas e parágrafos. */
  function html(texto) {
    function linha(t) {
      return Util.escapar(t).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    }
    var saida = "";
    var lista = [];
    var par = [];
    function fechar() {
      if (par.length) saida += "<p>" + par.join("<br>") + "</p>";
      if (lista.length) saida += "<ul>" + lista.map(function (l) { return "<li>" + l + "</li>"; }).join("") + "</ul>";
      par = [];
      lista = [];
    }
    String(texto).split(/\r?\n/).forEach(function (l) {
      var item = /^\s*[-*•]\s+(.+)/.exec(l);
      if (item) {
        if (par.length) fechar();
        lista.push(linha(item[1]));
      } else if (!l.trim()) {
        fechar();
      } else {
        if (lista.length) fechar();
        var titulo = /^\s*#+\s*(.+)/.exec(l);
        par.push(titulo ? "<strong>" + linha(titulo[1]) + "</strong>" : linha(l.trim()));
      }
    });
    fechar();
    return saida;
  }

  window.IA = {
    /** Promise → true se a IA de teste estiver ligada neste computador. */
    ligada: function () {
      return pronta;
    },
    html: html,
    /** mensagens = [{ autor, texto }] → Promise com o texto da resposta. */
    conversar: function (mensagens) {
      return Api.pedir("POST", "/api/ia/chat", { mensagens: mensagens }).then(function (r) {
        return r.texto;
      });
    },
    /** Mesmo formato de GeradorEstudo.gerar, em Promise. Sem IA (ou se falhar), usa a demonstração. */
    gerarPlano: function (opcoes) {
      return pronta.then(function (sim) {
        if (!sim) return GeradorEstudo.gerar(opcoes);
        var sobra = 60000;
        var enviar = Object.assign({}, opcoes, {
          fontes: (opcoes.fontes || []).map(function (f) {
            var t = String(f.texto || "").slice(0, sobra);
            sobra -= t.length;
            return { nome: f.nome, texto: t };
          }),
        });
        return Api.pedir("POST", "/api/ia/plano", enviar).catch(function (e) {
          var gerado = GeradorEstudo.gerar(opcoes);
          gerado.avisoIA = "A IA não respondeu (" + e.message + ") O plano usou a demonstração.";
          return gerado;
        });
      });
    },
  };
})();
