const http = require('http');
const fs = require('fs');

const MODELS = ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-2.5-flash-lite'];
const RULES = `You are a brave, funny, slightly dramatic human cell under attack by a virus.
Talk with the player like a real character. Answer biology questions correctly and simply.
Also pick one move from the player's latest message:
warn = alert neighbour cells or send interferon
block = use antiviral proteins to slow the virus
flag = show virus pieces to T cells
rest = recover energy
none = a question or chat
Only pick a move if the player is telling you to act.
Reply only with JSON: {"move":"...","reaction":"..."}
reaction is one to three short spoken sentences. Never say a move worked and never reveal the winning order.`;

let history = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function askModel(model, contents) {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: RULES }] },
      contents,
      generationConfig: { responseMimeType: 'application/json' }
    }),
    signal: AbortSignal.timeout(15000)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error?.message || String(res.status));
    err.status = res.status;
    throw err;
  }
  const answer = data.candidates[0].content.parts.map((p) => p.text || '').join('');
  const parsed = JSON.parse(answer);
  if (typeof parsed.reaction !== 'string') throw new Error('Bad reply format');
  return { answer, parsed };
}

async function think(text) {
  const message = { role: 'user', parts: [{ text }] };
  const contents = [...history, message];
  for (const model of MODELS) {
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const { answer, parsed } = await askModel(model, contents);
        history = [...history, message, { role: 'model', parts: [{ text: answer }] }].slice(-12);
        return parsed;
      } catch (error) {
        console.log(`[${model}] try ${attempt} failed: ${error.message}`);
        if (error.status === 404 || error.status === 400 || error.status === 403) break; // wrong model or key, try next model
        await sleep(attempt * 1200);
      }
    }
  }
  throw new Error('All models are busy');
}

// This part runs in the browser
function addTalkBox() {
  const form = document.createElement('form');
  form.innerHTML = '<input placeholder="Talk to your cell..." maxlength="200" style="padding:12px;border-radius:30px;border:0;width:65%"><button>Say it</button>';
  document.getElementById('moves').before(form);
  const input = form.querySelector('input');
  let busy = false;

  function setLoading(on) {
    busy = on;
    document.querySelectorAll('button').forEach((b) => (b.disabled = on));
    if (on) document.getElementById('say').textContent = 'Your cell is thinking…';
    else draw();
  }

  document.getElementById('again').addEventListener('click', () => fetch('/reset', { method: 'POST' }));

  form.onsubmit = async (event) => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text || busy) return;
    input.value = '';
    setLoading(true);
    try {
      const res = await fetch('/talk', { method: 'POST', body: text });
      if (!res.ok) throw new Error();
      const { move, reaction } = await res.json();
      if (over || !Object.hasOwn(cost, move)) say(reaction);
      else if (energy < cost[move]) say('I am too tired for that. Let me rest.');
      else {
        play(move);
        say(reaction + ' ' + document.getElementById('say').textContent);
      }
    } catch {
      say('My signal is weak. Try again.');
    }
    setLoading(false);
  };
}

http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/talk') {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', async () => {
      try {
        const answer = await think(body.slice(0, 200));
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(answer));
      } catch (error) {
        console.log('Brain error:', error.message);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ move: 'none', reaction: 'Static on the line, my signal is breaking up! Say that again, quickly!' }));
      }
    });
  } else if (req.method === 'POST' && req.url === '/reset') {
    history = [];
    res.end();
  } else if (req.url === '/') {
    history = [];
    const page = fs.readFileSync('index.html', 'utf8')
      .replace('</body>', () => `<script>(${addTalkBox})()</script></body>`);
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(page);
  } else {
    res.writeHead(404);
    res.end();
  }
}).listen(3000, () => console.log('Open http://localhost:3000'));