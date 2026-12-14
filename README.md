# Reservas de Salas de Estudo

Aplicação web para estudantes reservarem salas de estudo da universidade. Mostra que salas estão livres ao longo do dia, permite reservar até 2 horas seguidas e impede reservas sobrepostas. Os administradores gerem as salas e todas as reservas.

![Página inicial com a lista de salas](docs/salas.png)

## Funcionalidades

**Para estudantes**
- Criar conta e iniciar sessão
- Ver todas as salas com a capacidade, o equipamento e a ocupação do dia
- Filtrar salas pelo número de pessoas
- Reservar uma sala para hoje ou para os próximos 7 dias, entre as 08:00 e as 20:00, até 2 horas seguidas
- Consultar e cancelar as próprias reservas

**Para administradores**
- Adicionar, editar, desativar e reativar salas
- Ver todas as reservas, filtrar, procurar por estudante ou sala e cancelar reservas

![Página de reserva de uma sala](docs/reserva.png)

## Tecnologias

| Parte | Tecnologias |
| --- | --- |
| Frontend | React, React Router, Axios, Vite, CSS |
| Backend | Node.js, Express |
| Base de dados | MySQL (com o pacote `mysql2`) |
| Autenticação | JWT e bcrypt |

## Decisões técnicas

- **Palavras-passe encriptadas** com bcrypt. Nunca são guardadas em texto.
- **Autenticação com JWT.** As rotas protegidas exigem um token válido e as rotas de administração só aceitam administradores.
- **Queries parametrizadas** (`?`) em todo o SQL, para proteger contra SQL injection.
- **Sem reservas duplicadas.** A criação de uma reserva corre numa transação com `SELECT ... FOR UPDATE`. Se duas pessoas tentarem reservar a mesma sala ao mesmo tempo, só a primeira consegue.
- **Validações no servidor e na interface:** horário de funcionamento, duração máxima, datas permitidas e horários que já passaram.

## Acessibilidade e design

- Navegação completa por teclado, com o foco sempre visível e um link para saltar para o conteúdo
- Os horários ocupados distinguem-se por texto e por um padrão às riscas, e não só pela cor
- Botões com `aria-label` e `aria-pressed`, e mensagens anunciadas a leitores de ecrã com `aria-live`
- Alvos de toque com pelo menos 44 px e layout adaptado ao telemóvel
- Respeita a preferência do sistema por menos animações

## Como correr no teu computador

### Requisitos
- [Node.js](https://nodejs.org) 22 ou mais recente
- [MySQL](https://dev.mysql.com/downloads/mysql/) 8.4

### 1. Base de dados
No MySQL Workbench (ou noutro cliente MySQL), corre o ficheiro `server/database.sql`. Cria a base de dados `reservas`, as tabelas e quatro salas de exemplo.

### 2. Servidor
```bash
cd server
npm install
cp .env.example .env
```
Abre o `.env` e preenche a palavra-passe do MySQL. Para a `JWT_SECRET`, gera uma chave com:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
Depois arranca o servidor:
```bash
npm run dev
```
O servidor fica em `http://localhost:4000`.

### 3. Frontend
Noutro terminal:
```bash
cd client
npm install
npm run dev
```
Abre `http://localhost:5173`.

### 4. Conta de administrador
Cria uma conta na app e depois, no MySQL:
```sql
UPDATE reservas.users SET role = 'admin' WHERE email = 'o-teu-email@exemplo.pt';
```
Sai e volta a entrar para veres o menu **Administração**.

## API

| Método | Rota | Descrição | Acesso |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Criar conta | Público |
| POST | `/api/auth/login` | Iniciar sessão | Público |
| GET | `/api/auth/me` | Utilizador com sessão iniciada | Com sessão |
| GET | `/api/rooms` | Salas ativas | Público |
| GET | `/api/rooms/:id/bookings?date=` | Horários ocupados de uma sala num dia | Público |
| POST | `/api/bookings` | Fazer uma reserva | Com sessão |
| GET | `/api/bookings/me` | As minhas reservas | Com sessão |
| PATCH | `/api/bookings/:id/cancel` | Cancelar uma reserva | Dono ou admin |
| GET | `/api/rooms/all` | Todas as salas | Admin |
| POST | `/api/rooms` | Criar sala | Admin |
| PUT | `/api/rooms/:id` | Editar ou desativar sala | Admin |
| GET | `/api/bookings` | Todas as reservas | Admin |

## Próximos passos

- Encontrar uma sala livre na hora seguinte com um só clique
- Check-in com código QR na porta da sala, que liberta reservas sem comparência
- Exportar reservas para o calendário (ficheiro `.ics`)
- Estatísticas de ocupação no painel de administração
- Testes automáticos com Vitest e Supertest
