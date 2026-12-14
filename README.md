# Reservas de Salas de Estudo

App para reservar salas de estudo na universidade. Fiz este projeto porque encontrar uma sala livre para estudar em grupo é sempre complicado, e queria uma forma simples de ver o que está livre e reservar.

![Lista de salas](docs/salas.png)

## O que faz

Cada estudante cria uma conta e pode ver as salas disponíveis, com a capacidade, o equipamento e as horas ocupadas nesse dia. Pode reservar uma sala para hoje ou para os próximos 7 dias, entre as 8h e as 20h, até 2 horas seguidas. Também pode ver e cancelar as suas reservas.

Os administradores podem adicionar, editar e desativar salas, e ver ou cancelar as reservas de todos os estudantes.

![Reserva de uma sala](docs/reserva.png)

## Tecnologias

O frontend é feito em React, com React Router e Vite. O backend é em Node.js com Express, e os dados ficam numa base de dados MySQL. O login usa JWT e as palavras-passe são guardadas encriptadas com bcrypt.

Para evitar que duas pessoas reservem a mesma sala ao mesmo tempo, a reserva é feita dentro de uma transação no MySQL. Também tive cuidado com a acessibilidade: a app funciona só com o teclado e os horários ocupados não se distinguem apenas pela cor.

## Como correr

É preciso ter o Node.js e o MySQL instalados.

Primeiro, corre o ficheiro `server/database.sql` no MySQL para criar a base de dados e algumas salas de exemplo.

Depois, configura e arranca o servidor:

```bash
cd server
npm install
cp .env.example .env
npm run dev
```

No ficheiro `.env` é preciso pôr a palavra-passe do MySQL e uma chave para a `JWT_SECRET`.

Por fim, noutro terminal, arranca o frontend:

```bash
cd client
npm install
npm run dev
```

A app abre em http://localhost:5173.

Para ter acesso à área de administração, basta criar uma conta e mudar o `role` para `admin` na tabela `users`.

## Ideias para o futuro

Gostava de acrescentar um botão para encontrar logo uma sala livre na hora seguinte, check-in com código QR na porta da sala, estatísticas de ocupação para os administradores e testes automáticos.
