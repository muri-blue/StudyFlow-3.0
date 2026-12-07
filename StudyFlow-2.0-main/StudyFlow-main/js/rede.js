/* =========================================================
   StudyFlow — rede.js
   Turmas, alunos, ranking e painel da rede para as telas de
   gestão. Os dados vêm do servidor (servidor/api/painel.py),
   que confere o que cada conta pode ver.

   O cadastro de alunos cria contas de verdade (servidor/api/cadastro.py).
   ========================================================= */
(function () {
  "use strict";

  var DIA = 86400000;

  /**
   * Pontos do ranking: só o que é ESTUDO (perguntas ao Assistente não contam,
   * para ninguém ganhar pontos só mandando mensagem).
   */
  var PONTOS = { sessoesFoco: 10, diasConcluidos: 15, metas: 5, conquistas: 20, diasSeguidos: 5 };

  /* ---------------- Contas para o painel ---------------- */
  var SETE_DIAS = 7 * DIA;

  function ativoNaSemana(a) {
    return a.ultimoAcesso !== null && Date.now() - a.ultimoAcesso <= SETE_DIAS;
  }

  function caminho(turmaId, resto) {
    return "/api/turmas/" + encodeURIComponent(turmaId) + resto;
  }

  function turmasDaConta() {
    return Api.pedir("GET", "/api/turmas").then(function (r) {
      return r.turmas;
    });
  }

  var Rede = {
    /** Turmas da professora/professor logado. */
    minhasTurmas: turmasDaConta,

    alunosDaTurma: function (turmaId) {
      return Api.pedir("GET", caminho(turmaId, "/alunos")).then(function (r) {
        return r.alunos;
      });
    },

    /** Painel da Secretaria: só números agregados, sem nomes de alunos (LGPD). */
    resumoDaRede: function () {
      return Api.pedir("GET", "/api/rede");
    },

    eventosDaTurma: function (turmaId) {
      return Api.pedir("GET", caminho(turmaId, "/eventos")).then(function (r) {
        return r.eventos;
      });
    },

    criarEventoTurma: function (turmaId, dados) {
      return Api.pedir("POST", caminho(turmaId, "/eventos"), dados);
    },

    removerEventoTurma: function (turmaId, id) {
      return Api.pedir("DELETE", caminho(turmaId, "/eventos/" + encodeURIComponent(id)));
    },

    /** Cadastro (Secretaria): escolas, turmas e alunos que já têm conta. */
    cadastro: function () {
      return Api.pedir("GET", "/api/cadastro");
    },

    /** Cria contas de verdade (até 25 por vez). As senhas só vêm nesta resposta. */
    criarAlunos: function (alunos) {
      return Api.pedir("POST", "/api/cadastro", { alunos: alunos });
    },

    novaSenhaDoAluno: function (matricula) {
      return Api.pedir("POST", "/api/cadastro/" + encodeURIComponent(matricula) + "/senha");
    },

    alterarAluno: function (matricula, aluno) {
      return Api.pedir("PUT", "/api/cadastro/" + encodeURIComponent(matricula), aluno);
    },

    ativarAluno: function (matricula, ativo) {
      return Api.pedir("POST", "/api/cadastro/" + encodeURIComponent(matricula) + "/ativo", { ativo: ativo });
    },

    excluirAluno: function (matricula) {
      return Api.pedir("DELETE", "/api/cadastro/" + encodeURIComponent(matricula));
    },

    /** Professores e equipe: contas, turmas e escolas. */
    equipe: function () {
      return Api.pedir("GET", "/api/equipe");
    },

    /** A senha inicial só vem nesta resposta. */
    criarDaEquipe: function (pessoa) {
      return Api.pedir("POST", "/api/equipe", pessoa);
    },

    alterarDaEquipe: function (matricula, pessoa) {
      return Api.pedir("PUT", "/api/equipe/" + encodeURIComponent(matricula), pessoa);
    },

    novaSenhaDaEquipe: function (matricula) {
      return Api.pedir("POST", "/api/equipe/" + encodeURIComponent(matricula) + "/senha");
    },

    ativarDaEquipe: function (matricula, ativo) {
      return Api.pedir("POST", "/api/equipe/" + encodeURIComponent(matricula) + "/ativo", { ativo: ativo });
    },

    excluirDaEquipe: function (matricula) {
      return Api.pedir("DELETE", "/api/equipe/" + encodeURIComponent(matricula));
    },

    /** Turmas cujo ranking a conta pode ver: a do aluno, ou as do professor. */
    turmasDoRanking: turmasDaConta,

    PONTOS: PONTOS,

    /**
     * Ranking de UMA turma: só os alunos daquela turma competem entre si.
     * Mostra só "Nome S." e respeita quem escolheu não aparecer.
     * Quem nunca entrou não entra no ranking.
     */
    rankingDaTurma: function (turmaId) {
      return Api.pedir("GET", caminho(turmaId, "/ranking"));
    },

    ativoNaSemana: ativoNaSemana,
  };

  window.Rede = Rede;
})();
