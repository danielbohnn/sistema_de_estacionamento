// RF10 - Consultar Status da Mensalidade

(() => {
  const el = (id) => document.getElementById(id);
  const PLANOS = { diurno: "Diurno (07h–19h)", noturno: "Noturno (19h–07h)", integral: "Integral (24h)" };
  const MENSAGEM_INVALIDO = "CPF ou placa inválidos. Verifique os dados digitados.";
  const SITUACOES = { ativo: "Ativo", suspenso: "Suspenso", cancelado: "Cancelado", vencido: "Vencido" };

  el("cpf").addEventListener("input", (e) => {
    e.target.value = e.target.value
      .replace(/\D/g, "")
      .slice(0, 11)
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
  });

  el("form-consulta").addEventListener("submit", async (evento) => {
    evento.preventDefault();
    el("erro-consulta").classList.add("oculto");
    el("contrato").classList.add("oculto");

    const cpfOk = el("cpf").value.replace(/\D/g, "").length === 11;
    const placaOk = /^[A-Z]{3}-?\d[A-Z0-9]\d{2}$/.test(el("placa").value.trim().toUpperCase());
    if (!cpfOk || !placaOk) {
      el("erro-consulta").textContent = MENSAGEM_INVALIDO;
      el("erro-consulta").classList.remove("oculto");
      return;
    }

    let c;
    try {
      c = await Autenticacao.requisicao("/portal/mensalidade", {
        metodo: "POST",
        corpo: { cpf: el("cpf").value, placa: el("placa").value },
      });
    } catch (erro) {
      el("erro-consulta").textContent = erro.status === 422 ? MENSAGEM_INVALIDO : erro.message;
      el("erro-consulta").classList.remove("oculto");
      return;
    }

    const { moeda, escaparHtml, formatarDataHora: data } = Painel;
    const linha = (rotulo, valor) => `<div><dt>${rotulo}</dt><dd>${valor}</dd></div>`;
    el("contrato").innerHTML = [
      linha("Cliente", escaparHtml(c.nome)),
      linha("Situação", `<span class="badge badge-${c.situacao}">${SITUACOES[c.situacao]}</span>`),
      linha("Placa", c.placa),
      linha("Plano", PLANOS[c.plano]),
      linha("Mensalidade", moeda(c.valor_mensal)),
      linha("Vigência", `${data(c.data_inicio)} a ${data(c.data_fim)}`),
      linha("Vencimento", `Todo dia ${c.dia_vencimento}`),
      linha("Próximo vencimento", data(c.proximo_vencimento)),
    ].join("");
    el("contrato").classList.remove("oculto");
  });
})();
