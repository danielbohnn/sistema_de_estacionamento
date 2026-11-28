// RF01 - Autenticar Usuário

const Autenticacao = (() => {
  const URL_API = "http://localhost:8000";
  // A sessão fica no localStorage para valer em todas as abas (painel e catraca).
  const CHAVE_SESSAO = "estacionamento.sessao";
  const CHAVE_TENTATIVAS = "estacionamento.tentativasLogin";
  const DURACAO_SESSAO_MS = 8 * 60 * 60 * 1000;
  const MAX_TENTATIVAS = 5;
  const DURACAO_BLOQUEIO_MS = 5 * 60 * 1000;

  const PERFIS = {
    ADMIN: "admin",
    OPERADOR: "operador",
  };

  const NOMES_PERFIS = {
    [PERFIS.ADMIN]: "Administrador",
    [PERFIS.OPERADOR]: "Operador de Caixa",
  };

  // Em caso de erro, o status HTTP fica em erro.status.
  async function requisicao(caminho, { metodo = "GET", corpo, token } = {}) {
    const cabecalhos = {};
    if (corpo !== undefined) cabecalhos["Content-Type"] = "application/json";
    if (token) cabecalhos.Authorization = `Bearer ${token}`;

    let resposta;
    try {
      resposta = await fetch(`${URL_API}${caminho}`, {
        method: metodo,
        headers: cabecalhos,
        body: corpo === undefined ? undefined : JSON.stringify(corpo),
      });
    } catch {
      const erro = new Error(`Não foi possível conectar ao servidor em ${URL_API}.`);
      erro.status = 0;
      throw erro;
    }

    if (resposta.status === 204) return null;

    const dados = await resposta.json().catch(() => null);
    if (!resposta.ok) {
      const erro = new Error(typeof dados?.detail === "string" ? dados.detail : `Erro HTTP ${resposta.status}`);
      erro.status = resposta.status;
      throw erro;
    }
    return dados;
  }

  function lerTentativas() {
    try {
      return JSON.parse(localStorage.getItem(CHAVE_TENTATIVAS)) || { quantidade: 0, bloqueadoAte: 0 };
    } catch {
      return { quantidade: 0, bloqueadoAte: 0 };
    }
  }

  function gravarTentativas(tentativas) {
    localStorage.setItem(CHAVE_TENTATIVAS, JSON.stringify(tentativas));
  }

  async function entrar(usuario, senha) {
    const restante = Math.max(0, lerTentativas().bloqueadoAte - Date.now());
    if (restante > 0) {
      const minutos = Math.ceil(restante / 60000);
      throw new Error(`Muitas tentativas inválidas. Tente novamente em ${minutos} min.`);
    }

    let dados = null;
    try {
      dados = await requisicao("/login", {
        metodo: "POST",
        corpo: { usuario: usuario.trim().toLowerCase(), senha },
      });
    } catch (erro) {
      if (erro.status !== 401) throw erro;
    }

    if (!dados) {
      const tentativas = lerTentativas();
      tentativas.quantidade += 1;
      if (tentativas.quantidade >= MAX_TENTATIVAS) {
        gravarTentativas({ quantidade: 0, bloqueadoAte: Date.now() + DURACAO_BLOQUEIO_MS });
        throw new Error("Acesso bloqueado por 5 minutos após tentativas inválidas.");
      }
      gravarTentativas(tentativas);
      const sobra = MAX_TENTATIVAS - tentativas.quantidade;
      throw new Error(`Usuário ou senha inválidos. ${sobra} tentativa(s) restante(s).`);
    }

    gravarTentativas({ quantidade: 0, bloqueadoAte: 0 });

    const sessao = {
      token: dados.token,
      usuario: dados.usuario,
      nome: dados.nome,
      perfil: dados.perfil,
      expiraEm: Date.now() + DURACAO_SESSAO_MS,
    };
    localStorage.setItem(CHAVE_SESSAO, JSON.stringify(sessao));
    return sessao;
  }

  async function sair() {
    const sessao = obterSessao();
    if (sessao) {
      await requisicao("/logout", { metodo: "POST", token: sessao.token }).catch(() => {});
    }
    localStorage.removeItem(CHAVE_SESSAO);
    window.location.href = "index.html";
  }

  function obterSessao() {
    try {
      const sessao = JSON.parse(localStorage.getItem(CHAVE_SESSAO));
      if (!sessao || !sessao.token || sessao.expiraEm < Date.now()) {
        localStorage.removeItem(CHAVE_SESSAO);
        return null;
      }
      return sessao;
    } catch {
      return null;
    }
  }

  // Manda para o login e depois volta para a página atual.
  function exigirSessao() {
    const sessao = obterSessao();
    if (!sessao) {
      const pagina = location.pathname.split("/").pop() || "painel.html";
      window.location.href = `index.html?voltar=${encodeURIComponent(pagina)}`;
      return null;
    }
    return sessao;
  }

  function ehAdmin(sessao = obterSessao()) {
    return sessao?.perfil === PERFIS.ADMIN;
  }

  // Mesma coisa que requisicao(), mas enviando o token.
  async function api(caminho, opcoes = {}) {
    const sessao = exigirSessao();
    try {
      return await requisicao(caminho, { ...opcoes, token: sessao?.token });
    } catch (erro) {
      if (erro.status === 401) {
        localStorage.removeItem(CHAVE_SESSAO);
        window.location.href = "index.html";
      }
      throw erro;
    }
  }

  return { NOMES_PERFIS, entrar, sair, obterSessao, exigirSessao, ehAdmin, api, requisicao };
})();
