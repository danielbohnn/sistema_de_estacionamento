// RF11 - Gerenciar Estrutura Física do Pátio

const Estrutura = (() => {
  const el = (id) => document.getElementById(id);
  let vagas = [];
  let andares = [];
  const selecionadas = new Set();

  async function recarregar() {
    try {
      vagas = (await Autenticacao.api("/vagas")).vagas;
    } catch (erro) {
      Painel.avisar(erro.message);
      return;
    }

    const contagem = new Map();
    vagas.forEach((v) => contagem.set(v.andar, (contagem.get(v.andar) || 0) + 1));
    andares = [...contagem.entries()].sort((a, b) => a[0] - b[0]).map(([andar, total]) => ({ andar, vagas: total }));

    [...selecionadas].forEach((id) => vagas.some((v) => v.id === id) || selecionadas.delete(id));
    mostrarAndares();
    mostrarMapa();
  }

  function mostrarAndares() {
    el("lista-andares").innerHTML = andares
      .map(
        (a, i) => `
        <div class="campo">
          <label for="andar-${a.andar}">${a.andar}º andar · vagas</label>
          <input id="andar-${a.andar}" type="number" min="0" max="200" value="${a.vagas}" data-indice="${i}">
        </div>`,
      )
      .join("");
  }

  function mostrarMapa() {
    const { NOMES_STATUS, NOMES_TIPO } = Vagas;
    const porAndar = new Map();
    vagas.forEach((v) => {
      if (!porAndar.has(v.andar)) porAndar.set(v.andar, []);
      porAndar.get(v.andar).push(v);
    });

    el("mapa-estrutura").innerHTML = [...porAndar.keys()]
      .sort((a, b) => a - b)
      .map(
        (andar) => `
        <div class="andar">
          <h3>${andar}º andar · ${porAndar.get(andar).length} vaga(s)
            <button class="btn btn-outline btn-sm" data-selecionar-andar="${andar}">Selecionar andar</button>
          </h3>
          <div class="grade-vagas">
            ${porAndar
              .get(andar)
              .map(
                (v) => `
              <button type="button" class="vaga ${v.status} ${selecionadas.has(v.id) ? "selecionada" : ""}" data-id="${v.id}">
                <span class="numero">Vaga ${String(v.id).padStart(2, "0")}</span>
                <span class="detalhes">${NOMES_STATUS[v.status]} · ${NOMES_TIPO[v.tipo]}</span>
                <span class="placa">${v.placa || "&nbsp;"}</span>
              </button>`,
              )
              .join("")}
          </div>
        </div>`,
      )
      .join("");

    el("total-selecionadas").textContent = `${selecionadas.size} vaga(s) selecionada(s)`;
  }

  function clicarMapa(evento) {
    const andar = evento.target.closest("[data-selecionar-andar]");
    if (andar) {
      vagas.filter((v) => String(v.andar) === andar.dataset.selecionarAndar).forEach((v) => selecionadas.add(v.id));
      mostrarMapa();
      return;
    }

    const vaga = evento.target.closest(".vaga[data-id]");
    if (!vaga) return;
    const id = Number(vaga.dataset.id);
    selecionadas.has(id) ? selecionadas.delete(id) : selecionadas.add(id);
    mostrarMapa();
  }

  function lerCampos() {
    document.querySelectorAll("#lista-andares input").forEach((campo) => {
      andares[Number(campo.dataset.indice)].vagas = Math.max(0, Number(campo.value) || 0);
    });
  }

  async function salvarEstrutura() {
    lerCampos();
    if (!andares.length) {
      Painel.avisar("O pátio precisa de pelo menos um andar.");
      return;
    }

    try {
      await Autenticacao.api("/estrutura", { metodo: "PUT", corpo: { andares } });
    } catch (erro) {
      Painel.avisar(erro.message);
      return;
    }
    Painel.avisar("Estrutura salva.");
    await recarregar();
  }

  async function aplicarEmMassa() {
    const tipo = el("massa-tipo").value || null;
    const status = el("massa-status").value || null;
    if (!selecionadas.size) return Painel.avisar("Selecione ao menos uma vaga.");
    if (!tipo && !status) return Painel.avisar("Escolha um tipo ou um status.");

    try {
      await Autenticacao.api("/estrutura/vagas", { metodo: "PATCH", corpo: { ids: [...selecionadas], tipo, status } });
    } catch (erro) {
      Painel.avisar(erro.message);
      return;
    }
    Painel.avisar(`${selecionadas.size} vaga(s) alterada(s).`);
    selecionadas.clear();
    await recarregar();
  }

  function iniciar() {
    el("mapa-estrutura").addEventListener("click", clicarMapa);
    el("botao-salvar-estrutura").addEventListener("click", salvarEstrutura);
    el("botao-aplicar-massa").addEventListener("click", aplicarEmMassa);
    el("botao-limpar-selecao").addEventListener("click", () => {
      selecionadas.clear();
      mostrarMapa();
    });
    el("botao-adicionar-andar").addEventListener("click", () => {
      lerCampos();
      const proximo = andares.length ? andares[andares.length - 1].andar + 1 : 1;
      andares.push({ andar: proximo, vagas: 10 });
      mostrarAndares();
    });
    el("botao-remover-andar").addEventListener("click", () => {
      lerCampos();
      andares.pop();
      mostrarAndares();
    });
    document.querySelector('[data-tela="estrutura"]').addEventListener("click", recarregar);
    recarregar();
  }

  return { iniciar };
})();
