// RF05 - Controle de Vagas em Tempo Real (atualiza a cada 3 s)

const Vagas = (() => {
  const INTERVALO_MS = 3000;
  const PADRAO_PLACA = /^[A-Z]{3}-?\d[A-Z0-9]\d{2}$/;

  const NOMES_STATUS = {
    disponivel: "Livre",
    ocupada: "Ocupada",
    reservada: "Reservada",
    manutencao: "Manutenção",
  };

  // Para o aviso "Vaga 03 agora está em manutenção."
  const ESTADO_STATUS = {
    disponivel: "livre",
    ocupada: "ocupada",
    reservada: "reservada",
    manutencao: "em manutenção",
  };

  const NOMES_TIPO = {
    padrao: "Padrão",
    pcd: "PcD",
  };

  const NOMES_PLANO = { diurno: "Diurno (07h–19h)", noturno: "Noturno (19h–07h)", integral: "Integral (24h)" };
  const NOMES_SITUACAO = { ativo: "Ativo", suspenso: "Suspenso", vencido: "Vencido" };

  let vagas = [];
  let statusAnterior = new Map();

  const el = (id) => document.getElementById(id);
  const numero = (id) => String(id).padStart(2, "0");

  // Mensalista que vai pagar a entrada (fora do plano, suspenso...) aparece como "Mensalista (ticket)".
  const origem = (vaga) => {
    if (!vaga.ticket) return "";
    if (!vaga.mensalista) return "Ticket";
    return vaga.mensalista.cobranca ? "Mensalista (ticket)" : "Mensalista";
  };

  async function atualizar() {
    try {
      const dados = await Autenticacao.api("/vagas");
      mostrarConexao(true);
      aplicar(dados.vagas);
    } catch (erro) {
      mostrarConexao(false, erro.message);
    }
  }

  function mostrarConexao(conectado, mensagem = "") {
    el("ponto-conexao").classList.toggle("desconectado", !conectado);
    el("texto-conexao").textContent = conectado ? "Ao vivo" : "Sem conexão";
    el("erro-vagas").textContent = mensagem;
    el("erro-vagas").classList.toggle("oculto", conectado);
  }

  function aplicar(lista) {
    vagas = lista;
    atualizarFiltroAndar();
    mostrarIndicadores();
    mostrarMapa();
    el("ultima-atualizacao").textContent = `Última atualização: ${new Date().toLocaleTimeString("pt-BR")}`;
  }

  function atualizarFiltroAndar() {
    const filtro = el("filtro-andar");
    const andares = [...new Set(vagas.map((v) => v.andar))].sort((a, b) => a - b);
    const existentes = [...filtro.options].slice(1).map((o) => o.value);
    if (existentes.join() === andares.join()) return;

    const atual = filtro.value;
    filtro.innerHTML = '<option value="">Todos</option>';
    andares.forEach((andar) => {
      const opcao = document.createElement("option");
      opcao.value = andar;
      opcao.textContent = `${andar}º andar`;
      filtro.appendChild(opcao);
    });
    filtro.value = andares.map(String).includes(atual) ? atual : "";
  }

  function mostrarIndicadores() {
    const contar = (status) => vagas.filter((v) => v.status === status).length;
    const total = vagas.length;
    const ocupacao = total ? Math.round(((contar("ocupada") + contar("reservada")) / total) * 100) : 0;

    el("total-vagas").textContent = total;
    Object.keys(NOMES_STATUS).forEach((status) => {
      el(`total-${status}`).textContent = contar(status);
    });
    el("barra-ocupacao").style.width = `${ocupacao}%`;
    el("texto-ocupacao").textContent = `${ocupacao}% de ocupação`;
  }

  function vagasFiltradas() {
    const andar = el("filtro-andar").value;
    const status = el("filtro-status").value;
    const tipo = el("filtro-tipo").value;
    const placa = el("filtro-placa").value.trim().toUpperCase().replace("-", "");

    return vagas.filter(
      (v) =>
        (!andar || String(v.andar) === andar) &&
        (!status || v.status === status) &&
        (!tipo || v.tipo === tipo) &&
        (!placa || (v.placa || "").includes(placa)),
    );
  }

  function mostrarMapa() {
    const mapa = el("mapa-vagas");
    const lista = vagasFiltradas();
    mapa.innerHTML = "";

    if (!lista.length) {
      mapa.innerHTML = '<p class="vazio">Nenhuma vaga encontrada com os filtros aplicados.</p>';
      return;
    }

    const porAndar = new Map();
    lista.forEach((v) => {
      if (!porAndar.has(v.andar)) porAndar.set(v.andar, []);
      porAndar.get(v.andar).push(v);
    });

    [...porAndar.keys()].sort((a, b) => a - b).forEach((andar) => {
      const vagasAndar = porAndar.get(andar);
      const livres = vagasAndar.filter((v) => v.status === "disponivel").length;

      const secao = document.createElement("div");
      secao.className = "andar";
      secao.innerHTML = `<h3>${andar}º andar · ${livres} livre(s) de ${vagasAndar.length}</h3>`;

      const grade = document.createElement("div");
      grade.className = "grade-vagas";

      vagasAndar.forEach((vaga) => {
        const botao = document.createElement("button");
        botao.type = "button";
        botao.className = `vaga ${vaga.status}`;
        const anterior = statusAnterior.get(vaga.id);
        if (anterior && anterior !== vaga.status) botao.classList.add("alterada");

        botao.innerHTML = `
          <span class="numero">Vaga ${numero(vaga.id)}</span>
          <span class="detalhes">${NOMES_STATUS[vaga.status]} · ${NOMES_TIPO[vaga.tipo]}</span>
          <span class="placa">${vaga.placa || "&nbsp;"}</span>
          ${origem(vaga) ? `<span class="origem">${origem(vaga)}</span>` : ""}
        `;
        botao.addEventListener("click", () => abrirVaga(vaga.id));
        grade.appendChild(botao);
      });

      secao.appendChild(grade);
      mapa.appendChild(secao);
    });

    statusAnterior = new Map(vagas.map((v) => [v.id, v.status]));
  }

  function abrirVaga(id) {
    const vaga = vagas.find((v) => v.id === id);
    if (!vaga) return;

    el("titulo-vaga").textContent = `Vaga ${numero(vaga.id)}`;
    el("dados-vaga").innerHTML = `
      <p><strong>Andar:</strong> ${vaga.andar}º &nbsp; <strong>Tipo:</strong> ${NOMES_TIPO[vaga.tipo]}</p>
      <p><strong>Status:</strong> ${NOMES_STATUS[vaga.status]}
      ${vaga.placa ? `&nbsp; <strong>Veículo:</strong> ${vaga.placa}` : ""}</p>
      ${vaga.ticket ? `<p><strong>Ticket:</strong> ${vaga.ticket}</p>` : ""}
      ${vaga.mensalista ? `
        <p><strong>Mensalista:</strong> ${Painel.escaparHtml(vaga.mensalista.nome)}</p>
        <p><strong>Plano:</strong> ${NOMES_PLANO[vaga.mensalista.plano]} &nbsp;
          <strong>Situação:</strong>
          <span class="badge badge-${vaga.mensalista.situacao}">${NOMES_SITUACAO[vaga.mensalista.situacao]}</span></p>
        ${vaga.ticket && vaga.mensalista.cobranca ? `<p><strong>Cobrança:</strong> avulso, ${vaga.mensalista.cobranca}</p>` : ""}` : ""}
    `;

    el("placa-vaga").value = "";
    el("erro-placa-vaga").textContent = "";
    esconderSugestoes();
    carregarMensalistas();
    const reservaSemPlaca = vaga.status === "reservada" && !vaga.placa;
    el("campo-placa-vaga").classList.toggle("oculto", vaga.status !== "disponivel" && !reservaSemPlaca);

    const acoes = el("acoes-vaga");
    acoes.innerHTML = "";
    const adicionar = (rotulo, classe, status, pedePlaca = false) => {
      const botao = document.createElement("button");
      botao.type = "button";
      botao.className = `btn ${classe}`;
      botao.textContent = rotulo;
      botao.addEventListener("click", () => alterarStatus(vaga, status, pedePlaca));
      acoes.appendChild(botao);
    };

    if (vaga.status === "disponivel") {
      adicionar("Reservar", "btn-outline", "reservada", true);
      adicionar("Manutenção", "btn-outline", "manutencao");
      adicionar("Ocupar", "btn-primary", "ocupada", true);
    } else if (vaga.status === "ocupada") {
      adicionar("Liberar vaga", "btn-primary", "disponivel");
    } else if (vaga.status === "reservada") {
      adicionar("Cancelar reserva", "btn-outline", "disponivel");
      adicionar("Ocupar", "btn-primary", "ocupada", reservaSemPlaca);
    } else {
      adicionar("Encerrar manutenção", "btn-primary", "disponivel");
    }

    const fechar = document.createElement("button");
    fechar.type = "button";
    fechar.className = "btn btn-outline";
    fechar.textContent = "Fechar";
    fechar.addEventListener("click", () => el("janela-vaga").close());
    acoes.appendChild(fechar);

    el("janela-vaga").showModal();
  }

  // Sugestões do campo de placa: os mensalistas com contrato não cancelado.
  let mensalistas = [];

  async function carregarMensalistas() {
    try {
      const resposta = await Autenticacao.api("/mensalistas");
      mensalistas = resposta.mensalistas.filter((m) => m.status !== "cancelado");
    } catch {
      mensalistas = [];
    }
  }

  function mostrarSugestoes() {
    const texto = el("placa-vaga").value.trim().toUpperCase();
    const encontrados = mensalistas.filter(
      (m) => m.placa.includes(texto) || m.nome.toUpperCase().includes(texto),
    );
    el("sugestoes-placa").innerHTML = encontrados
      .map((m) => `<button type="button" data-placa="${m.placa}"><strong>${m.placa}</strong> · ${Painel.escaparHtml(m.nome)}</button>`)
      .join("");
    el("sugestoes-placa").classList.toggle("oculto", encontrados.length === 0);
  }

  const esconderSugestoes = () => el("sugestoes-placa").classList.add("oculto");

  async function alterarStatus(vaga, status, pedePlaca) {
    if (vaga.ticket && status === "disponivel") {
      const dono = vaga.mensalista
        ? `do mensalista ${vaga.mensalista.nome} (placa ${vaga.placa})`
        : `da placa ${vaga.placa}`;
      if (!confirm(`Liberar a vaga ${numero(vaga.id)}?\n\nAo liberar, o ticket ${dono} será encerrado.`)) return;
    }

    const corpo = { status };
    if (pedePlaca) {
      const placa = el("placa-vaga").value.trim().toUpperCase();
      if (!PADRAO_PLACA.test(placa)) {
        el("erro-placa-vaga").textContent = "Placa inválida. Use o formato ABC1234 ou ABC1D23.";
        return;
      }
      corpo.placa = placa.replace("-", "");
    }

    const outra = status === "ocupada" && vagas.find((v) => v.placa === corpo.placa && v.id !== vaga.id);
    if (outra) {
      const pergunta =
        `A placa ${corpo.placa} já está na Vaga ${numero(outra.id)} (${NOMES_STATUS[outra.status].toLowerCase()}).\n\n` +
        `Deseja tirar dessa vaga e colocar na Vaga ${numero(vaga.id)}?`;
      if (!confirm(pergunta)) return;
      corpo.mover = true;
    }

    try {
      await Autenticacao.api(`/vagas/${vaga.id}/status`, { metodo: "PATCH", corpo });
    } catch (erro) {
      el("erro-placa-vaga").textContent = erro.message;
      el("campo-placa-vaga").classList.remove("oculto");
      return;
    }

    el("janela-vaga").close();
    Painel.avisar(`Vaga ${numero(vaga.id)} agora está ${ESTADO_STATUS[status]}.`);
    await atualizar();
  }

  function iniciar() {
    ["filtro-andar", "filtro-status", "filtro-tipo"].forEach((id) =>
      el(id).addEventListener("change", mostrarMapa),
    );
    el("filtro-placa").addEventListener("input", mostrarMapa);
    const campo = el("placa-vaga");
    campo.addEventListener("click", mostrarSugestoes);
    campo.addEventListener("input", mostrarSugestoes);
    campo.addEventListener("blur", esconderSugestoes);
    campo.addEventListener("keydown", (evento) => {
      if (evento.key === "Escape" && !el("sugestoes-placa").classList.contains("oculto")) {
        evento.preventDefault(); // fecha só a lista, não a janela
        esconderSugestoes();
      }
    });
    // mousedown em vez de click: acontece antes do campo perder o foco.
    el("sugestoes-placa").addEventListener("mousedown", (evento) => {
      const opcao = evento.target.closest("button");
      if (!opcao) return;
      evento.preventDefault();
      campo.value = opcao.dataset.placa;
      esconderSugestoes();
    });

    atualizar();
    setInterval(atualizar, INTERVALO_MS);
  }

  return { iniciar, NOMES_STATUS, NOMES_TIPO };
})();
