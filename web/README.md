# SalesFlow Web

Frontend do SalesFlow: React + Vite + TypeScript, React Router, TanStack Query, Tailwind CSS v4,
react-hook-form + zod, recharts e lucide-react. O contrato da API está em [`../docs/API.md`](../docs/API.md).

## Como rodar

```bash
npm install
npm run dev        # http://localhost:5173
```

Em dev, o Vite repassa `/api` para a API .NET (padrão `http://localhost:5290`), então não há CORS.
Para usar outra porta:

```bash
VITE_PROXY_TARGET=http://localhost:5299 npm run dev            # bash
$env:VITE_PROXY_TARGET='http://localhost:5299'; npm run dev    # PowerShell
```

Ou crie um `.env.local` a partir de `.env.example`.

| Variável | Uso |
|---|---|
| `VITE_API_URL` | URL base da API usada pelo navegador. Vazio = mesma origem (padrão). |
| `VITE_PROXY_TARGET` | Alvo do proxy `/api` do dev server. |

Outros scripts: `npm run build` (tsc + vite build), `npm run lint`, `npm run preview`.

Usuários de dev: `admin@salesflow.local / Admin@123` e `vendedor@salesflow.local / Vendedor@123`
(a tela de login mostra a dica só em modo dev).

## Estrutura

```
src/
  api/            Camada HTTP tipada: client.ts (fetch + token + ProblemDetails),
                  types.ts (tipos do contrato) e um módulo por recurso com
                  funções e query keys do TanStack Query
  auth/           Sessão (localStorage + expiresAt), AuthProvider, useAuth, guards de rota
  components/
    ui/           Componentes base: Button, Input/Select/Textarea/Field, Modal,
                  Table, Pagination, Badge, Alert, Card, SearchSelect, estados de loading/vazio/erro
    domain/       Componentes de negócio reutilizados: pickers, badges, CustomerFormModal, StatCard
    layout/       AppLayout (sidebar / menu mobile) e itens de navegação por perfil
    toast/        Notificações (ToastProvider + useToast)
  hooks/          Hooks de dados compartilhados (useCategories)
  lib/            Formatação pt-BR, datas (America/Boa_Vista), schemas zod, erros de formulário
  pages/          Uma pasta por tela (dashboard, products, categories, customers, sales, stock, audit, users)
  App.tsx         Rotas (públicas, logadas e só Admin)
  main.tsx        Providers (QueryClient, Toast, Auth)
```

### Convenções

- Dados do servidor ficam no TanStack Query; após mutações, as queries afetadas são invalidadas
  (ex.: uma venda invalida produtos, vendas, relatórios, clientes, estoque e auditoria).
- Formulários: campos são strings no `<input>`; o schema zod valida e converte para o tipo da API.
  Erros de validação da API (`errors` do ProblemDetails) aparecem no campo correspondente.
- Um 401 da API encerra a sessão e volta para o login.
