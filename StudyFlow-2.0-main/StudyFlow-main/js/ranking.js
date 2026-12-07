/* =========================================================
   StudyFlow — ranking.js
   Ranking da TURMA: cada turma tem o seu, e só os colegas da
   mesma turma competem entre si.
   - Aluno: vê o ranking da própria turma.
   - Professor: escolhe entre as turmas dele.
   Dados vêm do js/rede.js.
   ========================================================= */
(function () {
  "use strict";

  var el = {
    titulo: document.getElementById("titulo"),
    subtitulo: document.getElementById("subtitulo"),
    seletor: document.getElementById("seletor"),
    voce: document.getElementById("voce"),
    podio: document.getElementById("podio"),
    lista: document.getElementById("lista"),
    cartaoLista: document.getElementById("cartao-lista"),
    como: document.getElementById("como"),
  };

  var estado = { turmas: [], turmaId: null };
  var ehAluno = Auth.pode("aluno");

  // "Como ganhar pontos" e as regras são para quem participa
  if (!ehAluno) document.getElementById("instrucoes").remove();

  /* ---------------- Peças ---------------- */
  var CORES = ["#4f46e5", "#0e7490", "#be185d", "#047857", "#b45309", "#7c3aed", "#1d4ed8", "#b91c1c"];

  /** Bolinha com as iniciais. A cor sai do nome (a do próprio aluno é a do perfil). */
  function avatar(item, classe) {
    var soma = 0;
    for (var i = 0; i < item.nome.length; i++) soma += item.nome.charCodeAt(i);
    var cor = item.voce ? Auth.corAvatar() : CORES[soma % CORES.length];
    return '<span class="' + classe + '" style="background-color:' + Util.escapar(cor) + '" aria-hidden="true">' + Util.escapar(Util.iniciais(item.nome)) + "</span>";
  }

  function lugarPodio(item, lugar) {
    var coroa = lugar === 1 ? '<span class="podio__coroa" data-icone="crown" data-tamanho="30" aria-hidden="true"></span>' : "";
    return (
      '<div class="podio__lugar podio__lugar--' + lugar + (item ? (item.voce ? " eu" : "") : " podio__lugar--vago") + '">' +
      (item
        ? '<span class="sr-only">' + lugar + "º lugar</span>" + '<span class="podio__foto">' + coroa + avatar(item, "podio__avatar") + "</span>" +
          '<span class="podio__nome">' + Util.escapar(item.nome) + "</span>" +
          '<span class="podio__pontos">' + (item.voce ? "Você • " : "") + item.pontos.toLocaleString("pt-BR") + " pts</span>"
        : '<span class="podio__foto"><span class="podio__avatar">?</span></span><span class="podio__pontos">Lugar livre</span>') +
      '<span class="podio__base" aria-hidden="true">' + lugar + "</span>" +
      "</div>"
    );
  }

  function linha(item, i) {
    return (
      '<li class="' + (item.voce ? "eu" : "") + '" style="--i:' + i + '">' +
      '<span class="ranking__pos">' + item.posicao + "º</span>" +
      avatar(item, "ranking__avatar") +
      '<span class="ranking__quem"><strong>' + Util.escapar(item.nome) + "</strong></span>" +
      (item.voce ? '<span class="ranking__selo">Você</span>' : "") +
      '<span class="ranking__pontos">' + item.pontos.toLocaleString("pt-BR") + "<small> pts</small></span>" +
      "</li>"
    );
  }

  function renderVoce(r) {
    el.voce.className = "ranking__voce";
    if (!r.voce) {
      el.voce.innerHTML = ""; // professor ou Secretaria: só olha
      return;
    }
    if (r.voce.foraDoRanking) {
      el.voce.className = "ranking__voce ranking__voce--neutro";
      el.voce.innerHTML = '<div><strong>Você não aparece no ranking</strong><span>Foi sua escolha. Para participar, ligue em <a href="configuracoes.html">Configurações</a>.</span></div>';
      return;
    }
    var meu = r.lista.filter(function (i) {
      return i.voce;
    })[0];
    if (!meu) {
      el.voce.innerHTML = "";
      return;
    }
    var texto, barra = "";
    if (meu.posicao === 1) {
      texto = "Você está em 1º lugar na turma! Continue estudando para manter a liderança.";
    } else {
      var acima = r.lista.filter(function (i) {
        return i.posicao === meu.posicao - 1;
      })[0];
      barra = '<div class="ranking__barra" aria-hidden="true"><i style="width:' + (acima.pontos ? Util.limitar(Math.round((meu.pontos / acima.pontos) * 100), 4, 100) : 100) + '%"></i></div>';
      texto = "Faltam " + (acima.pontos - meu.pontos + 1) + " pontos para passar " + Util.escapar(acima.nome) + " (" + acima.posicao + "º). Uma sessão de foco vale " + Rede.PONTOS.sessoesFoco + "!";
    }
    // Sem "de N alunos": ninguém precisa ver que está entre os últimos
    el.voce.innerHTML =
      '<span class="ranking__voce-pos' + (meu.posicao === 1 ? " ranking__voce-pos--1" : "") + '">' + meu.posicao + "º</span>" +
      "<div><strong>Sua posição: " + meu.posicao + "º • " + meu.pontos.toLocaleString("pt-BR") + " pontos</strong>" + barra + "<span>" + texto + "</span></div>";
  }

  /* ---------------- Desenho ---------------- */
  function renderSeletor() {
    el.seletor.hidden = estado.turmas.length < 2;
    el.seletor.innerHTML = estado.turmas.map(function (t) {
      return '<button type="button" data-turma="' + t.id + '" aria-pressed="' + (t.id === estado.turmaId) + '">' + Util.escapar(t.nome) + "</button>";
    }).join("");
  }

  function render() {
    renderSeletor();
    var turmaId = estado.turmaId;
    Rede.rankingDaTurma(turmaId).then(function (r) {
      if (turmaId !== estado.turmaId) return; // trocou de turma enquanto carregava
      el.titulo.textContent = "Ranking do " + r.turma.nome;
      el.subtitulo.textContent = r.turma.escola + (ehAluno ? " • só os colegas desta turma" : "");
      renderVoce(r);

      if (!r.lista.length) {
        el.cartaoLista.hidden = true;
        el.podio.innerHTML = '<div class="podio__vazio"><span data-icone="trophy" data-tamanho="52"></span><p>Ninguém no ranking desta turma ainda.' + (ehAluno ? " Estude um pouquinho e seja o primeiro!" : "") + "</p></div>";
        return;
      }

      // pódio: 2º, 1º, 3º
      el.podio.innerHTML = lugarPodio(r.lista[1], 2) + lugarPodio(r.lista[0], 1) + lugarPodio(r.lista[2], 3);

      var h = r.lista.filter(function (i) {
        return i.posicao > 3 && i.posicao <= 10;
      }).map(linha).join("");
      var meu = r.lista.filter(function (i) {
        return i.voce;
      })[0];
      if (meu && meu.posicao > 10) h += '<li class="separador" aria-hidden="true">• • •</li>' + linha(meu, 8);
      el.lista.innerHTML = h;
      el.cartaoLista.hidden = !h;
    }).catch(falhou);
  }

  function falhou(e) {
    Layout.aviso(e.message || "Não consegui carregar o ranking.", { icone: "alert", tipo: "erro", duracao: 5000 });
  }

  function semTurma() {
    el.titulo.textContent = "Ranking da turma";
    el.subtitulo.textContent = "";
    el.voce.className = "ranking__voce ranking__voce--neutro";
    el.voce.innerHTML = "<div><strong>Sua conta ainda não está ligada a uma turma</strong><span>O ranking aparece quando " + (ehAluno ? "a escola" : "a Secretaria de Educação") + " vincular você a uma turma.</span></div>";
    document.querySelector(".palco").hidden = true;
    el.cartaoLista.hidden = true;
  }

  /* ---------------- Ações ---------------- */
  el.seletor.addEventListener("click", function (e) {
    var b = e.target.closest("[data-turma]");
    if (!b) return;
    estado.turmaId = b.getAttribute("data-turma");
    render();
  });

  var COMO = {
    sessoesFoco: ["Sessão de foco (Pomodoro) completa", "clock"],
    diasConcluidos: ["Dia de plano de estudo concluído", "checkSquare"],
    conquistas: ["Conquista desbloqueada", "trophy"],
    metas: ["Meta da semana concluída", "target"],
    diasSeguidos: ["Cada dia da sua sequência", "flame"],
  };
  el.como.innerHTML = Object.keys(COMO).map(function (k) {
    return '<li><span class="ranking__icone ranking__icone--' + k + '" data-icone="' + COMO[k][1] + '" data-tamanho="18"></span><span>' + COMO[k][0] + "</span><b>+" + Rede.PONTOS[k] + " pts</b></li>";
  }).join("");

  Rede.turmasDoRanking().then(function (turmas) {
    estado.turmas = turmas;
    if (!turmas.length) return semTurma();
    estado.turmaId = turmas[0].id;
    render();
  }).catch(falhou);
})();
