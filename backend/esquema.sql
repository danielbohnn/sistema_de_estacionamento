-- Esquema do banco de dados do Sistema de Gerenciamento de Estacionamento.
-- Aplicado por banco.iniciar_banco() a cada inicialização (IF NOT EXISTS).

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

-- RF05 e RF11: vagas do pátio. A estrutura (andares, vagas e tipos) é
-- definida pelo Administrador; o status muda em tempo real.
CREATE TABLE IF NOT EXISTS vagas (
    id     INTEGER PRIMARY KEY,
    andar  INTEGER NOT NULL CHECK (andar >= 1),
    tipo   TEXT NOT NULL DEFAULT 'padrao' CHECK (tipo IN ('padrao', 'pcd')),
    status TEXT NOT NULL DEFAULT 'disponivel'
           CHECK (status IN ('disponivel', 'ocupada', 'reservada', 'manutencao')),
    placa  TEXT,
    CHECK (
        (status = 'ocupada' AND placa IS NOT NULL)
        OR (status IN ('disponivel', 'manutencao') AND placa IS NULL)
        OR status = 'reservada'
    )
);

-- A mesma placa não fica em duas vagas ao mesmo tempo.
CREATE UNIQUE INDEX IF NOT EXISTS vaga_placa_unica
    ON vagas (placa) WHERE placa IS NOT NULL;

-- RF02: tarifas. Só uma tarifa fica ativa por vez.
CREATE TABLE IF NOT EXISTS tarifas (
    id                   INTEGER PRIMARY KEY AUTOINCREMENT,
    nome                 TEXT NOT NULL,
    valor_primeira_hora  REAL NOT NULL CHECK (valor_primeira_hora >= 0),
    valor_hora_adicional REAL NOT NULL CHECK (valor_hora_adicional >= 0),
    ativa                INTEGER NOT NULL DEFAULT 1 CHECK (ativa IN (0, 1))
);

CREATE UNIQUE INDEX IF NOT EXISTS tarifa_ativa_unica
    ON tarifas (ativa) WHERE ativa = 1;

-- RF08: descontos (convênio em %, voucher em R$, tolerância em minutos).
CREATE TABLE IF NOT EXISTS descontos (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    codigo    TEXT NOT NULL UNIQUE,
    descricao TEXT NOT NULL,
    tipo      TEXT NOT NULL CHECK (tipo IN ('percentual', 'valor', 'minutos')),
    valor     REAL NOT NULL CHECK (valor > 0),
    ativo     INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1))
);

-- RF04 e RF06: cada entrada gera um ticket com código de barras.
-- aberto: no pátio; pago: pode sair; finalizado: saiu pela catraca.
CREATE TABLE IF NOT EXISTS tickets (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    codigo_barras    TEXT NOT NULL UNIQUE,
    placa            TEXT NOT NULL,
    vaga_id          INTEGER REFERENCES vagas (id) ON DELETE SET NULL,
    operador         TEXT NOT NULL REFERENCES usuarios (usuario),
    horario_entrada  TEXT NOT NULL,
    horario_saida    TEXT,
    status           TEXT NOT NULL DEFAULT 'aberto'
                     CHECK (status IN ('aberto', 'pago', 'finalizado'))
);

-- Um veículo não pode ter dois tickets em aberto.
CREATE UNIQUE INDEX IF NOT EXISTS ticket_aberto_unico
    ON tickets (placa) WHERE status <> 'finalizado';

-- RF07: tentativas de pagamento enviadas ao gateway (aprovadas ou não).
CREATE TABLE IF NOT EXISTS pagamentos (
    id                 INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_id          INTEGER NOT NULL REFERENCES tickets (id),
    forma              TEXT NOT NULL CHECK (forma IN ('cartao', 'pix', 'isento')),
    status             TEXT NOT NULL
                       CHECK (status IN ('pendente', 'aprovado', 'recusado')),
    minutos            INTEGER NOT NULL,
    valor_bruto        REAL NOT NULL,
    valor_desconto     REAL NOT NULL DEFAULT 0,
    valor_final        REAL NOT NULL,
    tarifa_id          INTEGER REFERENCES tarifas (id),
    desconto_id        INTEGER REFERENCES descontos (id),
    codigo_autorizacao TEXT,
    final_cartao       TEXT,
    pix_copia_e_cola   TEXT,
    operador           TEXT NOT NULL REFERENCES usuarios (usuario),
    horario            TEXT NOT NULL
);
