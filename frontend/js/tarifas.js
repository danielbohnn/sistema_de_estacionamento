// RF02 - Gerenciar Tarifas

const Tarifas = (() => {
  const el = (id) => document.getElementById(id);
  let lista = [];

  async function recarregar() {
    try {
      lista = (await Autenticacao.api("/tarifas")).tarifas;
    } catch (erro) {
      Painel.avisar(erro.message);
    }
    mostrar();
  }

  function mostrar() {
    const { moeda, escaparHtml } = Painel;
    el("lista-tarifas").innerHTML = lista.length
      ? lista
          .map(
            (t) => `
          <tr>
            <td>${escaparHtml(t.nome)}</td>
            <td>${moeda(t.valor_primeira_hora)}</td>
            <td>${moeda(t.valor_hora_adicional)}</td>
            <td><span class="badge ${t.ativa ? "badge-ativo" : "badge-cancelado"}">${t.ativa ? "Ativa" : "Inativa"}</span></td>
            <td><button class="btn btn-outline btn-sm" data-id="${t.id}">Editar</button></td>
          </tr>`,
          )
          .join("")
      : '<tr><td colspan="5" class="vazio">Nenhuma tarifa cadastrada. Sem tarifa ativa o caixa não calcula valores.</td></tr>';
  }

  function abrir(tarifa = null) {
    const form = el("form-tarifa");
    form.reset();
    el("erro-tarifa").textContent = "";
    el("titulo-tarifa").textContent = tarifa ? "Editar tarifa" : "Nova tarifa";
    form.elements.id.value = tarifa?.id ?? "";
    form.elements.nome.value = tarifa?.nome ?? "";
    form.elements.valor_primeira_hora.value = tarifa?.valor_primeira_hora ?? "";
    form.elements.valor_hora_adicional.value = tarifa?.valor_hora_adicional ?? "";
    form.elements.ativa.value = String(tarifa ? tarifa.ativa : true);
    el("janela-tarifa").showModal();
  }

  async function salvar(evento) {
    evento.preventDefault();
    const form = evento.target;
    const corpo = {
      nome: form.elements.nome.value.trim(),
      valor_primeira_hora: Number(form.elements.valor_primeira_hora.value),
      valor_hora_adicional: Number(form.elements.valor_hora_adicional.value),
      ativa: form.elements.ativa.value === "true",
    };
    if (!corpo.nome || form.elements.valor_primeira_hora.value === "" || form.elements.valor_hora_adicional.value === "") {
      el("erro-tarifa").textContent = "Preencha nome e valores.";
      return;
    }

    const id = form.elements.id.value;
    try {
      await Autenticacao.api(id ? `/tarifas/${id}` : "/tarifas", { metodo: id ? "PUT" : "POST", corpo });
    } catch (erro) {
      el("erro-tarifa").textContent = erro.message;
      return;
    }
    el("janela-tarifa").close();
    Painel.avisar("Tarifa salva.");
    await recarregar();
  }

  function iniciar() {
    el("botao-nova-tarifa").addEventListener("click", () => abrir());
    el("form-tarifa").addEventListener("submit", salvar);
    el("lista-tarifas").addEventListener("click", (evento) => {
      const botao = evento.target.closest("button[data-id]");
      if (botao) abrir(lista.find((t) => String(t.id) === botao.dataset.id));
    });
    recarregar();
  }

  return { iniciar };
})();
