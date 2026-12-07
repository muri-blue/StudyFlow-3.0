/* =========================================================
   StudyFlow — login.js (index.html)
   ========================================================= */
(function () {
  "use strict";

  var form = document.getElementById("form-login");
  var campoMatricula = document.getElementById("matricula");
  var campoSenha = document.getElementById("senha");
  var mensagem = document.getElementById("mensagem");
  var botao = document.getElementById("botao-login");
  var esqueceu = document.getElementById("esqueceu");

  var cartao = document.querySelector(".login__card");

  function tremer() {
    cartao.classList.remove("tremer");
    void cartao.offsetWidth;
    cartao.classList.add("tremer");
  }

  function mostrar(texto, tipo) {
    if ((tipo || "erro") === "erro") tremer();
    mensagem.textContent = texto;
    mensagem.setAttribute("data-tipo", tipo || "erro");
    mensagem.hidden = false;
  }

  function limparErros() {
    mensagem.hidden = true;
    campoMatricula.removeAttribute("aria-invalid");
    campoSenha.removeAttribute("aria-invalid");
  }

  campoMatricula.addEventListener("input", limparErros);
  campoSenha.addEventListener("input", limparErros);

  /** Traz os dados do aluno; sem eles, não abre (para não gravar nada por cima). */
  function abrir(b) {
    b.textContent = "Carregando...";
    return Dados.sincronizar().then(function (ok) {
      if (!ok) {
        Auth.desistir();
        throw new Error("sem dados");
      }
      window.location.href = Auth.inicio();
    });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    limparErros();

    var matricula = campoMatricula.value.trim();
    var senha = campoSenha.value;

    if (!matricula) {
      campoMatricula.setAttribute("aria-invalid", "true");
      campoMatricula.focus();
      return mostrar("Digite sua matrícula.");
    }
    if (!senha) {
      campoSenha.setAttribute("aria-invalid", "true");
      campoSenha.focus();
      return mostrar("Digite sua senha.");
    }

    botao.disabled = true;
    botao.textContent = "Entrando...";

    function liberarBotao() {
      botao.disabled = false;
      botao.textContent = "Login";
    }

    // Pequena pausa só para o botão mostrar que algo aconteceu
    setTimeout(function () {
      Auth.entrar(matricula, senha)
        .then(function (usuario) {
          if (!usuario) {
            liberarBotao();
            campoSenha.value = "";
            campoMatricula.setAttribute("aria-invalid", "true");
            campoSenha.setAttribute("aria-invalid", "true");
            campoSenha.focus();
            mostrar("Matrícula ou senha incorretas. Confira e tente de novo.");
            return;
          }
          if (usuario.trocarSenha) {
            liberarBotao();
            campoSenha.value = "";
            return primeiroAcesso(usuario, senha);
          }
          return abrir(botao);
        })
        .catch(function (e) {
          liberarBotao();
          if (e && e.status === 429) {
            // Travado por muitas tentativas erradas: a mensagem vem do servidor
            campoSenha.value = "";
            mostrar(e.message);
          } else {
            mostrar("Não foi possível entrar agora. Confira a internet e tente de novo.");
          }
        });
    }, 350);
  });

  /* ---------------- Primeiro acesso: criar a senha ---------------- */
  var formNova = document.getElementById("form-nova");
  var novaSenha = document.getElementById("nova-senha");
  var novaRepetir = document.getElementById("nova-repetir");
  var novaVer = document.getElementById("nova-ver");
  var novaBotao = document.getElementById("nova-botao");
  var senhaInicial = ""; // a que a escola entregou (só na memória desta página)

  function trocarFormulario(novo) {
    mensagem.hidden = true;
    form.hidden = novo;
    formNova.hidden = !novo;
    document.querySelector(".login__titulo").textContent = novo ? "Crie sua senha" : "Faça Login";
    mensagem = document.getElementById(novo ? "nova-mensagem" : "mensagem");
    mensagem.hidden = true;
    cartao.classList.remove("tremer", "login__card--entrando");
    void cartao.offsetWidth;
    cartao.classList.add("login__card--entrando");
  }

  function primeiroAcesso(usuario, senha) {
    senhaInicial = senha;
    document.getElementById("nova-nome").textContent = usuario.nome.split(" ")[0];
    document.getElementById("nova-matricula").value = usuario.matricula;
    trocarFormulario(true);
    novaSenha.focus();
  }

  function voltarAoLogin() {
    senhaInicial = novaSenha.value = novaRepetir.value = "";
    novaVer.checked = false;
    novaSenha.type = novaRepetir.type = "password";
    trocarFormulario(false);
  }

  novaVer.addEventListener("change", function () {
    novaSenha.type = novaRepetir.type = novaVer.checked ? "text" : "password";
  });

  [novaSenha, novaRepetir].forEach(function (c) {
    c.addEventListener("input", function () {
      mensagem.hidden = true;
      c.removeAttribute("aria-invalid");
    });
  });

  formNova.addEventListener("submit", function (e) {
    e.preventDefault();
    function erro(campo, texto) {
      campo.setAttribute("aria-invalid", "true");
      campo.focus();
      mostrar(texto);
    }
    if (novaSenha.value.length < 6) return erro(novaSenha, "A senha precisa ter pelo menos 6 letras ou números.");
    if (novaSenha.value !== novaRepetir.value) return erro(novaRepetir, "As duas senhas não estão iguais.");
    mensagem.hidden = true;
    novaSenha.removeAttribute("aria-invalid");
    novaRepetir.removeAttribute("aria-invalid");
    novaBotao.disabled = true;
    novaBotao.textContent = "Salvando...";
    var salvou = false;
    Auth.trocarSenha(senhaInicial, novaSenha.value)
      .then(function () {
        salvou = true;
        return abrir(novaBotao);
      })
      .catch(function (e) {
        novaBotao.disabled = false;
        novaBotao.textContent = "Salvar";
        if (salvou) {
          voltarAoLogin();
          mostrar("Sua senha foi criada! Agora entre com ela.", "info");
        } else if (e.status === 401) {
          voltarAoLogin();
          mostrar("Demorou um pouco demais. Entre de novo com a senha da escola.", "info");
        } else if (e.status === 0) {
          mostrar("Sem internet. Confira e tente de novo.");
        } else {
          erro(novaSenha, e.message);
        }
      });
  });

  // Voltou para cá porque a sessão venceu no servidor
  if (/[?&]sessao=encerrada\b/.test(window.location.search)) {
    mostrar("Sua sessão terminou. Entre de novo.", "info");
    try {
      history.replaceState(null, "", window.location.pathname);
    } catch (e) {}
  }

  esqueceu.addEventListener("click", function () {
    mostrar("Peça uma senha nova na secretaria da sua escola. Com ela, você entra e cria outra só sua.", "info");
  });

  // Se o brasão não carregar, esconde a imagem quebrada
  var brasao = document.querySelector(".prefeitura-login img");
  if (brasao) {
    var esconder = function () {
      brasao.hidden = true;
    };
    brasao.addEventListener("error", esconder);
    if (brasao.complete && brasao.naturalWidth === 0) esconder();
  }
})();
