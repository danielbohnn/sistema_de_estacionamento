-- Esquema do banco de dados do Sistema de Gerenciamento de Estacionamento.
-- Aplicado por database.iniciar_banco() a cada inicialização (IF NOT EXISTS).

-- RF01: usuários do sistema.
CREATE TABLE IF NOT EXISTS usuarios (
    usuario    TEXT PRIMARY KEY,
    nome       TEXT NOT NULL,
    senha_hash TEXT NOT NULL,
    perfil     TEXT NOT NULL CHECK (perfil IN ('admin', 'operador'))
);

-- RF03: mensalistas e seus contratos.
CREATE TABLE IF NOT EXISTS mensalistas (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    nome           TEXT NOT NULL,
    cpf            TEXT NOT NULL,
    telefone       TEXT,
    email          TEXT,
    placa          TEXT NOT NULL,
    plano          TEXT NOT NULL
                   CHECK (plano IN ('diurno', 'noturno', 'integral')),
    valor_mensal   REAL NOT NULL CHECK (valor_mensal > 0),
    data_inicio    TEXT NOT NULL,
    data_fim       TEXT NOT NULL,
    dia_vencimento INTEGER NOT NULL CHECK (dia_vencimento BETWEEN 1 AND 28),
    status         TEXT NOT NULL DEFAULT 'ativo'
                   CHECK (status IN ('ativo', 'suspenso', 'cancelado'))
);

-- Contrato cancelado libera o CPF e a placa.
CREATE UNIQUE INDEX IF NOT EXISTS cpf_unico_vigente
    ON mensalistas (cpf) WHERE status <> 'cancelado';

CREATE UNIQUE INDEX IF NOT EXISTS placa_unica_vigente
    ON mensalistas (placa) WHERE status <> 'cancelado';

-- RF02: regras de tarifa. Só uma tarifa pode estar ativa por vez.
CREATE TABLE IF NOT EXISTS tarifas (
    id                   INTEGER PRIMARY KEY AUTOINCREMENT,
    nome                 TEXT NOT NULL,
    valor_primeira_hora  REAL NOT NULL CHECK (valor_primeira_hora >= 0),
    valor_hora_adicional REAL NOT NULL CHECK (valor_hora_adicional >= 0),
    ativa                INTEGER NOT NULL DEFAULT 1 CHECK (ativa IN (0, 1))
);

CREATE UNIQUE INDEX IF NOT EXISTS tarifa_ativa_unica
    ON tarifas (ativa) WHERE ativa = 1;

-- A RF04 preenche a entrada; a RF06 preenche a saída, a tarifa usada e o valor.
-- O ticket com código de barras dessa entrada fica na tabela tickets.
CREATE TABLE IF NOT EXISTS registros_estacionamento (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    placa            TEXT NOT NULL,
    horario_entrada  TEXT NOT NULL,
    usuario_operador TEXT NOT NULL REFERENCES usuarios (usuario),
    horario_saida    TEXT,
    tarifa_id        INTEGER REFERENCES tarifas (id),
    valor_devido     REAL CHECK (valor_devido >= 0)
);

-- Um veículo não pode ter duas entradas em aberto.
CREATE UNIQUE INDEX IF NOT EXISTS entrada_aberta_unica
    ON registros_estacionamento (placa) WHERE horario_saida IS NULL;

-- RF04 alterada: ticket impresso na catraca de entrada.
-- O cliente paga no operador de caixa; a leitura do código na catraca libera a saída.
CREATE TABLE IF NOT EXISTS tickets (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    registro_id         INTEGER NOT NULL UNIQUE
                        REFERENCES registros_estacionamento (id),
    codigo_barras       TEXT NOT NULL UNIQUE CHECK (length(codigo_barras) > 0),
    horario_emissao     TEXT NOT NULL,
    status              TEXT NOT NULL DEFAULT 'emitido'
                        CHECK (status IN ('emitido', 'pago', 'saida_liberada')),
    horario_pagamento   TEXT,
    operador_pagamento  TEXT REFERENCES usuarios (usuario),
    horario_liberacao   TEXT,
    CHECK (
        (status = 'emitido'
            AND horario_pagamento IS NULL
            AND operador_pagamento IS NULL
            AND horario_liberacao IS NULL)
        OR (status = 'pago'
            AND horario_pagamento IS NOT NULL
            AND operador_pagamento IS NOT NULL
            AND horario_liberacao IS NULL)
        OR (status = 'saida_liberada'
            AND horario_pagamento IS NOT NULL
            AND operador_pagamento IS NOT NULL
            AND horario_liberacao IS NOT NULL)
    )
);

-- RF05: vagas do pátio e a disponibilidade em tempo real.
CREATE TABLE IF NOT EXISTS vagas (
    id     INTEGER PRIMARY KEY,
    andar  INTEGER NOT NULL CHECK (andar >= 0),
    tipo   TEXT NOT NULL DEFAULT 'comum'
           CHECK (tipo IN ('comum', 'acessivel')),
    status TEXT NOT NULL DEFAULT 'disponivel'
           CHECK (status IN ('disponivel', 'ocupada', 'reservada', 'manutencao')),
    placa  TEXT,
    CHECK (
        (status = 'disponivel' AND placa IS NULL)
        OR (status IN ('ocupada', 'reservada') AND placa IS NOT NULL)
        OR status = 'manutencao'
    )
);

-- A mesma placa não ocupa duas vagas ao mesmo tempo.
CREATE UNIQUE INDEX IF NOT EXISTS vaga_placa_unica
    ON vagas (placa) WHERE placa IS NOT NULL;
