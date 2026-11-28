// RF08 - Aplicar Desconto (cadastro dos códigos)

const Descontos = (() => {
  const el = (id) => document.getElementById(id);
  const NOMES_TIPO = { percentual: "Convênio", valor: "Voucher", minutos: "Tolerância" };
  let lista = [];

  function formatarValor(d) {
    if (d.tipo === "percentual") return `${d.valor}%`;
    if (d.tipo === "minutos") return `${d.valor} min`;
    return Painel.moeda(d.valor);
  }

  async function recarregar() {
    try {
      lista = (await Autenticacao.api("/descontos")).descontos;
    } catch (erro) {
      Painel.avisar(erro.message);
    }
    mostrar();
  }

  function mostrar() {
    const { escaparHtml } = Painel;
    el("lista-descontos").innerHTML = lista.length
      ? lista
          .map(
            (d) => `
          <tr>
            <td><strong>${escaparHtml(d.codigo)}</strong></td>
            <td>${escaparHtml(d.descricao)}</td>
            <td>${NOMES_TIPO[d.tipo]}</td>
            <td>${formatarValor(d)}</td>
            <td><span class="badge ${d.ativo ? "badge-ativo" : "badge-cancelado"}">${d.ativo ? "Ativo" : "Inativo"}</span></td>
            <td><button class="btn btn-outline btn-sm" data-id="${d.id}">Editar</button></td>
          </tr>`,
          )
          .join("")
      : '<tr><td colspan="6" class="vazio">Nenhum desconto cadastrado.</td></tr>';
  }

  function abrir(desconto = null) {
    const form = el("form-desconto");
    form.reset();
    el("erro-desconto").textContent = "";
    el("titulo-desconto").textContent = desconto ? "Editar desconto" : "Novo desconto";
    form.elements.id.value = desconto?.id ?? "";
    form.elements.codigo.value = desconto?.codigo ?? "";
    form.elements.descricao.value = desconto?.descricao ?? "";
    form.elements.tipo.value = desconto?.tipo ?? "percentual";
    form.elements.valor.value = desconto?.valor ?? "";
    form.elements.ativo.value = String(desconto ? desconto.ativo : true);
    el("janela-desconto").showModal();
  }

  async function salvar(evento) {
    evento.preventDefault();
    const form = evento.target;
    const corpo = {
      codigo: form.elements.codigo.value.trim().toUpperCase(),
      descricao: form.elements.descricao.value.trim(),
      tipo: form.elements.tipo.value,
      valor: Number(form.elements.valor.value),
      ativo: form.elements.ativo.value === "true",
    };
    if (corpo.codigo.length < 2 || !corpo.descricao || !(corpo.valor > 0)) {
      el("erro-desconto").textContent = "Preencha código (2+ letras), descrição e um valor maior que zero.";
      return;
    }

    const id = form.elements.id.value;
    try {
      await Autenticacao.api(id ? `/descontos/${id}` : "/descontos", { metodo: id ? "PUT" : "POST", corpo });
    } catch (erro) {
      el("erro-desconto").textContent = erro.message;
      return;
    }
    el("janela-desconto").close();
    Painel.avisar("Desconto salvo.");
    await recarregar();
  }

  function iniciar() {
    el("botao-novo-desconto").addEventListener("click", () => abrir());
    el("form-desconto").addEventListener("submit", salvar);
    el("lista-descontos").addEventListener("click", (evento) => {
      const botao = evento.target.closest("button[data-id]");
      if (botao) abrir(lista.find((d) => String(d.id) === botao.dataset.id));
    });
    recarregar();
  }

  return { iniciar };
})();
