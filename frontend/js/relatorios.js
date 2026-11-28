// RF09 - Gerar Relatórios

const Relatorios = (() => {
  const el = (id) => document.getElementById(id);
  const NOMES_FORMA = { cartao: "Cartão", pix: "Pix", isento: "Isento (mensalista)" };
  const hojeIso = () => new Date().toLocaleDateString("sv-SE");

  function indicador(rotulo, valor) {
    return `<div class="indicador"><div class="rotulo">${rotulo}</div><div class="valor">${valor}</div></div>`;
  }

  function tabela(cabecalho, linhas) {
    const corpo = linhas.length
      ? linhas.map((l) => `<tr>${l.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")
      : `<tr><td colspan="${cabecalho.length}" class="vazio">Sem registros no período.</td></tr>`;
    return `<div class="tabela"><table><thead><tr>${cabecalho.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${corpo}</tbody></table></div>`;
  }

  async function gerar(evento) {
    evento?.preventDefault();
    const inicio = el("relatorio-inicio").value;
    const fim = el("relatorio-fim").value;

    let r;
    try {
      r = await Autenticacao.api(`/relatorios?inicio=${inicio}&fim=${fim}`);
    } catch (erro) {
      el("conteudo-relatorio").innerHTML = `<div class="alert alert-error">${Painel.escaparHtml(erro.message)}</div>`;
      return;
    }

    const { moeda, formatarMinutos, formatarDataHora: data } = Painel;
    const vagas = r.patio.vagas;
    const totalVagas = Object.values(vagas).reduce((a, b) => a + b, 0);
    const ocupacao = totalVagas ? Math.round((((vagas.ocupada || 0) + (vagas.reservada || 0)) / totalVagas) * 100) : 0;

    el("conteudo-relatorio").innerHTML = `
      <div class="card">
        <h3>Fluxo de caixa · ${data(r.inicio)} a ${data(r.fim)}</h3>
        <div class="indicadores">
          ${indicador("Total recebido", moeda(r.caixa.total_recebido))}
          ${indicador("Pagamentos", r.caixa.pagamentos)}
          ${indicador("Descontos concedidos", moeda(r.caixa.total_descontos))}
        </div>
        ${tabela(["Forma de pagamento", "Quantidade", "Total"], r.caixa.por_forma.map((f) => [NOMES_FORMA[f.forma], f.quantidade, moeda(f.total)]))}
        ${tabela(["Dia", "Pagamentos", "Total"], r.caixa.por_dia.map((d) => [data(d.dia), d.pagamentos, moeda(d.total)]))}
      </div>
      <div class="card">
        <h3>Controle do pátio</h3>
        <div class="indicadores">
          ${indicador("Entradas no período", r.patio.entradas)}
          ${indicador("Saídas no período", r.patio.saidas)}
          ${indicador("Permanência média", r.patio.permanencia_media === null ? "—" : formatarMinutos(r.patio.permanencia_media))}
          ${indicador("Veículos no pátio agora", r.patio.veiculos_no_patio)}
          ${indicador("Ocupação agora", `${ocupacao}%`)}
        </div>
        ${tabela(["Status da vaga (agora)", "Quantidade"], Object.entries(Vagas.NOMES_STATUS).map(([s, nome]) => [nome, vagas[s] || 0]))}
      </div>`;
  }

  function iniciar() {
    const hoje = hojeIso();
    el("relatorio-inicio").value = `${hoje.slice(0, 8)}01`;
    el("relatorio-fim").value = hoje;
    el("form-relatorio").addEventListener("submit", gerar);
    el("botao-imprimir-relatorio").addEventListener("click", () => window.print());
    gerar();
  }

  return { iniciar };
})();
