const Painel = (() => {
  let temporizadorAviso = null;

  function avisar(mensagem) {
    const caixa = document.getElementById("toast");
    caixa.textContent = mensagem;
    caixa.classList.add("visivel");
    clearTimeout(temporizadorAviso);
    temporizadorAviso = setTimeout(() => caixa.classList.remove("visivel"), 2500);
  }

  function mostrarTela(tela) {
    document.querySelectorAll(".aba").forEach((aba) => {
      aba.classList.toggle("ativa", aba.dataset.tela === tela);
    });
    document.querySelectorAll("main > section").forEach((secao) => {
      secao.classList.toggle("oculto", secao.id !== `tela-${tela}`);
    });
    history.replaceState(null, "", `#${tela}`);
  }

  // Sem barra de rolagem, reserva a largura dela no topo e no conteúdo; assim
  // nada se mexe quando uma aba precisa rolar e outra não.
  function compensarBarraDeRolagem() {
    const teste = document.createElement("div");
    teste.style.cssText = "position:absolute;top:-200px;width:100px;height:100px;overflow:scroll";
    document.body.appendChild(teste);
    const largura = teste.offsetWidth - teste.clientWidth;
    teste.remove();

    const raiz = document.documentElement;
    const ajustar = () => {
      const temBarra = raiz.scrollHeight > raiz.clientHeight;
      raiz.style.setProperty("--compensa", temBarra ? "0px" : `${largura}px`);
    };
    new ResizeObserver(ajustar).observe(document.body);
    window.addEventListener("resize", ajustar);
  }

  function iniciar() {
    const sessao = Autenticacao.exigirSessao();
    if (!sessao) return;

    compensarBarraDeRolagem();

    const admin = Autenticacao.ehAdmin(sessao);
    const perfil = document.getElementById("perfil-usuario");
    perfil.textContent = Autenticacao.NOMES_PERFIS[sessao.perfil];
    perfil.classList.add(admin ? "perfil-admin" : "perfil-operador");
    document.getElementById("nome-usuario").textContent = sessao.nome;
    document.getElementById("botao-sair").addEventListener("click", Autenticacao.sair);
    document.querySelectorAll(".so-admin").forEach((aba) => aba.classList.toggle("oculto", !admin));

    document.querySelectorAll(".aba").forEach((aba) => {
      aba.addEventListener("click", () => mostrarTela(aba.dataset.tela));
    });

    document.querySelectorAll("dialog [data-fechar]").forEach((botao) => {
      botao.addEventListener("click", () => botao.closest("dialog").close());
    });

    const telas = [...document.querySelectorAll(".aba:not(.oculto)")].map((aba) => aba.dataset.tela);
    const telaInicial = location.hash.slice(1);
    mostrarTela(telas.includes(telaInicial) ? telaInicial : "vagas");

    Vagas.iniciar();
    Caixa.iniciar();
    Mensalistas.iniciar(sessao);
    if (admin) {
      Tarifas.iniciar();
      Descontos.iniciar();
      Relatorios.iniciar();
      Estrutura.iniciar();
    }
  }

  const moeda = (valor) => Number(valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  function escaparHtml(texto) {
    const div = document.createElement("div");
    div.textContent = texto ?? "";
    return div.innerHTML;
  }

  function formatarDataHora(iso) {
    if (!iso) return "—";
    const [data, hora = ""] = iso.split("T");
    return `${data.split("-").reverse().join("/")} ${hora.slice(0, 5)}`.trim();
  }

  function formatarMinutos(minutos) {
    const h = Math.floor(minutos / 60);
    return h ? `${h} h ${minutos % 60} min` : `${minutos} min`;
  }

  return { iniciar, avisar, moeda, escaparHtml, formatarDataHora, formatarMinutos };
})();

// A catraca e o portal usam só as funções de formatação.
document.addEventListener("DOMContentLoaded", () => {
  if (document.getElementById("tela-vagas")) Painel.iniciar();
});
