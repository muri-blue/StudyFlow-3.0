/* =========================================================
   StudyFlow — eventos.js
   Eventos do calendário (provas, tarefas e trabalhos).
   Usado pelo Calendário e pela tela Estudar.
   ========================================================= */
(function () {
  "use strict";

  var TIPOS = { tarefa: "Tarefa", prova: "Prova", trabalho: "Trabalho" };
  var PRIORIDADES = { alta: "Alta", media: "Média", baixa: "Baixa" };

  function ler() {
    var lista = Dados.ler("eventos", null);
    if (lista === null) lista = Dados.salvar("eventos", []);
    return lista;
  }

  /**
   * Eventos que o professor criou para a turma do aluno (js/rede.js).
   * Só leitura para o aluno: aparecem com "daTurma: true".
   * Vêm de Dados.eventosDaTurma (cópia do que está no servidor).
   */
  function daTurma() {
    // Vêm de outra pessoa (o professor): tipo e prioridade só podem ser
    // valores conhecidos, porque viram classe CSS e ícone na tela.
    return Dados.eventosDaTurma().map(function (e) {
      return Object.assign({}, e, {
        daTurma: true,
        tipo: TIPOS[e.tipo] ? e.tipo : "tarefa",
        prioridade: PRIORIDADES[e.prioridade] ? e.prioridade : "media",
      });
    });
  }

  function ordenar(a, b) {
    return (a.data + (a.hora || "")).localeCompare(b.data + (b.hora || ""));
  }

  var Eventos = {
    TIPOS: TIPOS,
    PRIORIDADES: PRIORIDADES,

    /** Eventos do aluno + os que o professor criou para a turma. */
    todos: function () {
      return ler().concat(daTurma()).sort(ordenar);
    },

    doDia: function (iso) {
      return Eventos.todos().filter(function (e) {
        return e.data === iso;
      });
    },

    entre: function (inicioISO, fimISO) {
      return Eventos.todos().filter(function (e) {
        return e.data >= inicioISO && e.data <= fimISO;
      });
    },

    buscar: function (id) {
      return ler().filter(function (e) {
        return e.id === id;
      })[0] || null;
    },

    adicionar: function (dados) {
      var lista = ler();
      var ev = {
        id: Util.id(),
        titulo: String(dados.titulo || "").trim(),
        data: dados.data,
        hora: dados.hora || "",
        materia: String(dados.materia || "").trim(),
        tipo: TIPOS[dados.tipo] ? dados.tipo : "tarefa",
        prioridade: PRIORIDADES[dados.prioridade] ? dados.prioridade : "media",
      };
      lista.push(ev);
      Dados.salvar("eventos", lista);
      if (window.Conquistas) {
        Conquistas.registrar("eventos");
      }
      if (window.EstadoMascote) EstadoMascote.ganhar({ xp: 5 });
      return ev;
    },

    atualizar: function (id, dados) {
      var lista = ler().map(function (e) {
        return e.id === id ? Object.assign({}, e, dados, { id: id }) : e;
      });
      Dados.salvar("eventos", lista);
    },

    remover: function (id) {
      Dados.salvar(
        "eventos",
        ler().filter(function (e) {
          return e.id !== id;
        })
      );
    },
  };

  window.Eventos = Eventos;
})();
