# 🤖 Bot Minecraft - Mantém Servidor Ativo

Bot simples que fica conectado no servidor para impedir que ele feche por inatividade.

## ✅ Requisitos

- [Node.js](https://nodejs.org/) v18 ou superior instalado no seu computador

## 🚀 Como usar

### 1. Instale as dependências
```bash
cd minecraft-bot
npm install
```

### 2. Configure o bot

Abra o arquivo `bot.js` e edite o bloco `CONFIG` no topo:

```js
const CONFIG = {
  host: 'seu-servidor.com',   // ← IP ou domínio do servidor
  port: 25565,                // ← Porta (padrão é 25565)
  username: 'MeuBot',         // ← Nome do bot
  auth: 'offline',            // ← 'offline' ou 'microsoft'
};
```

**Servidor sem autenticação (cracked/pirata):**
- `auth: 'offline'`
- `username` pode ser qualquer nome

**Servidor com autenticação (conta original):**
- `auth: 'microsoft'`
- `username` deve ser o e-mail da conta Microsoft
- Na primeira vez, vai abrir um link no terminal para você fazer login

### 3. Inicie o bot
```bash
npm start
```

---

## 💬 Comandos no chat do jogo

| Comando  | O que faz                             |
|----------|---------------------------------------|
| `!ping`  | Bot responde "Pong!" confirmando vida |
| `!pos`   | Bot fala sua posição atual (X, Y, Z)  |
| `!vida`  | Bot mostra sua vida e fome            |

---

## ⚙️ Configurações extras

| Opção           | Padrão | Descrição                                 |
|-----------------|--------|-------------------------------------------|
| `afkInterval`   | 30000  | Intervalo em ms entre movimentos anti-AFK |
| `reconnectDelay`| 5000   | Tempo em ms para reconectar após cair     |
| `version`       | false  | Versão do Minecraft (ex: `'1.20.1'`)      |

---

## 📝 Dicas

- Deixe o terminal aberto para o bot continuar rodando.
- Para rodar em segundo plano (Linux/Mac): `nohup npm start &`
- Para rodar em segundo plano (Windows): use o [pm2](https://pm2.keymetrics.io/) — `npm install -g pm2 && pm2 start bot.js`
- Se o servidor pedir senha no login (plugin AuthMe, etc.), adicione no código: `bot.on('chat', ...)` e detecte a mensagem de login para digitar automaticamente.
