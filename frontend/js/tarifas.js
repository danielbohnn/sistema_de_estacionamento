// RF02 - Gerenciar Tarifas. Cadastro e alteração só para o administrador.

const Tarifas = (() => {
  const el = (id) => document.getElementById(id);
  const currency = (value) =>
    Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  let canEdit = false;
  let lista = [];

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text ?? "";
    return div.innerHTML;
  }

  function render() {
    const ativa = lista.find((tarifa) => tarifa.ativa);
    el("t-stat-nome").textContent = ativa ? ativa.nome : "Nenhuma";
    el("t-stat-primeira").textContent = ativa ? currency(ativa.valor_primeira_hora) : "—";
    el("t-stat-adicional").textContent = ativa ? currency(ativa.valor_hora_adicional) : "—";

    const tbody = el("tarifas-tbody");
    if (!canEdit) {
      tbody.innerHTML = '<tr><td colspan="5" class="empty">Consulta indisponível para o operador.</td></tr>';
      return;
    }
    if (!lista.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="empty">Nenhuma tarifa cadastrada.</td></tr>';
      return;
    }

    tbody.innerHTML = lista
      .map((tarifa) => {
        const situacao = tarifa.ativa ? "ativa" : "inativa";
        return `
          <tr>
            <td>${escapeHtml(tarifa.nome)}</td>
            <td>${currency(tarifa.valor_primeira_hora)}</td>
            <td>${currency(tarifa.valor_hora_adicional)}</td>
            <td><span class="badge badge-${situacao}">${tarifa.ativa ? "Ativa" : "Inativa"}</span></td>
            <td><button class="btn btn-outline btn-sm" data-id="${tarifa.id}">Editar</button></td>
          </tr>`;
      })
      .join("");
  }

  async function recarregar() {
    if (!canEdit) {
      lista = [];
      render();
      return;
    }
    try {
      const dados = await Auth.api("/tarifas");
      lista = dados.tarifas;
    } catch (erro) {
      Painel.toast(erro.message);
    }
    render();
  }

  function openForm(tarifa = null) {
    const form = el("tarifa-form");
    form.reset();
    form.querySelectorAll("[data-error-for]").forEach((campo) => (campo.textContent = ""));
    el("tarifa-dialog-title").textContent = tarifa ? "Editar tarifa" : "Nova tarifa";
    form.elements.id.value = tarifa ? tarifa.id : "";
    form.elements.nome.value = tarifa ? tarifa.nome : "";
    form.elements.primeira.value = tarifa ? tarifa.valor_primeira_hora : "";
    form.elements.adicional.value = tarifa ? tarifa.valor_hora_adicional : "";
    form.elements.ativa.value = tarifa && !tarifa.ativa ? "false" : "true";
    el("tarifa-dialog").showModal();
  }

  function validar(dados) {
    const erros = {};
    if (!dados.nome.trim()) erros.nome = "Informe o nome da tarifa.";
    if (dados.primeira === "" || Number(dados.primeira) < 0) erros.primeira = "Informe um valor maior ou igual a zero.";
    if (dados.adicional === "" || Number(dados.adicional) < 0) erros.adicional = "Informe um valor maior ou igual a zero.";
    return erros;
  }

  async function salvar(event) {
    event.preventDefault();
    if (!canEdit) return;

    const form = event.target;
    const dados = Object.fromEntries(new FormData(form).entries());
    const erros = validar(dados);
    form.querySelectorAll("[data-error-for]").forEach((campo) => {
      campo.textContent = erros[campo.dataset.errorFor] || "";
    });
    if (Object.keys(erros).length) return;

    const corpo = {
      nome: dados.nome.trim(),
      valor_primeira_hora: Number(dados.primeira),
      valor_hora_adicional: Number(dados.adicional),
      ativa: dados.ativa === "true",
    };
    const haviaOutraAtiva = corpo.ativa && lista.some((tarifa) => tarifa.ativa && String(tarifa.id) !== dados.id);

    try {
      if (dados.id) {
        await Auth.api(`/tarifas/${dados.id}`, { metodo: "PUT", corpo });
      } else {
        await Auth.api("/tarifas", { metodo: "POST", corpo });
      }
    } catch (erro) {
      Painel.toast(erro.message);
      return;
    }

    Painel.toast(haviaOutraAtiva ? "Tarifa salva. A anterior foi desativada." : "Tarifa salva.");
    el("tarifa-dialog").close();
    await recarregar();
  }

  function init(session) {
    canEdit = Auth.isAdmin(session);
    el("new-tarifa-btn").classList.toggle("hidden", !canEdit);
    el("tarifa-readonly").classList.toggle("hidden", canEdit);
    el("new-tarifa-btn").addEventListener("click", () => openForm());
    el("tarifa-form").addEventListener("submit", salvar);
    el("tarifas-tbody").addEventListener("click", (event) => {
      const botao = event.target.closest("button[data-id]");
      if (!botao) return;
      const tarifa = lista.find((item) => String(item.id) === botao.dataset.id);
      if (tarifa) openForm(tarifa);
    });
    render();
  }

  return { init, aoExibir: recarregar };
})();
