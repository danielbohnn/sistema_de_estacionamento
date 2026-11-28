# Backend do Sistema de Gerenciamento de Estacionamento

API em FastAPI (Python 3.11) com banco SQLite. O arquivo `banco.db` é criado na primeira execução, já com os usuários e as vagas iniciais.

## Executar

```bash
uv sync
uv run fastapi dev main.py
```

- API: http://localhost:8000
- Swagger: http://localhost:8000/docs

Documentação do Sphinx (opcional): `uv run sphinx-build -b html docs/source docs/build`, depois http://localhost:8000/documentacao

## Camadas

`routes` → `controllers` → `services` → `models`

| Pasta | Responsabilidade |
|---|---|
| `routes/` | Rotas HTTP, parâmetros e validação da requisição. |
| `controllers/` | Converte erros em respostas HTTP (404, 409...). |
| `services/` | Regras de negócio e acesso ao banco. |
| `models/` | Entidades e enums. |

## Rotas

| Requisito | Rotas |
|---|---|
| RF01 Autenticar Usuário | `POST /login`, `POST /logout` |
| RF02 Gerenciar Tarifas | `GET`, `POST /tarifas`; `PUT /tarifas/{id}` |
| RF03 Gerenciar Mensalistas | `GET`, `POST /mensalistas`; `PUT`, `DELETE /mensalistas/{id}` |
| RF04 Registrar Entrada e Gerar Ticket | `POST /entradas` |
| RF05 Controle de Vagas | `GET /vagas`, `PATCH /vagas/{id}/status` |
| RF06 Registrar Saída | `GET /tickets/{codigo}`, `POST /saidas` |
| RF07 Processar Pagamento | `POST /pagamentos`, `POST /pagamentos/{id}/confirmar-pix` |
| RF08 Aplicar Desconto | `GET`, `POST /descontos`; `PUT /descontos/{id}` |
| RF09 Gerar Relatórios | `GET /relatorios?inicio=&fim=` |
| RF10 Consultar Status da Mensalidade | `POST /portal/mensalidade` |
| RF11 Gerenciar Estrutura Física do Pátio | `PUT /estrutura`, `PATCH /estrutura/vagas` |

Usuários de teste: `admin` / `admin123` e `operador` / `operador123`.

O pagamento usa um gateway simulado. Cartão aprovado: `4111 1111 1111 1111`; recusado: `4000 0000 0000 0002`. O Pix é confirmado pelo botão "Confirmar pagamento" no caixa.
