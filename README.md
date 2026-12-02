# SalesFlow API

API REST para gerenciamento de vendas, estoque e operações financeiras, desenvolvida com
C# e ASP.NET Core, com arquitetura modular, autenticação JWT, persistência em PostgreSQL
e testes automatizados.

## Tecnologias

| Tecnologia | Equivalente no mundo Node |
|---|---|
| C# / .NET 10 | TypeScript / Node |
| ASP.NET Core (Controllers) | NestJS / Express |
| Entity Framework Core + Npgsql | Prisma |
| LINQ | `filter`, `map`, `find`, `reduce` |
| NuGet | npm |
| xUnit | Jest |
| Swagger (Swashbuckle) | `@nestjs/swagger` |
| Injeção de dependências nativa | Providers do NestJS |

Também usa PostgreSQL 16, Docker e GitHub Actions.

## Estrutura

```
SalesFlow/
├── src/SalesFlow.Api/
│   ├── Program.cs              # configuração (DI, JWT, CORS, Swagger, pipeline)
│   ├── Common/                 # erros, paginação, fuso horário, usuário atual, perfis
│   ├── Data/                   # AppDbContext, migrations e seed
│   └── Modules/                # um módulo por domínio
│       ├── Auth/               # login, JWT e usuários
│       ├── Categories/         # categorias de produtos
│       ├── Products/           # cadastro de produtos
│       ├── Customers/          # clientes e histórico de compras
│       ├── Stock/              # entradas, saídas e histórico
│       ├── Sales/              # vendas com múltiplos itens e cancelamento
│       ├── Reports/            # financeiro, vendas por período, mais vendidos
│       └── Audit/              # registro de quem fez o quê
├── web/                        # frontend React (ver web/README.md)
├── tests/SalesFlow.Tests/      # testes xUnit (banco em memória)
├── docs/API.md                 # contrato completo da API (tipos e rotas)
├── docker-compose.yml          # PostgreSQL (+ API opcional)
├── Dockerfile
└── .github/workflows/ci.yml    # build + testes a cada push/PR
```

Cada módulo segue o mesmo padrão: **Entidade → DTOs → Service (regras) → Controller (HTTP)**.

## Como rodar

```bash
# 1. Sobe o PostgreSQL (porta 5450)
docker compose up -d db

# 2. Roda a API (aplica as migrations e cria os dados iniciais sozinha)
dotnet run --project src/SalesFlow.Api

# 3. Roda o frontend (outro terminal)
cd web && npm install && npm run dev
```

- API / Swagger: http://localhost:5290/swagger — faça login, clique em **Authorize** e cole o token.
- Frontend: http://localhost:5173

Para rodar a API dentro do Docker: `docker compose --profile api up --build`
(fica em http://localhost:8080/swagger).

### Usuários de desenvolvimento

| Perfil | E-mail | Senha |
|---|---|---|
| Admin | admin@salesflow.local | Admin@123 |
| Vendedor | vendedor@salesflow.local | Vendedor@123 |

## Endpoints

O contrato completo, com os tipos de cada resposta, está em [docs/API.md](docs/API.md).

| Módulo | Rotas |
|---|---|
| Auth / Usuários | `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/register`, `GET /api/users` |
| Categorias | `GET/POST /api/categories`, `GET/PUT/DELETE /api/categories/{id}` |
| Produtos | `GET/POST /api/products`, `GET/PUT/DELETE /api/products/{id}` |
| Clientes | `GET/POST /api/customers`, `GET/PUT/DELETE /api/customers/{id}`, `GET /api/customers/{id}/sales` |
| Vendas | `GET/POST /api/sales`, `GET /api/sales/{id}`, `POST /api/sales/{id}/cancel` |
| Estoque | `POST /api/stock/replenish`, `GET /api/stock/movements` |
| Relatórios | `GET /api/reports/financial`, `/sales-by-period`, `/top-products` |
| Auditoria | `GET /api/audit` |

Listagens grandes são paginadas: `?page=1&pageSize=20` → `{ items, page, pageSize, totalItems, totalPages }`.

## Regras de negócio

- Venda: quantidade > 0 e estoque suficiente (a mesma regra do Desafio 01, em `Product.CanSell`).
- Produto repetido na mesma venda tem as quantidades somadas antes da validação.
- A venda guarda preço e custo do momento: mudar o preço depois não altera vendas antigas.
- Cancelar uma venda (só Admin) devolve os itens ao estoque com movimentações de estorno;
  vendas canceladas não entram nos relatórios nem no total gasto do cliente.
- Toda alteração de estoque gera uma `StockMovement`; o estoque não é editado pelo PUT.
- Ações importantes (cadastros, alterações, vendas, cancelamentos, reposições, logins) vão para a auditoria,
  gravadas na mesma transação da operação.
- Exclusões são lógicas (`IsActive = false`), para preservar o histórico.
  Categoria com produtos ativos não pode ser excluída (409).
- CPF/CNPJ do cliente é guardado só com dígitos e é único.
- O banco tem uma CHECK constraint impedindo estoque negativo (proteção contra vendas simultâneas).
- Filtros de data (`yyyy-MM-dd`) e agrupamentos usam o fuso `America/Boa_Vista` (config `App:TimeZone`).

## Comandos úteis

```bash
dotnet test                                                      # testes
dotnet tool restore                                              # instala o dotnet-ef local
dotnet ef migrations add NomeDaMudanca --project src/SalesFlow.Api --output-dir Data/Migrations
docker compose down -v                                           # apaga o banco
```

## Configuração em produção

`appsettings.json` não tem segredos. Defina por variáveis de ambiente:

- `ConnectionStrings__Default`
- `Jwt__Key` (mínimo 32 caracteres)
- `Database__MigrateOnStartup=true` (opcional)
- `Cors__Origins__0=https://seu-frontend.com`

## Próximos passos

- [ ] Testes de integração com `WebApplicationFactory` + Testcontainers (PostgreSQL real)
- [ ] Refresh token e troca de senha
- [ ] Desconto e forma de pagamento na venda
