// RF01 - Autenticar Usuário
// Login feito pelo back-end (POST /login); o token fica na sessão do navegador.

const Auth = (() => {
  const URL_API = "http://localhost:8000";
  const SESSION_KEY = "estacionamento.session";
  const ATTEMPTS_KEY = "estacionamento.loginAttempts";
  const SESSION_DURATION_MS = 8 * 60 * 60 * 1000;
  const MAX_ATTEMPTS = 5;
  const LOCK_DURATION_MS = 5 * 60 * 1000;

  const ROLES = {
    ADMIN: "admin",
    OPERADOR: "operador",
  };

  const ROLE_LABELS = {
    [ROLES.ADMIN]: "Administrador",
    [ROLES.OPERADOR]: "Operador de Caixa",
  };

  function mensagemErro(dados, status) {
    if (typeof dados?.detail === "string") return dados.detail;
    if (Array.isArray(dados?.detail)) {
      const textos = dados.detail
        .map((item) => String(item.msg || "").replace(/^Value error,\s*/i, ""))
        .filter(Boolean);
      if (textos.length) return textos.join(" ");
    }
    return `Erro HTTP ${status}`;
  }

  // Requisição à API. Lança Error com o status HTTP em erro.status.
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
      throw new Error(`Não foi possível conectar ao servidor em ${URL_API}.`);
    }

    if (resposta.status === 204) return null;

    const dados = await resposta.json().catch(() => null);
    if (!resposta.ok) {
      const erro = new Error(mensagemErro(dados, resposta.status));
      erro.status = resposta.status;
      throw erro;
    }
    return dados;
  }

  function readAttempts() {
    try {
      return JSON.parse(localStorage.getItem(ATTEMPTS_KEY)) || { count: 0, lockedUntil: 0 };
    } catch {
      return { count: 0, lockedUntil: 0 };
    }
  }

  function writeAttempts(attempts) {
    localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(attempts));
  }

  function lockRemainingMs() {
    return Math.max(0, readAttempts().lockedUntil - Date.now());
  }

  async function login(username, password) {
    const remaining = lockRemainingMs();
    if (remaining > 0) {
      const minutes = Math.ceil(remaining / 60000);
      throw new Error(`Muitas tentativas inválidas. Tente novamente em ${minutes} min.`);
    }

    let usuario = null;
    try {
      usuario = await requisicao("/login", {
        metodo: "POST",
        corpo: { usuario: username.trim().toLowerCase(), senha: password },
      });
    } catch (erro) {
      if (erro.status !== 401) throw erro;
    }

    if (!usuario) {
      const attempts = readAttempts();
      attempts.count += 1;
      if (attempts.count >= MAX_ATTEMPTS) {
        attempts.lockedUntil = Date.now() + LOCK_DURATION_MS;
        attempts.count = 0;
        writeAttempts(attempts);
        throw new Error("Acesso bloqueado por 5 minutos após tentativas inválidas.");
      }
      writeAttempts(attempts);
      const left = MAX_ATTEMPTS - attempts.count;
      throw new Error(`Usuário ou senha inválidos. ${left} tentativa(s) restante(s).`);
    }

    writeAttempts({ count: 0, lockedUntil: 0 });

    const session = {
      token: usuario.token,
      username: usuario.usuario,
      name: usuario.nome,
      role: usuario.perfil,
      expiresAt: Date.now() + SESSION_DURATION_MS,
    };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return session;
  }

  async function logout() {
    const session = getSession();
    if (session) {
      await requisicao("/logout", { metodo: "POST", token: session.token }).catch(() => {});
    }
    sessionStorage.removeItem(SESSION_KEY);
    window.location.href = "index.html";
  }

  function getSession() {
    try {
      const session = JSON.parse(sessionStorage.getItem(SESSION_KEY));
      if (!session || !session.token || session.expiresAt < Date.now()) {
        sessionStorage.removeItem(SESSION_KEY);
        return null;
      }
      return session;
    } catch {
      return null;
    }
  }

  function requireSession() {
    const session = getSession();
    if (!session) {
      window.location.href = "index.html";
      return null;
    }
    return session;
  }

  function isAdmin(session = getSession()) {
    return session?.role === ROLES.ADMIN;
  }

  // Chamada autenticada usada pelos outros módulos (ex.: mensalistas).
  async function api(caminho, opcoes = {}) {
    const session = requireSession();
    try {
      return await requisicao(caminho, { ...opcoes, token: session?.token });
    } catch (erro) {
      if (erro.status === 401) {
        sessionStorage.removeItem(SESSION_KEY);
        window.location.href = "index.html";
      }
      throw erro;
    }
  }

  return { ROLES, ROLE_LABELS, login, logout, getSession, requireSession, isAdmin, api };
})();
