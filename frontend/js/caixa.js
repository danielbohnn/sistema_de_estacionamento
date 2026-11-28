// RF06 (cálculo do valor), RF07 (pagamento) e RF08 (desconto) no caixa.

const Caixa = (() => {
  const el = (id) => document.getElementById(id);
  const NOMES_FORMA = { cartao: "cartão", pix: "Pix", isento: "isento" };
  let ticket = null;
  let pixPendente = null;

  function mostrarErro(mensagem) {
    el("erro-caixa").textContent = mensagem;
    el("erro-caixa").classList.toggle("oculto", !mensagem);
  }

  // Erro fica junto do botão de pagar; aprovação e Pix gerado ficam abaixo.
  function mostrarMensagem(texto, sucesso) {
    const alvo = sucesso ? "mensagem-pagamento" : "erro-pagamento";
    ["mensagem-pagamento", "erro-pagamento"].forEach((id) => el(id).classList.toggle("oculto", id !== alvo));
    el(alvo).textContent = texto;
    if (sucesso) el(alvo).className = "alert alert-sucesso";
  }

  function linha(rotulo, valor) {
    return `<div><dt>${rotulo}</dt><dd>${valor}</dd></div>`;
  }

  async function calcular(evento) {
    evento?.preventDefault();
    const codigo = el("codigo-ticket").value.trim();
    const desconto = el("codigo-desconto").value.trim();
    mostrarErro("");
    el("resultado-caixa").classList.add("oculto");
    if (!codigo) return;

    const consulta = desconto ? `?desconto=${encodeURIComponent(desconto)}` : "";
    try {
      ticket = await Autenticacao.api(`/tickets/${encodeURIComponent(codigo)}${consulta}`);
    } catch (erro) {
      mostrarErro(erro.message);
      return;
    }
    mostrar();
  }

  function mostrar() {
    const { moeda, formatarDataHora, formatarMinutos, escaparHtml } = Painel;
    const partes = [
      linha("Placa", `<strong>${escaparHtml(ticket.placa)}</strong>`),
      linha("Entrada", formatarDataHora(ticket.horario_entrada)),
      linha("Vaga", ticket.vaga_id ? String(ticket.vaga_id).padStart(2, "0") : "—"),
    ];

    const aberto = ticket.status === "aberto";
    pixPendente = null;
    trocarForma();
    el("mensagem-pagamento").classList.add("oculto");
    el("erro-pagamento").classList.add("oculto");

    if (aberto) {
      const c = ticket.calculo;
      partes.push(linha("Permanência", formatarMinutos(c.minutos)));
      if (ticket.mensalista) {
        partes.push(linha("Mensalista", escaparHtml(ticket.mensalista.nome)));
      } else {
        if (c.tarifa) partes.push(linha("Tarifa", escaparHtml(c.tarifa.nome)));
        partes.push(linha("Valor", moeda(c.valor_bruto)));
        if (c.desconto) partes.push(linha(`Desconto ${escaparHtml(c.desconto.codigo)}`, `− ${moeda(c.valor_desconto)}`));
        partes.push(linha("Total a pagar", `<strong class="total">${moeda(c.valor_final)}</strong>`));
      }
    } else {
      const p = ticket.pagamento;
      partes.push(linha("Situação", ticket.status === "pago" ? "Pago, pode sair pela catraca" : "Já saiu do pátio"));
      if (p) partes.push(linha("Valor pago", `${moeda(p.valor_final)} (${NOMES_FORMA[p.forma] || p.forma})`));
      else if (ticket.mensalista) partes.push(linha("Valor pago", "Nada: mensalista"));
      else partes.push(linha("Valor pago", "Nada: vaga liberada manualmente"));
    }

    el("dados-ticket").innerHTML = partes.join("");
    const mensalista = aberto && Boolean(ticket.mensalista);
    const gratis = aberto && !mensalista && ticket.calculo.valor_final === 0;
    el("area-pagamento").classList.toggle("oculto", !aberto || mensalista || gratis);
    el("botao-isento").classList.toggle("oculto", !gratis);
    el("aviso-mensalista").classList.toggle("oculto", !mensalista);
    el("resultado-caixa").classList.remove("oculto");
  }

  function formaEscolhida() {
    return document.querySelector('input[name="forma"]:checked').value;
  }

  async function pagar(forma) {
    const corpo = {
      codigo_barras: ticket.codigo_barras,
      forma,
      codigo_desconto: el("codigo-desconto").value.trim() || null,
    };

    if (forma === "cartao") {
      corpo.cartao = {
        numero: el("cartao-numero").value.replace(/\D/g, ""),
        validade: el("cartao-validade").value.trim(),
        cvv: el("cartao-cvv").value.trim(),
      };
    }

    let pagamento;
    try {
      pagamento = await Autenticacao.api("/pagamentos", { metodo: "POST", corpo });
    } catch (erro) {
      mostrarMensagem(erro.message, false);
      return;
    }

    if (pagamento.status === "pendente") {
      pixPendente = pagamento.id;
      el("pix-codigo").value = pagamento.pix_copia_e_cola;
      el("area-pix").classList.remove("oculto");
      el("botao-pagar").classList.add("oculto");
      mostrarMensagem(`Pix de ${Painel.moeda(pagamento.valor_final)} gerado. Aguardando o cliente pagar.`, true);
      return;
    }

    if (pagamento.status === "recusado") {
      mostrarMensagem(`Pagamento recusado pelo gateway: ${pagamento.motivo}`, false);
      return;
    }

    await concluir(pagamento);
  }

  async function confirmarPix() {
    try {
      const pagamento = await Autenticacao.api(`/pagamentos/${pixPendente}/confirmar-pix`, { metodo: "POST" });
      await concluir(pagamento);
    } catch (erro) {
      mostrarMensagem(erro.message, false);
    }
  }

  async function concluir(pagamento) {
    const autorizacao = pagamento.codigo_autorizacao ? ` Autorização ${pagamento.codigo_autorizacao}.` : "";
    Painel.avisar("Pagamento aprovado.");
    await calcular();
    mostrarMensagem(`Pagamento aprovado: ${Painel.moeda(pagamento.valor_final)}.${autorizacao} O cliente já pode sair.`, true);
  }

  function trocarForma() {
    const pix = formaEscolhida() === "pix";
    el("campos-cartao").classList.toggle("oculto", pix);
    el("dica-cartao").classList.toggle("oculto", pix);
    el("erro-pagamento").classList.add("oculto");
    el("botao-pagar").classList.remove("oculto");
    el("area-pix").classList.add("oculto");
    el("botao-pagar").textContent = pix ? "Gerar Pix" : "Pagar com cartão";
  }

  // Outro ticket: limpa o pagamento anterior.
  function novoTicket() {
    ["codigo-desconto", "cartao-numero", "cartao-validade", "cartao-cvv"].forEach((id) => (el(id).value = ""));
    document.querySelector('input[name="forma"][value="cartao"]').checked = true;
    trocarForma();
    el("resultado-caixa").classList.add("oculto");
    mostrarErro("");
    ticket = null;
  }

  function iniciar() {
    el("form-ticket").addEventListener("submit", calcular);
    el("botao-pagar").addEventListener("click", () => pagar(formaEscolhida()));
    el("botao-isento").addEventListener("click", () => pagar("isento"));
    el("botao-confirmar-pix").addEventListener("click", confirmarPix);
    document.querySelectorAll('input[name="forma"]').forEach((opcao) => opcao.addEventListener("change", trocarForma));
    el("codigo-ticket").addEventListener("input", novoTicket);
    el("cartao-numero").addEventListener("input", (e) => {
      e.target.value = e.target.value.replace(/\D/g, "").slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ");
    });
    el("cartao-validade").addEventListener("input", (e) => {
      e.target.value = e.target.value.replace(/\D/g, "").slice(0, 4).replace(/(\d{2})(\d)/, "$1/$2");
    });
    trocarForma();
  }

  return { iniciar };
})();
