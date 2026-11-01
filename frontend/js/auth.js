// RF01 - Autenticar Usuário
// Login feito pelo back-end (POST /login); o token fica na sessão do navegador.

const Auth = (() => {
  const API_URL = "http://localhost:8000";
  const SESSION_KEY = "estacionamento.session";
  const ATTEMPTS_KEY = "estacionamento.loginAttempts";
  const SESSION_DURATION_MS = 8 * 60 * 60 * 1000;
  const MAX_ATTEMPTS = 5;
  const LOCK_DURATION_MS = 5 * 60 * 1000;

  const ROLES = {
    ADMIN: "admin",
    OPERADOR: "operator",
  };

  const ROLE_LABELS = {
    [ROLES.ADMIN]: "Administrador",
    [ROLES.OPERADOR]: "Operador de Caixa",
  };

  // Requisição à API. Lança Error com o status HTTP em error.status.
  async function request(path, { method = "GET", body, token } = {}) {
    const headers = {};
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (token) headers.Authorization = `Bearer ${token}`;

    let response;
    try {
      response = await fetch(`${API_URL}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new Error(`Não foi possível conectar ao servidor em ${API_URL}.`);
    }

    if (response.status === 204) return null;

    const data = await response.json().catch(() => null);
    if (!response.ok) {
      const error = new Error(typeof data?.detail === "string" ? data.detail : `Erro HTTP ${response.status}`);
      error.status = response.status;
      throw error;
    }
    return data;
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

    let user = null;
    try {
      user = await request("/login", {
        method: "POST",
        body: { username: username.trim().toLowerCase(), password },
      });
    } catch (error) {
      if (error.status !== 401) throw error;
    }

    if (!user) {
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
      token: user.access_token,
      username: user.username,
      name: user.name,
      role: user.role,
      expiresAt: Date.now() + SESSION_DURATION_MS,
    };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return session;
  }

  async function logout() {
    const session = getSession();
    if (session) {
      await request("/logout", { method: "POST", token: session.token }).catch(() => {});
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
  async function api(path, options = {}) {
    const session = requireSession();
    try {
      return await request(path, { ...options, token: session?.token });
    } catch (error) {
      if (error.status === 401) {
        sessionStorage.removeItem(SESSION_KEY);
        window.location.href = "index.html";
      }
      throw error;
    }
  }

  return { ROLES, ROLE_LABELS, login, logout, getSession, requireSession, isAdmin, api };
})();
