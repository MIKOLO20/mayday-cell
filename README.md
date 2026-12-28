# Mayday Cell

A voice-first game for the Twilio Voice AI Hackathon (Track 2: Voice-First NPC).

You talk to a brave, dramatic human cell that has just been infected by a virus. Warn its neighbours, block the virus and raise a flag for the T cells to win. The virus fights back, so no two games are the same.

## How it works

- `index.html` is the game screen and the fixed game rules.
- `server.js` connects the cell to a Gemini AI model, with retries and backup models. The AI only chats and picks a move. The game rules stay in code, so it can't decide who wins.
- `game.js` is a typing-only version of the game.

## Run it

1. Install Node.js 20 or newer.
2. Get a free Gemini API key from https://aistudio.google.com/apikey
3. Create a file named `.env` containing `GEMINI_API_KEY=your_key_here`
4. Run `node --env-file=.env server.js`
5. Open http://localhost:3000

## Status

The phone call, using Twilio Conversation Relay, is still being built.

## Licence

MIT