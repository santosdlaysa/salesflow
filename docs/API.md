# SalesFlow API — Contrato (v1)

Base URL (dev): `http://localhost:5290`. Swagger: `/swagger` (`/swagger/v1/swagger.json`).

## Convenções

- JSON em camelCase. Enums trafegam como **string**.
- Datas/hora em ISO 8601 UTC (`2026-12-02T19:00:52.49Z`). Filtros de data são `yyyy-MM-dd`
  e interpretados no fuso **America/Boa_Vista** (config `App:TimeZone`).
- Dinheiro: number com 2 casas (`decimal`).
- Autenticação: header `Authorization: Bearer <token>`.
- Perfis (`role`): `"Admin"` | `"Seller"`.
- Sem token → `401`. Perfil sem permissão → `403`.

### Erros (ProblemDetails)

```json
// Regra de negócio / não encontrado / conflito
{ "type": "...", "title": "Regra de negócio violada", "status": 400, "detail": "Estoque insuficiente para 'Capinha'. Solicitado: 100, disponível: 25." }

// Validação de campos (400)
{ "title": "One or more validation errors occurred.", "status": 400,
  "errors": { "Name": ["The Name field is required."], "Items": ["A venda precisa ter pelo menos um item."] } }
```
Status usados: 400 (validação/regra), 401, 403, 404, 409 (conflito: e-mail/documento duplicado, estoque mudou, categoria em uso).
Todos os erros (inclusive 401 e 403) vêm como ProblemDetails. Login com credenciais inválidas → `401`.
As mensagens de validação automática de campos (`errors`) vêm do ASP.NET em inglês; as de regra de negócio (`detail`) em português.

### Paginação

Listagens paginadas aceitam `?page=1&pageSize=20` (pageSize máx. 100) e devolvem:

```ts
type PagedResult<T> = {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
};
```

## Tipos

```ts
type Role = "Admin" | "Seller";

type User = { id: number; name: string; email: string; role: Role };
type LoginResponse = { token: string; expiresAt: string; user: User };

type Category = { id: number; name: string; description: string | null; productCount: number };

type Product = {
  id: number; name: string; description: string | null;
  categoryId: number | null; categoryName: string | null;
  costPrice: number; salePrice: number; unitProfit: number;
  stockQuantity: number; createdAt: string; updatedAt: string | null;
};

type Customer = {
  id: number; name: string;
  document: string | null;   // CPF/CNPJ, só dígitos
  email: string | null; phone: string | null;
  createdAt: string; updatedAt: string | null;
};

type CustomerDetail = Customer & {
  purchaseCount: number;      // vendas concluídas
  totalSpent: number;
  lastPurchaseAt: string | null;
};

type SaleStatus = "Completed" | "Cancelled";

type SaleItem = {
  productId: number; productName: string; quantity: number;
  unitPrice: number; unitCost: number; subtotal: number; profit: number;
};

type Sale = {
  id: number; createdAt: string; status: SaleStatus;
  sellerId: number; sellerName: string;
  customerId: number | null; customerName: string | null;
  totalAmount: number; totalCost: number; grossProfit: number;
  cancelledAt: string | null; cancelReason: string | null;
  items: SaleItem[];
};

type StockMovementType = "Entry" | "Exit";
type StockMovement = {
  id: number; productId: number; productName: string;
  type: StockMovementType; quantity: number; stockAfter: number;
  reason: string; saleId: number | null; userId: number | null; userName: string | null;
  createdAt: string;
};

type TopProduct = { productId: number; productName: string; quantitySold: number; revenue: number };

type FinancialReport = {
  from: string | null; to: string | null;           // yyyy-MM-dd
  salesCount: number; itemsSold: number;
  revenue: number; totalCost: number; grossProfit: number;
  marginPercent: number;  // em pontos percentuais: 65.17 = 65,17%
  averageTicket: number;
  cancelledCount: number;
  topProducts: TopProduct[];                         // top 5
};

type SalesByPeriod = {
  period: string;            // "2026-12-02" (day) ou "2026-12" (month)
  salesCount: number; revenue: number; totalCost: number; grossProfit: number;
};

type AuditLog = {
  id: number; createdAt: string;
  userId: number | null; userName: string | null;
  action: "Create" | "Update" | "Delete" | "Cancel" | "Replenish" | "Login";
  entity: "Product" | "Category" | "Customer" | "Sale" | "Stock" | "User";
  entityId: number | null;
  details: string | null;    // texto legível
};
```

## Endpoints

Legenda de perfis: **P** = público, **L** = qualquer logado, **A** = Admin, **AS** = Admin ou Seller.

### Auth / Usuários
| Método | Rota | Perfil | Corpo / Query | Resposta |
|---|---|---|---|---|
| POST | /api/auth/login | P | `{ email, password }` | `LoginResponse` |
| GET | /api/auth/me | L | | `User` |
| POST | /api/auth/register | A | `{ name, email, password (min 8), role }` | 201 `User` |
| GET | /api/users | A | | `User[]` |

### Categorias
| Método | Rota | Perfil | Corpo / Query | Resposta |
|---|---|---|---|---|
| GET | /api/categories | AS | | `Category[]` (ordenado por nome, não paginado) |
| GET | /api/categories/{id} | AS | | `Category` |
| POST | /api/categories | A | `{ name, description? }` | 201 `Category` |
| PUT | /api/categories/{id} | A | `{ name, description? }` | `Category` |
| DELETE | /api/categories/{id} | A | | 204; 409 se houver produtos ativos nela |

### Produtos
| Método | Rota | Perfil | Corpo / Query | Resposta |
|---|---|---|---|---|
| GET | /api/products | AS | `?search=` (trecho do nome, sem diferenciar maiúsculas) `&categoryId=&page=&pageSize=` | `PagedResult<Product>` |
| GET | /api/products/{id} | AS | | `Product` |
| POST | /api/products | A | `{ name, description?, categoryId?, costPrice, salePrice, initialStock? }` | 201 `Product` |
| PUT | /api/products/{id} | A | `{ name, description?, categoryId?, costPrice, salePrice }` | `Product` |
| DELETE | /api/products/{id} | A | | 204 (exclusão lógica) |

Estoque **não** é alterado pelo PUT — só por vendas, cancelamentos e reposição.

### Clientes
| Método | Rota | Perfil | Corpo / Query | Resposta |
|---|---|---|---|---|
| GET | /api/customers | AS | `?search=` (nome, documento, e-mail) `&page=&pageSize=` | `PagedResult<Customer>` |
| GET | /api/customers/{id} | AS | | `CustomerDetail` |
| GET | /api/customers/{id}/sales | AS | `?page=&pageSize=` | `PagedResult<Sale>` (histórico de compras) |
| POST | /api/customers | AS | `{ name, document?, email?, phone? }` | 201 `Customer`; 409 documento duplicado |
| PUT | /api/customers/{id} | AS | `{ name, document?, email?, phone? }` | `Customer` |
| DELETE | /api/customers/{id} | A | | 204 (exclusão lógica) |

### Vendas
| Método | Rota | Perfil | Corpo / Query | Resposta |
|---|---|---|---|---|
| POST | /api/sales | AS | `{ customerId?: number, items: [{ productId, quantity }] }` | 201 `Sale` |
| GET | /api/sales | AS | `?from=&to=&status=&customerId=&page=&pageSize=` | `PagedResult<Sale>` (mais recentes primeiro) |
| GET | /api/sales/{id} | AS | | `Sale` |
| POST | /api/sales/{id}/cancel | A | `{ reason }` | `Sale` (status `Cancelled`, estoque devolvido) |

### Estoque
| Método | Rota | Perfil | Corpo / Query | Resposta |
|---|---|---|---|---|
| POST | /api/stock/replenish | A | `{ productId, quantity, reason? }` | `StockMovement` |
| GET | /api/stock/movements | A | `?productId=&type=&from=&to=&page=&pageSize=` | `PagedResult<StockMovement>` |

### Relatórios (vendas canceladas não entram nos totais)
| Método | Rota | Perfil | Query | Resposta |
|---|---|---|---|---|
| GET | /api/reports/financial | A | `?from=&to=` | `FinancialReport` |
| GET | /api/reports/sales-by-period | A | `?from=&to=&groupBy=day\|month` (padrão day; sem datas = últimos 30 dias) | `SalesByPeriod[]` (ordem cronológica, inclui períodos sem venda com zeros) |
| GET | /api/reports/top-products | A | `?from=&to=&limit=10` | `TopProduct[]` |

### Auditoria
| Método | Rota | Perfil | Query | Resposta |
|---|---|---|---|---|
| GET | /api/audit | A | `?entity=&userId=&from=&to=&page=&pageSize=` | `PagedResult<AuditLog>` |

## Usuários de desenvolvimento

| Perfil | E-mail | Senha |
|---|---|---|
| Admin | admin@salesflow.local | Admin@123 |
| Seller | vendedor@salesflow.local | Vendedor@123 |
