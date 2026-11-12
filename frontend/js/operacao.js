// RF04 - Entrada e ticket. RF06 - Saída com cálculo da tarifa.

const Operacao = (() => {
  const PLATE_REGEX = /^[A-Z]{3}-?\d[A-Z0-9]\d{2}$/;

  const STATUS = {
    emitido: "Emitido",
    pago: "Pago",
    saida_liberada: "Saída liberada",
  };

  // Code 39: n = estreito, w = largo. Barras e espaços se alternam.
  const CODE39 = {
    "*": "nwnnwnwnn",
    0: "nnnwwnwnn",
    1: "wnnwnnnnw",
    2: "nnwwnnnnw",
    3: "wnwwnnnnn",
    4: "nnnwwnnnw",
    5: "wnnwwnnnn",
    6: "nnwwwnnnn",
    7: "nnnwnnwnw",
    8: "wnnwnnwnn",
    9: "nnwwnnwnn",
  };

  const el = (id) => document.getElementById(id);
  const currency = (value) =>
    Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  let estadia = null;
  let ocupado = false;

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text ?? "";
    return div.innerHTML;
  }

  function formatarDataHora(iso) {
    if (!iso) return "—";
    const [data, hora = ""] = iso.split("T");
    return `${data.split("-").reverse().join("/")} ${hora.slice(0, 5)}`;
  }

  function barras(codigo) {
    const partes = [];
    for (const caractere of `*${codigo}*`) {
      const padrao = CODE39[caractere];
      if (!padrao) continue;
      for (let i = 0; i < padrao.length; i++) {
        const classe = padrao[i] === "w" ? "larga" : "estreita";
        partes.push(`<span class="${i % 2 === 0 ? "barra" : "espaco"} ${classe}"></span>`);
      }
      partes.push('<span class="espaco estreita"></span>');
    }
    return partes.join("");
  }

  function mostrarTicket(dados) {
    el("ticket-impressao").classList.remove("hidden");
    el("ticket-placa").textContent = dados.placa;
    el("ticket-entrada").textContent = formatarDataHora(dados.horario_entrada);
    el("ticket-operador").textContent = dados.usuario_operador;
    el("ticket-codigo").textContent = dados.ticket.codigo_barras;
    el("ticket-barras").innerHTML = barras(dados.ticket.codigo_barras);
  }

  function linha(rotulo, valor) {
    return `<div><dt>${rotulo}</dt><dd>${valor}</dd></div>`;
  }

  function renderCaixa(dados) {
    estadia = dados;
    el("caixa-vazio").classList.add("hidden");
    el("caixa-resultado").classList.remove("hidden");

    const status = dados.ticket.status;
    const partes = [
      linha("Placa", `<strong>${escapeHtml(dados.placa)}</strong>`),
      linha("Entrada", escapeHtml(formatarDataHora(dados.horario_entrada))),
      linha("Saída", escapeHtml(formatarDataHora(dados.horario_saida))),
      linha(
        "Situação",
        `<span class="badge badge-${status}">${STATUS[status] || escapeHtml(status)}</span>`
      ),
    ];
    if (dados.minutos != null) {
      partes.push(linha("Permanência", `${dados.minutos} min`));
      partes.push(linha("Horas adicionais", String(dados.horas_adicionais ?? 0)));
    }
    el("caixa-resumo").innerHTML = partes.join("");

    const valor = el("caixa-valor");
    if (dados.valor_devido != null) {
      valor.textContent = currency(dados.valor_devido);
      valor.classList.remove("hidden");
    } else {
      valor.classList.add("hidden");
    }

    const alerta = el("caixa-alerta");
    const acoes = el("caixa-acoes");
    alerta.className = "alert";
    acoes.innerHTML = "";

    if (status === "saida_liberada") {
      alerta.classList.add("alert-success");
      alerta.textContent = `Saída liberada em ${formatarDataHora(dados.ticket.horario_liberacao)}.`;
      return;
    }

    alerta.classList.add("hidden");
    if (!dados.horario_saida) {
      acoes.innerHTML = '<button type="button" class="btn btn-primary" data-acao="saida">Registrar saída</button>';
      return;
    }
    if (status === "emitido") {
      acoes.innerHTML = '<button type="button" class="btn btn-primary" data-acao="pagamento">Confirmar pagamento</button>';
      return;
    }
    acoes.innerHTML = '<button type="button" class="btn btn-primary" data-acao="catraca">Liberar na catraca</button>';
  }

  async function executar(acao) {
    if (!estadia || ocupado) return;
    ocupado = true;
    const codigo = estadia.ticket.codigo_barras;
    const caminhos = {
      saida: ["/saidas", "Saída registrada."],
      pagamento: ["/tickets/pagamento", "Pagamento confirmado."],
      catraca: ["/catraca/saida", "Catraca liberada."],
    };
    const [caminho, mensagem] = caminhos[acao];

    try {
      const dados = await Auth.api(caminho, { metodo: "POST", corpo: { codigo_barras: codigo } });
      renderCaixa(dados);
      Painel.toast(mensagem);
    } catch (erro) {
      Painel.toast(erro.message);
    } finally {
      ocupado = false;
    }
  }

  async function gerarEntrada(event) {
    event.preventDefault();
    const placa = el("op-placa").value.trim().toUpperCase();
    const erro = el("op-placa-error");
    erro.textContent = PLATE_REGEX.test(placa) ? "" : "Use o formato ABC1234 ou ABC1D23.";
    if (erro.textContent || ocupado) return;

    ocupado = true;
    try {
      const dados = await Auth.api("/entradas", { metodo: "POST", corpo: { placa } });
      mostrarTicket(dados);
      renderCaixa(dados);
      el("op-codigo").value = dados.ticket.codigo_barras;
      el("op-placa").value = "";
      Painel.toast("Ticket emitido.");
    } catch (erroApi) {
      Painel.toast(erroApi.message);
    } finally {
      ocupado = false;
    }
  }

  async function consultar(event) {
    event.preventDefault();
    const codigo = el("op-codigo").value.replace(/\D/g, "");
    const erro = el("op-codigo-error");
    erro.textContent = codigo ? "" : "Informe o código de barras.";
    if (!codigo || ocupado) return;

    ocupado = true;
    try {
      const dados = await Auth.api(`/tickets/${codigo}`);
      mostrarTicket(dados);
      renderCaixa(dados);
    } catch (erroApi) {
      Painel.toast(erroApi.message);
    } finally {
      ocupado = false;
    }
  }

  function init() {
    el("entrada-form").addEventListener("submit", gerarEntrada);
    el("consulta-form").addEventListener("submit", consultar);
    el("imprimir-ticket").addEventListener("click", () => window.print());
    el("caixa-acoes").addEventListener("click", (event) => {
      const botao = event.target.closest("button[data-acao]");
      if (botao) executar(botao.dataset.acao);
    });
  }

  return { init };
})();
