// RF04 e RF06 - Catraca de entrada (gera o ticket) e de saída (lê o ticket pago ou de mensalista).
// A catraca fica logada com um operador, que fica gravado no ticket.

(() => {
  const el = (id) => document.getElementById(id);
  const sessao = Autenticacao.exigirSessao();
  if (!sessao) return;

  function mostrarResultado(id, texto, sucesso) {
    el(id).textContent = texto;
    el(id).className = `alert ${sucesso ? "alert-sucesso" : "alert-error"}`;
  }

  el("form-entrada").addEventListener("submit", async (evento) => {
    evento.preventDefault();
    el("ticket").classList.add("oculto");
    const placa = el("placa-entrada").value;

    let ticket;
    try {
      ticket = await Autenticacao.api("/entradas", { metodo: "POST", corpo: { placa, pcd: el("vaga-pcd").checked } });
    } catch (erro) {
      mostrarResultado("resultado-entrada", erro.message, false);
      return;
    }

    const vaga = String(ticket.vaga_id).padStart(2, "0");
    const mensalista = ticket.mensalista;
    const saudacao = mensalista ? `Entrada liberada, ${mensalista.nome}.` : "Entrada liberada.";
    mostrarResultado("resultado-entrada", `${saudacao} Dirija-se à vaga ${vaga}.`, true);
    el("ticket-titulo").textContent = mensalista ? "ESTACIONAMENTO · MENSALISTA" : "ESTACIONAMENTO";
    el("ticket-aviso").textContent = mensalista
      ? "Mensalista: a saída é liberada pela leitura deste código, sem passar no caixa."
      : "Pague no caixa. A saída é liberada pela leitura deste código.";
    el("ticket-barras").innerHTML = CodigoBarras.svg(ticket.codigo_barras);
    el("ticket-codigo").textContent = ticket.codigo_barras;
    el("ticket-dados").innerHTML = `
      <div><dt>Placa</dt><dd>${ticket.placa}</dd></div>
      <div><dt>Entrada</dt><dd>${Painel.formatarDataHora(ticket.horario_entrada)}</dd></div>
      <div><dt>Vaga</dt><dd>${vaga}</dd></div>`;
    el("ticket").classList.remove("oculto");
    el("form-entrada").reset();
  });

  el("botao-imprimir").addEventListener("click", () => window.print());

  el("form-saida").addEventListener("submit", async (evento) => {
    evento.preventDefault();
    try {
      const ticket = await Autenticacao.api("/saidas", {
        metodo: "POST",
        corpo: { codigo_barras: el("codigo-saida").value.trim() },
      });
      const valor = ticket.pagamento ? Painel.moeda(ticket.pagamento.valor_final) : "—";
      const detalhe = ticket.mensalista ? "mensalista" : `valor pago ${valor}`;
      mostrarResultado("resultado-saida", `Saída liberada. Placa ${ticket.placa}, ${detalhe}. Boa viagem!`, true);
    } catch (erro) {
      mostrarResultado("resultado-saida", erro.message, false);
    }
    el("form-saida").reset();
  });

  // Lado a lado, a saída começa alinhada com a entrada: o campo e o botão ficam
  // na mesma altura. Depois cada quadro cresce só com o próprio conteúdo.
  function alinhar() {
    const [entrada, saida] = document.querySelectorAll(".catraca");
    const texto = saida.querySelector("p");
    const botao = saida.querySelector(".btn-grande");
    texto.style.marginBottom = "";
    botao.style.marginTop = "";
    if (entrada.offsetTop !== saida.offsetTop) return;

    const topo = (quadro, seletor) => quadro.querySelector(seletor).getBoundingClientRect().top;
    const margemTexto = parseFloat(getComputedStyle(texto).marginBottom);
    texto.style.marginBottom = `${margemTexto + topo(entrada, ".campo") - topo(saida, ".campo")}px`;
    botao.style.marginTop = `${topo(entrada, ".btn-grande") - topo(saida, ".btn-grande")}px`;
  }

  alinhar();
  window.addEventListener("resize", alinhar);
  document.fonts.ready.then(alinhar);
})();
