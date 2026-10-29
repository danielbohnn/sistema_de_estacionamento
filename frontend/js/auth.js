// RF01 - Autenticar Usuário
// Autenticação simulada no front-end até o back-end expor um endpoint de login.

const Auth = (() => {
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

  const USERS = [
    { username: "admin", password: "admin123", name: "Administrador", role: ROLES.ADMIN },
    { username: "operador", password: "operador123", name: "Operador de Caixa", role: ROLES.OPERADOR },
  ];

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

  function login(username, password) {
    const remaining = lockRemainingMs();
    if (remaining > 0) {
      const minutes = Math.ceil(remaining / 60000);
      throw new Error(`Muitas tentativas inválidas. Tente novamente em ${minutes} min.`);
    }

    const user = USERS.find(
      (u) => u.username === username.trim().toLowerCase() && u.password === password,
    );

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
      username: user.username,
      name: user.name,
      role: user.role,
      expiresAt: Date.now() + SESSION_DURATION_MS,
    };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return session;
  }

  function logout() {
    sessionStorage.removeItem(SESSION_KEY);
    window.location.href = "index.html";
  }

  function getSession() {
    try {
      const session = JSON.parse(sessionStorage.getItem(SESSION_KEY));
      if (!session || session.expiresAt < Date.now()) {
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

  return { ROLES, ROLE_LABELS, login, logout, getSession, requireSession, isAdmin };
})();
