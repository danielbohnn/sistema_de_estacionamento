// RF03 - Gerenciar Mensalistas

const Mensalistas = (() => {
  const PADRAO_PLACA = /^[A-Z]{3}-?\d[A-Z0-9]\d{2}$/;
  const PADRAO_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const NOMES_PLANO = {
    diurno: "Diurno",
    noturno: "Noturno",
    integral: "Integral",
  };

  const NOMES_SITUACAO = {
    ativo: "Ativo",
    suspenso: "Suspenso",
    cancelado: "Cancelado",
    vencido: "Vencido",
  };

  const el = (id) => document.getElementById(id);
  let podeEditar = false;
  let lista = [];

  const dataIso = (data) => data.toLocaleDateString("sv-SE");

  function apenasDigitos(valor) {
    return valor.replace(/\D/g, "");
  }

  function mascaraCpf(valor) {
    return apenasDigitos(valor)
      .slice(0, 11)
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
  }

  function mascaraTelefone(valor) {
    const digitos = apenasDigitos(valor).slice(0, 11);
    if (digitos.length <= 10) {
      return digitos.replace(/(\d{2})(\d)/, "($1) $2").replace(/(\d{4})(\d)/, "$1-$2");
    }
    return digitos.replace(/(\d{2})(\d)/, "($1) $2").replace(/(\d{5})(\d)/, "$1-$2");
  }

  function cpfValido(cpf) {
    const digitos = apenasDigitos(cpf);
    if (digitos.length !== 11 || /^(\d)\1{10}$/.test(digitos)) return false;

    const digitoVerificador = (tamanho) => {
      let soma = 0;
      for (let i = 0; i < tamanho; i++) soma += Number(digitos[i]) * (tamanho + 1 - i);
      const resto = (soma * 10) % 11;
      return resto === 10 ? 0 : resto;
    };
    return digitoVerificador(9) === Number(digitos[9]) && digitoVerificador(10) === Number(digitos[10]);
  }

  async function recarregar() {
    try {
      lista = (await Autenticacao.api("/mensalistas")).mensalistas;
    } catch (erro) {
      Painel.avisar(erro.message);
    }
    mostrar();
  }

  async function salvar(m) {
    const corpo = { ...m, telefone: m.telefone || null, email: m.email || null };
    try {
      if (m.id) {
        await Autenticacao.api(`/mensalistas/${m.id}`, { metodo: "PUT", corpo });
      } else {
        await Autenticacao.api("/mensalistas", { metodo: "POST", corpo });
      }
      return true;
    } catch (erro) {
      Painel.avisar(erro.message);
      return false;
    }
  }

  function situacaoAtual(m) {
    if (m.status === "ativo" && m.data_fim < dataIso(new Date())) return "vencido";
    return m.status;
  }

  function mostrarIndicadores(lista) {
    const ativos = lista.filter((m) => situacaoAtual(m) === "ativo");
    el("total-ativos").textContent = ativos.length;
    el("total-suspensos").textContent = lista.filter((m) => m.status === "suspenso").length;
    el("total-vencidos").textContent = lista.filter((m) => situacaoAtual(m) === "vencido").length;
    el("receita-mensal").textContent = Painel.moeda(ativos.reduce((soma, m) => soma + m.valor_mensal, 0));
  }

  function mostrar() {
    const { moeda, escaparHtml, formatarDataHora } = Painel;
    mostrarIndicadores(lista);

    const busca = el("busca-mensalista").value.trim().toLowerCase();
    const buscaDigitos = apenasDigitos(busca);
    const situacao = el("filtro-situacao").value;
    const plano = el("filtro-plano").value;

    const filtrados = lista
      .filter((m) => {
        const encontrou =
          !busca ||
          m.nome.toLowerCase().includes(busca) ||
          m.placa.toLowerCase().replace("-", "").includes(busca.replace("-", "")) ||
          (buscaDigitos && apenasDigitos(m.cpf).includes(buscaDigitos));
        return encontrou && (!situacao || situacaoAtual(m) === situacao) && (!plano || m.plano === plano);
      })
      .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

    const corpoTabela = el("lista-mensalistas");
    if (!filtrados.length) {
      corpoTabela.innerHTML = '<tr><td colspan="9" class="vazio">Nenhum mensalista encontrado.</td></tr>';
      return;
    }

    corpoTabela.innerHTML = filtrados
      .map((m) => {
        const sit = situacaoAtual(m);
        const acoes = podeEditar
          ? `
            <button class="btn btn-outline btn-sm" data-acao="editar" data-id="${m.id}">Editar</button>
            ${
              m.status === "ativo"
                ? `<button class="btn btn-outline btn-sm" data-acao="suspender" data-id="${m.id}">Suspender</button>`
                : `<button class="btn btn-outline btn-sm" data-acao="reativar" data-id="${m.id}">Reativar</button>`
            }
            <button class="btn btn-danger btn-sm" data-acao="excluir" data-id="${m.id}">Excluir</button>`
          : `<button class="btn btn-outline btn-sm" data-acao="ver" data-id="${m.id}">Ver</button>`;

        return `
          <tr>
            <td>${escaparHtml(m.nome)}</td>
            <td>${escaparHtml(m.cpf)}</td>
            <td><strong>${escaparHtml(m.placa)}</strong></td>
            <td>${NOMES_PLANO[m.plano] || escaparHtml(m.plano)}</td>
            <td>${moeda(m.valor_mensal)}</td>
            <td>${formatarDataHora(m.data_inicio)} a ${formatarDataHora(m.data_fim)}</td>
            <td>Dia ${m.dia_vencimento}</td>
            <td><span class="badge badge-${sit}">${NOMES_SITUACAO[sit]}</span></td>
            <td><div class="acoes">${acoes}</div></td>
          </tr>`;
      })
      .join("");
  }

  function abrirFormulario(mensalista = null, somenteLeitura = false) {
    const form = el("form-mensalista");
    form.reset();
    form.querySelectorAll("[data-erro]").forEach((e) => (e.textContent = ""));

    el("titulo-mensalista").textContent = somenteLeitura
      ? "Dados do mensalista"
      : mensalista
        ? "Editar mensalista"
        : "Novo mensalista";

    if (mensalista) {
      Object.entries(mensalista).forEach(([campo, valor]) => {
        if (form.elements[campo]) form.elements[campo].value = valor ?? "";
      });
    } else {
      const inicio = new Date();
      const fim = new Date(inicio);
      fim.setFullYear(fim.getFullYear() + 1);
      fim.setDate(fim.getDate() - 1);
      form.elements.id.value = "";
      form.elements.data_inicio.value = dataIso(inicio);
      form.elements.data_fim.value = dataIso(fim);
      form.elements.dia_vencimento.value = Math.min(inicio.getDate(), 28);
      form.elements.status.value = "ativo";
    }

    [...form.elements].forEach((campo) => {
      if (campo.type !== "button" && !campo.hasAttribute("data-fechar")) campo.disabled = somenteLeitura;
    });
    form.querySelector('button[type="submit"]').classList.toggle("oculto", somenteLeitura);

    el("janela-mensalista").showModal();
  }

  function validar(dados, lista) {
    const erros = {};
    if (dados.nome.trim().length < 3) erros.nome = "Informe o nome completo.";
    if (!cpfValido(dados.cpf)) erros.cpf = "CPF inválido.";
    else if (lista.some((m) => String(m.id) !== dados.id && apenasDigitos(m.cpf) === apenasDigitos(dados.cpf) && m.status !== "cancelado")) {
      erros.cpf = "Já existe um contrato ativo para este CPF.";
    }
    if (dados.telefone && apenasDigitos(dados.telefone).length < 10) erros.telefone = "Telefone incompleto.";
    if (dados.email && !PADRAO_EMAIL.test(dados.email)) erros.email = "E-mail inválido.";
    if (!PADRAO_PLACA.test(dados.placa)) erros.placa = "Use o formato ABC1234 ou ABC1D23.";
    else if (lista.some((m) => String(m.id) !== dados.id && m.placa === dados.placa.replace("-", "") && m.status !== "cancelado")) {
      erros.placa = "Placa já vinculada a outro contrato.";
    }
    if (!(Number(dados.valor_mensal) > 0)) erros.valor_mensal = "Informe um valor maior que zero.";
    if (!dados.data_inicio) erros.data_inicio = "Informe a data de início.";
    if (!dados.data_fim) erros.data_fim = "Informe a data de término.";
    else if (dados.data_inicio && dados.data_fim <= dados.data_inicio) erros.data_fim = "O término deve ser após o início.";
    const dia = Number(dados.dia_vencimento);
    if (!Number.isInteger(dia) || dia < 1 || dia > 28) erros.dia_vencimento = "Escolha um dia entre 1 e 28.";
    return erros;
  }

  async function enviarFormulario(evento) {
    evento.preventDefault();
    if (!podeEditar) return;

    const form = evento.target;
    const dados = Object.fromEntries(new FormData(form).entries());
    dados.placa = dados.placa.trim().toUpperCase();
    dados.nome = dados.nome.trim();
    dados.email = dados.email.trim();

    const erros = validar(dados, lista);
    form.querySelectorAll("[data-erro]").forEach((e) => {
      e.textContent = erros[e.dataset.erro] || "";
    });
    if (Object.keys(erros).length) return;

    const registro = {
      ...dados,
      valor_mensal: Number(dados.valor_mensal),
      dia_vencimento: Number(dados.dia_vencimento),
    };

    if (!(await salvar(registro))) return;

    Painel.avisar(registro.id ? "Contrato atualizado." : "Mensalista cadastrado.");
    el("janela-mensalista").close();
    await recarregar();
  }

  async function clicarTabela(evento) {
    const botao = evento.target.closest("button[data-acao]");
    if (!botao) return;

    const mensalista = lista.find((m) => String(m.id) === botao.dataset.id);
    if (!mensalista) return;

    switch (botao.dataset.acao) {
      case "ver":
        abrirFormulario(mensalista, true);
        return;
      case "editar":
        abrirFormulario(mensalista);
        return;
      case "suspender":
        if (!confirm(`Suspender o contrato de ${mensalista.nome}?`)) return;
        if (!(await salvar({ ...mensalista, status: "suspenso" }))) return;
        Painel.avisar("Contrato suspenso.");
        break;
      case "reativar":
        if (!(await salvar({ ...mensalista, status: "ativo" }))) return;
        Painel.avisar("Contrato reativado.");
        break;
      case "excluir":
        if (!confirm(`Excluir definitivamente o cadastro de ${mensalista.nome}?`)) return;
        try {
          await Autenticacao.api(`/mensalistas/${mensalista.id}`, { metodo: "DELETE" });
        } catch (erro) {
          Painel.avisar(erro.message);
          return;
        }
        Painel.avisar("Cadastro excluído.");
        break;
    }

    await recarregar();
  }

  function iniciar(sessao) {
    podeEditar = Autenticacao.ehAdmin(sessao);
    el("botao-novo-mensalista").classList.toggle("oculto", !podeEditar);

    el("botao-novo-mensalista").addEventListener("click", () => abrirFormulario());
    el("form-mensalista").addEventListener("submit", enviarFormulario);
    el("lista-mensalistas").addEventListener("click", clicarTabela);
    el("busca-mensalista").addEventListener("input", mostrar);
    el("filtro-situacao").addEventListener("change", mostrar);
    el("filtro-plano").addEventListener("change", mostrar);

    el("m-cpf").addEventListener("input", (e) => (e.target.value = mascaraCpf(e.target.value)));
    el("m-telefone").addEventListener("input", (e) => (e.target.value = mascaraTelefone(e.target.value)));

    recarregar();
  }

  return { iniciar };
})();
