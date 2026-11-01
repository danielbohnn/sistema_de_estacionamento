// RF03 - Gerenciar Mensalistas
// Dados salvos pelo back-end (endpoints /monthly_customers).

const Mensalistas = (() => {
  const PLATE_REGEX = /^[A-Z]{3}-?\d[A-Z0-9]\d{2}$/;
  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const PLANO_LABELS = {
    diurno: "Diurno",
    noturno: "Noturno",
    integral: "Integral",
  };

  const STATUS_LABELS = {
    ativo: "Ativo",
    suspenso: "Suspenso",
    cancelado: "Cancelado",
    vencido: "Vencido",
  };

  // Valores usados pela API (inglês) e pela tela (português).
  const PLANO_API = { diurno: "daytime", noturno: "nighttime", integral: "full_time" };
  const STATUS_API = { ativo: "active", suspenso: "suspended", cancelado: "cancelled" };
  const invert = (obj) => Object.fromEntries(Object.entries(obj).map(([k, v]) => [v, k]));
  const PLANO_FROM_API = invert(PLANO_API);
  const STATUS_FROM_API = invert(STATUS_API);

  const el = (id) => document.getElementById(id);
  let canEdit = false;
  let list = [];

  const currency = (value) =>
    Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  const formatDate = (iso) => (iso ? iso.split("-").reverse().join("/") : "—");

  const todayIso = () => new Date().toISOString().slice(0, 10);

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text ?? "";
    return div.innerHTML;
  }

  function onlyDigits(value) {
    return value.replace(/\D/g, "");
  }

  function maskCpf(value) {
    return onlyDigits(value)
      .slice(0, 11)
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
  }

  function maskPhone(value) {
    const digits = onlyDigits(value).slice(0, 11);
    if (digits.length <= 10) {
      return digits.replace(/(\d{2})(\d)/, "($1) $2").replace(/(\d{4})(\d)/, "$1-$2");
    }
    return digits.replace(/(\d{2})(\d)/, "($1) $2").replace(/(\d{5})(\d)/, "$1-$2");
  }

  function isValidCpf(cpf) {
    const digits = onlyDigits(cpf);
    if (digits.length !== 11 || /^(\d)\1{10}$/.test(digits)) return false;

    const checkDigit = (length) => {
      let sum = 0;
      for (let i = 0; i < length; i++) sum += Number(digits[i]) * (length + 1 - i);
      const rest = (sum * 10) % 11;
      return rest === 10 ? 0 : rest;
    };
    return checkDigit(9) === Number(digits[9]) && checkDigit(10) === Number(digits[10]);
  }

  function fromApi(c) {
    return {
      id: String(c.id),
      nome: c.name,
      cpf: c.cpf,
      telefone: c.phone || "",
      email: c.email || "",
      placa: c.license_plate,
      plano: PLANO_FROM_API[c.plan],
      valor: c.monthly_fee,
      inicio: c.start_date,
      fim: c.end_date,
      diaVencimento: c.due_day,
      status: STATUS_FROM_API[c.status],
    };
  }

  function toApi(m) {
    return {
      name: m.nome,
      cpf: m.cpf,
      phone: m.telefone || null,
      email: m.email || null,
      license_plate: m.placa.replace("-", ""),
      plan: PLANO_API[m.plano],
      monthly_fee: Number(m.valor),
      start_date: m.inicio,
      end_date: m.fim,
      due_day: Number(m.diaVencimento),
      status: STATUS_API[m.status] || "active",
    };
  }

  async function reload() {
    try {
      const data = await Auth.api("/monthly_customers");
      list = data.monthly_customers.map(fromApi);
    } catch (error) {
      Painel.toast(error.message);
    }
    render();
  }

  // Grava no back-end (POST se novo, PUT se existente). Retorna false em caso de erro.
  async function save(record) {
    try {
      if (record.id) {
        await Auth.api(`/monthly_customers/${record.id}`, { method: "PUT", body: toApi(record) });
      } else {
        await Auth.api("/monthly_customers", { method: "POST", body: toApi(record) });
      }
      return true;
    } catch (error) {
      Painel.toast(error.status === 409 ? "CPF ou placa já vinculados a um contrato vigente." : error.message);
      return false;
    }
  }

  function effectiveStatus(m) {
    if (m.status === "ativo" && m.fim && m.fim < todayIso()) return "vencido";
    return m.status;
  }

  function renderStats(list) {
    const ativos = list.filter((m) => effectiveStatus(m) === "ativo");
    el("m-stat-ativos").textContent = ativos.length;
    el("m-stat-suspensos").textContent = list.filter((m) => m.status === "suspenso").length;
    el("m-stat-vencidos").textContent = list.filter((m) => effectiveStatus(m) === "vencido").length;
    el("m-stat-receita").textContent = currency(ativos.reduce((sum, m) => sum + Number(m.valor), 0));
  }

  function render() {
    renderStats(list);

    const search = el("m-search").value.trim().toLowerCase();
    const searchDigits = onlyDigits(search);
    const status = el("m-filter-status").value;
    const plano = el("m-filter-plano").value;

    const filtered = list
      .filter((m) => {
        const matchesSearch =
          !search ||
          m.nome.toLowerCase().includes(search) ||
          m.placa.toLowerCase().replace("-", "").includes(search.replace("-", "")) ||
          (searchDigits && onlyDigits(m.cpf).includes(searchDigits));
        return matchesSearch && (!status || effectiveStatus(m) === status) && (!plano || m.plano === plano);
      })
      .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

    const tbody = el("mensalistas-tbody");
    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="9" class="empty">Nenhum mensalista encontrado.</td></tr>';
      return;
    }

    tbody.innerHTML = filtered
      .map((m) => {
        const st = effectiveStatus(m);
        const actions = canEdit
          ? `
            <button class="btn btn-outline btn-sm" data-action="edit" data-id="${m.id}">Editar</button>
            ${
              m.status === "ativo"
                ? `<button class="btn btn-outline btn-sm" data-action="suspend" data-id="${m.id}">Suspender</button>`
                : `<button class="btn btn-outline btn-sm" data-action="activate" data-id="${m.id}">Reativar</button>`
            }
            <button class="btn btn-danger btn-sm" data-action="delete" data-id="${m.id}">Excluir</button>`
          : `<button class="btn btn-outline btn-sm" data-action="view" data-id="${m.id}">Ver</button>`;

        return `
          <tr>
            <td>${escapeHtml(m.nome)}</td>
            <td>${escapeHtml(m.cpf)}</td>
            <td><strong>${escapeHtml(m.placa)}</strong></td>
            <td>${PLANO_LABELS[m.plano] || escapeHtml(m.plano)}</td>
            <td>${currency(m.valor)}</td>
            <td>${formatDate(m.inicio)} a ${formatDate(m.fim)}</td>
            <td>Dia ${m.diaVencimento}</td>
            <td><span class="badge badge-${st}">${STATUS_LABELS[st]}</span></td>
            <td><div class="actions">${actions}</div></td>
          </tr>`;
      })
      .join("");
  }

  function openForm(mensalista = null, readOnly = false) {
    const form = el("mensalista-form");
    form.reset();
    form.querySelectorAll("[data-error-for]").forEach((e) => (e.textContent = ""));

    el("mensalista-dialog-title").textContent = readOnly
      ? "Dados do mensalista"
      : mensalista
        ? "Editar mensalista"
        : "Novo mensalista";

    if (mensalista) {
      Object.entries(mensalista).forEach(([key, value]) => {
        if (form.elements[key]) form.elements[key].value = value;
      });
    } else {
      const start = new Date();
      const end = new Date(start);
      end.setFullYear(end.getFullYear() + 1);
      end.setDate(end.getDate() - 1);
      form.elements.id.value = "";
      form.elements.inicio.value = start.toISOString().slice(0, 10);
      form.elements.fim.value = end.toISOString().slice(0, 10);
      form.elements.diaVencimento.value = Math.min(start.getDate(), 28);
      form.elements.status.value = "ativo";
    }

    [...form.elements].forEach((input) => {
      if (input.type !== "button" && !input.hasAttribute("data-close")) input.disabled = readOnly;
    });
    form.querySelector('button[type="submit"]').classList.toggle("hidden", readOnly);

    el("mensalista-dialog").showModal();
  }

  function validate(data, list) {
    const errors = {};
    if (data.nome.trim().length < 3) errors.nome = "Informe o nome completo.";
    if (!isValidCpf(data.cpf)) errors.cpf = "CPF inválido.";
    else if (list.some((m) => m.id !== data.id && onlyDigits(m.cpf) === onlyDigits(data.cpf) && m.status !== "cancelado")) {
      errors.cpf = "Já existe um contrato ativo para este CPF.";
    }
    if (data.telefone && onlyDigits(data.telefone).length < 10) errors.telefone = "Telefone incompleto.";
    if (data.email && !EMAIL_REGEX.test(data.email)) errors.email = "E-mail inválido.";
    if (!PLATE_REGEX.test(data.placa)) errors.placa = "Use o formato ABC1234 ou ABC1D23.";
    else if (list.some((m) => m.id !== data.id && m.placa.replace("-", "") === data.placa.replace("-", "") && m.status !== "cancelado")) {
      errors.placa = "Placa já vinculada a outro contrato.";
    }
    if (!(Number(data.valor) > 0)) errors.valor = "Informe um valor maior que zero.";
    if (!data.inicio) errors.inicio = "Informe a data de início.";
    if (!data.fim) errors.fim = "Informe a data de término.";
    else if (data.inicio && data.fim <= data.inicio) errors.fim = "O término deve ser após o início.";
    const dia = Number(data.diaVencimento);
    if (!Number.isInteger(dia) || dia < 1 || dia > 28) errors.diaVencimento = "Escolha um dia entre 1 e 28.";
    return errors;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!canEdit) return;

    const form = event.target;
    const data = Object.fromEntries(new FormData(form).entries());
    data.placa = data.placa.trim().toUpperCase();
    data.nome = data.nome.trim();
    data.email = data.email.trim();

    const errors = validate(data, list);
    form.querySelectorAll("[data-error-for]").forEach((e) => {
      e.textContent = errors[e.dataset.errorFor] || "";
    });
    if (Object.keys(errors).length) return;

    const record = {
      ...data,
      valor: Number(data.valor),
      diaVencimento: Number(data.diaVencimento),
    };

    if (!(await save(record))) return;

    Painel.toast(record.id ? "Contrato atualizado." : "Mensalista cadastrado.");
    el("mensalista-dialog").close();
    await reload();
  }

  async function handleTableClick(event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const mensalista = list.find((m) => m.id === button.dataset.id);
    if (!mensalista) return;

    switch (button.dataset.action) {
      case "view":
        openForm(mensalista, true);
        return;
      case "edit":
        openForm(mensalista);
        return;
      case "suspend":
        if (!confirm(`Suspender o contrato de ${mensalista.nome}?`)) return;
        if (!(await save({ ...mensalista, status: "suspenso" }))) return;
        Painel.toast("Contrato suspenso.");
        break;
      case "activate":
        if (!(await save({ ...mensalista, status: "ativo" }))) return;
        Painel.toast("Contrato reativado.");
        break;
      case "delete":
        if (!confirm(`Excluir definitivamente o cadastro de ${mensalista.nome}?`)) return;
        try {
          await Auth.api(`/monthly_customers/${mensalista.id}`, { method: "DELETE" });
        } catch (error) {
          Painel.toast(error.message);
          return;
        }
        Painel.toast("Cadastro excluído.");
        break;
    }

    await reload();
  }

  function init(session) {
    canEdit = Auth.isAdmin(session);
    el("new-mensalista-btn").classList.toggle("hidden", !canEdit);
    el("readonly-alert").classList.toggle("hidden", canEdit);

    el("new-mensalista-btn").addEventListener("click", () => openForm());
    el("mensalista-form").addEventListener("submit", handleSubmit);
    el("mensalistas-tbody").addEventListener("click", handleTableClick);
    el("m-search").addEventListener("input", render);
    el("m-filter-status").addEventListener("change", render);
    el("m-filter-plano").addEventListener("change", render);

    el("m-cpf").addEventListener("input", (e) => (e.target.value = maskCpf(e.target.value)));
    el("m-telefone").addEventListener("input", (e) => (e.target.value = maskPhone(e.target.value)));

    reload();
  }

  return { init };
})();
