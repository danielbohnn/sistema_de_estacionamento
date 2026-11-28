// Código de barras do ticket em SVG (Code 39, só números).

const CodigoBarras = (() => {
  // n = estreito, w = largo. Começa com barra e alterna com espaço.
  const PADROES = {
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

  function svg(codigo, altura = 70) {
    let x = 10;
    const barras = [];
    for (const caractere of `*${codigo}*`) {
      const padrao = PADROES[caractere];
      if (!padrao) continue;
      [...padrao].forEach((tipo, i) => {
        const largura = tipo === "w" ? 6 : 2;
        if (i % 2 === 0) barras.push(`<rect x="${x}" y="0" width="${largura}" height="${altura}"/>`);
        x += largura;
      });
      x += 2;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${x + 10} ${altura}" class="codigo-barras" role="img" aria-label="Código de barras ${codigo}">${barras.join("")}</svg>`;
  }

  return { svg };
})();
