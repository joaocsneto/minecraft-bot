/**
 * Bot Minecraft - Mantém Servidor Ativo
 * Servidor: dandam.aternos.me:38654
 * Bot: Enderman
 */

const mineflayer = require('mineflayer');
const { pathfinder, Movements, goals } = require('mineflayer-pathfinder');
const http = require('http');

// ============================================
//  CONFIGURAÇÕES
// ============================================
const CONFIG = {
  host: 'dandam.aternos.me',
  port: 38654,
  username: 'Enderman',
  version: false,
  auth: 'offline',
  reconnectDelay: 5000,
};

// Coordenadas onde o bot deve ficar
const DESTINO = { x: -52, y: 89, z: 49 };

// Intervalo para verificar e retornar à posição (a cada 20 segundos)
const VERIFICAR_POSICAO_INTERVAL = 20000;

// Intervalo para enviar mensagens no chat (a cada 3 minutos)
const MENSAGEM_INTERVAL = 180000;

// Intervalo para o passeio aleatório (a cada 2 minutos)
const PASSEIO_INTERVAL = 120000;

// Raio máximo do passeio em blocos a partir do destino
const PASSEIO_RAIO = 1;

// Mensagens gerais (sem citar ninguém)
const MENSAGENS = [
  'Boa sorte a todos!',
  'Servidor ativo!',
  'Tudo tranquilo por aqui.',
  'Ola a todos!',
  'Bom jogo!',
  'Que tal explorar um pouco?',
  'Aproveitem o servidor!',
  'Alguem precisando de ajuda?',
  'Servidor no ar!',
  'Bom dia a todos!',
  'Que a aventura comece!',
  'Cuidado com os creepers!',
  'Alguem minerando hoje?',
  'Bora construir algo legal!',
];

// Mensagens que citam um jogador (use {player} como placeholder)
const MENSAGENS_JOGADOR = [
  '{player} arrasando por ai!',
  'Oi {player}, tudo bem?',
  '{player} e um dos melhores do servidor!',
  'Salve {player}!',
  '{player}, cuidado com os mobs!',
  'Boa {player}, continua assim!',
  '{player} ta on, bora jogar!',
  'Que legal ver voce aqui, {player}!',
  '{player}, nao esquece de dormir no jogo haha',
  'Respeitem {player}!',
];
// ============================================

// Servidor HTTP simples para manter o Replit acordado
const PORT = process.env.PORT || 3000;
http.createServer((req, res) => {
  res.writeHead(200);
  res.end('Bot Enderman está online!');
}).listen(PORT, () => {
  console.log(`[HTTP] Servidor de keep-alive rodando na porta ${PORT}`);
});

let bot;
let posTimer;
let msgTimer;
let passeioTimer;
let andando = false;
let reconnecting = false;

function criarBot() {
  console.log(`[BOT] Conectando em ${CONFIG.host}:${CONFIG.port} como "${CONFIG.username}"...`);

  bot = mineflayer.createBot({
    host: CONFIG.host,
    port: CONFIG.port,
    username: CONFIG.username,
    version: CONFIG.version || undefined,
    auth: CONFIG.auth,
  });

  bot.loadPlugin(pathfinder);

  bot.once('spawn', () => {
    reconnecting = false;
    console.log(`[BOT] ✅ Entrou no servidor!`);

    // Configura os movimentos padrão
    const movements = new Movements(bot);
    movements.allowFreeMotion = false;
    bot.pathfinder.setMovements(movements);

    // Vai para o destino logo ao entrar
    irParaDestino();

    // Verifica a posição periodicamente e retorna se saiu do lugar
    posTimer = setInterval(() => {
      verificarPosicao();
    }, VERIFICAR_POSICAO_INTERVAL);

    // Envia mensagens aleatórias no chat
    msgTimer = setInterval(() => {
      // Pega jogadores online excluindo o próprio bot
      const jogadores = Object.keys(bot.players).filter(n => n !== bot.username);

      let msg;
      // 50% de chance de citar um jogador (se tiver alguém online)
      if (jogadores.length > 0 && Math.random() < 0.5) {
        const jogador = jogadores[Math.floor(Math.random() * jogadores.length)];
        const template = MENSAGENS_JOGADOR[Math.floor(Math.random() * MENSAGENS_JOGADOR.length)];
        msg = template.replace('{player}', jogador);
      } else {
        msg = MENSAGENS[Math.floor(Math.random() * MENSAGENS.length)];
      }

      bot.chat(msg);
      console.log(`[CHAT] Bot enviou: ${msg}`);
    }, MENSAGEM_INTERVAL);

    // Passeio aleatório periódico
    passeioTimer = setInterval(() => {
      passeioAleatorio();
    }, PASSEIO_INTERVAL);
  });

  bot.on('chat', (username, message) => {
    if (username === bot.username) return;
    console.log(`[CHAT] <${username}> ${message}`);

    const cmd = message.trim().toLowerCase();
    if (cmd === '!ping') {
      bot.chat('Pong! Estou vivo e funcionando.');
    } else if (cmd === '!pos') {
      const pos = bot.entity.position;
      bot.chat(`Posicao: X=${Math.floor(pos.x)}, Y=${Math.floor(pos.y)}, Z=${Math.floor(pos.z)}`);
    } else if (cmd === '!vida') {
      bot.chat(`Vida: ${bot.health.toFixed(1)} | Fome: ${bot.food}`);
    } else if (cmd === '!voltar') {
      bot.chat('Voltando para minha posicao!');
      andando = false;
      irParaDestino();
    } else if (cmd === '!passear') {
      bot.chat('Indo dar uma volta!');
      passeioAleatorio();
    }
  });

  bot.on('health', () => {
    if (bot.health <= 0) {
      console.log('[BOT] Morreu! Tentando renascer...');
      bot.respawn();
    }
  });

  bot.on('respawn', () => {
    console.log('[BOT] Renasceu! Indo para o destino...');
    setTimeout(irParaDestino, 3000);
  });

  bot.on('kicked', (reason) => {
    console.log(`[BOT] ⚠️ Kickado. Motivo: ${reason}`);
    pararTimer();
    agendarReconexao();
  });

  bot.on('error', (err) => {
    console.error(`[BOT] ❌ Erro: ${err.message}`);
    pararTimer();
    agendarReconexao();
  });

  bot.on('end', (reason) => {
    console.log(`[BOT] Conexão encerrada. Motivo: ${reason}`);
    pararTimer();
    agendarReconexao();
  });
}

function irParaDestino() {
  try {
    const goal = new goals.GoalBlock(DESTINO.x, DESTINO.y, DESTINO.z);
    bot.pathfinder.setGoal(goal);
    console.log(`[NAV] Indo para X=${DESTINO.x}, Y=${DESTINO.y}, Z=${DESTINO.z}...`);

    bot.once('goal_reached', () => {
      console.log(`[NAV] ✅ Chegou ao destino! X=${DESTINO.x}, Y=${DESTINO.y}, Z=${DESTINO.z}`);
      // Pequeno salto anti-AFK ao chegar
      antiAfkLeve();
    });
  } catch (e) {
    console.error(`[NAV] Erro ao navegar: ${e.message}`);
  }
}

function verificarPosicao() {
  if (andando) return; // está passeando, não interrompe
  try {
    const pos = bot.entity.position;
    const dx = Math.abs(pos.x - DESTINO.x);
    const dz = Math.abs(pos.z - DESTINO.z);
    const dy = Math.abs(pos.y - DESTINO.y);

    // Se saiu mais de 3 blocos do destino, volta
    if (dx > 3 || dy > 3 || dz > 3) {
      console.log(`[NAV] Saiu do lugar (${Math.floor(pos.x)}, ${Math.floor(pos.y)}, ${Math.floor(pos.z)}), voltando...`);
      irParaDestino();
    } else {
      antiAfkLeve();
    }
  } catch (e) {}
}

function passeioAleatorio() {
  if (andando) return;
  try {
    andando = true;
    const offsetX = Math.floor(Math.random() * (PASSEIO_RAIO * 2 + 1)) - PASSEIO_RAIO;
    const offsetZ = Math.floor(Math.random() * (PASSEIO_RAIO * 2 + 1)) - PASSEIO_RAIO;
    const alvo = {
      x: DESTINO.x + offsetX,
      y: DESTINO.y,
      z: DESTINO.z + offsetZ,
    };

    console.log(`[PASSEIO] Indo passear em X=${alvo.x}, Y=${alvo.y}, Z=${alvo.z}...`);
    const goal = new goals.GoalBlock(alvo.x, alvo.y, alvo.z);
    bot.pathfinder.setGoal(goal);

    bot.once('goal_reached', () => {
      console.log(`[PASSEIO] Chegou ao ponto do passeio! Voltando para casa...`);
      andando = false;
      irParaDestino();
    });
  } catch (e) {
    andando = false;
    console.error(`[PASSEIO] Erro: ${e.message}`);
  }
}

// Movimento mínimo para não ser kickado por AFK (apenas pulo ou giro de câmera)
function antiAfkLeve() {
  try {
    const acao = Math.random() < 0.5 ? 'pulo' : 'olhar';
    if (acao === 'pulo') {
      bot.setControlState('jump', true);
      setTimeout(() => bot.setControlState('jump', false), 400);
    } else {
      const novoYaw = bot.entity.yaw + (Math.random() * 0.4 - 0.2);
      bot.look(novoYaw, bot.entity.pitch, false);
    }
    console.log(`[AFK] Anti-AFK leve: ${acao}`);
  } catch (e) {}
}

function pararTimer() {
  if (posTimer) { clearInterval(posTimer); posTimer = null; }
  if (msgTimer) { clearInterval(msgTimer); msgTimer = null; }
  if (passeioTimer) { clearInterval(passeioTimer); passeioTimer = null; }
  andando = false;
}

function agendarReconexao() {
  if (reconnecting) return;
  reconnecting = true;
  console.log(`[BOT] Reconectando em ${CONFIG.reconnectDelay / 1000} segundos...`);
  setTimeout(criarBot, CONFIG.reconnectDelay);
}

criarBot();
