const express = require('express');
const path = require('path');
const TelegramBot = require('node-telegram-bot-api');

// Variáveis de ambiente (configure no Railway)
const BOT_TOKEN = process.env.BOT_TOKEN;
const GAME_SHORT_NAME = process.env.GAME_SHORT_NAME || 'tigresortudo';
const PUBLIC_URL = process.env.PUBLIC_URL; // ex: https://seu-app.onrender.com

if (!BOT_TOKEN || !PUBLIC_URL) {
  console.error('Erro: defina BOT_TOKEN e PUBLIC_URL nas variáveis de ambiente.');
  process.exit(1);
}

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const bot = new TelegramBot(BOT_TOKEN, { polling: true });

// Comandos /start e /jogar para enviar o game
bot.onText(/\/(start|jogar)/, (msg) => {
  bot.sendGame(msg.chat.id, GAME_SHORT_NAME);
});

// Quando o usuário toca no game (mensagem com o botão "Play")
bot.on('callback_query', (query) => {
  if (!query.game_short_name) return;

  const chatId = query.message.chat.id;
  const messageId = query.message.message_id;
  const userId = query.from.id;

  // URL do jogo com os IDs na query string
  const url = `${PUBLIC_URL}/?user_id=${userId}&chat_id=${chatId}&message_id=${messageId}`;

  bot.answerCallbackQuery(query.id, { url });
});

// Endpoint para receber o score final do jogo
app.post('/score', async (req, res) => {
  try {
    const { user_id, chat_id, message_id, score } = req.body;

    if (
      typeof user_id !== 'number' ||
      typeof chat_id !== 'number' ||
      typeof message_id !== 'number' ||
      typeof score !== 'number'
    ) {
      return res.status(400).json({ ok: false, error: 'Parâmetros inválidos' });
    }

    await bot.setGameScore(user_id, score, {
      chat_id,
      message_id,
      force: true,              // sobrescreve score menor
      disable_edit_message: false
    });

    return res.json({ ok: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ ok: false, error: 'Erro interno' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log('Servidor Tigre Sortudo rodando na porta', PORT);
});
