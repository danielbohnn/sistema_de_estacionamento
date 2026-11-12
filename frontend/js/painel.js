const Painel = (() => {
  let toastTimer = null;

  function toast(message) {
    const box = document.getElementById("toast");
    box.textContent = message;
    box.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => box.classList.remove("show"), 2500);
  }

  function showView(view) {
    document.querySelectorAll(".nav-link").forEach((link) => {
      link.classList.toggle("active", link.dataset.view === view);
    });
    document.querySelectorAll("main > section").forEach((section) => {
      section.classList.toggle("hidden", section.id !== `view-${view}`);
    });
    history.replaceState(null, "", `#${view}`);
    if (view === "tarifas") Tarifas.aoExibir();
  }

  function init() {
    const session = Auth.requireSession();
    if (!session) return;

    document.getElementById("user-name").textContent = session.name;
    document.getElementById("user-role").textContent = Auth.ROLE_LABELS[session.role];
    document.getElementById("logout-btn").addEventListener("click", Auth.logout);

    document.querySelectorAll(".nav-link").forEach((link) => {
      link.addEventListener("click", () => showView(link.dataset.view));
    });

    document.querySelectorAll("dialog [data-close]").forEach((button) => {
      button.addEventListener("click", () => button.closest("dialog").close());
    });

    const views = ["vagas", "operacao", "mensalistas", "tarifas"];
    const initialView = location.hash.slice(1);

    Vagas.init();
    Mensalistas.init(session);
    Operacao.init();
    Tarifas.init(session);
    showView(views.includes(initialView) ? initialView : "vagas");
  }

  return { init, toast };
})();

document.addEventListener("DOMContentLoaded", Painel.init);
