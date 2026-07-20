# chetGPT

Satirical ChatGPT parody that replies like your friend **Chet**, using their WhatsApp voice + GPT-4o-mini.

## Setup

1. Install deps (already done if you scaffolded here):

```bash
npm install
```

2. Add your OpenAI key:

```bash
cp .env.local.example .env.local
# edit .env.local and paste OPENAI_API_KEY
```

3. Run locally:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## WhatsApp export

1. Open the chat with Chet (or a group that includes him).
2. **Export chat → Without media**.
3. Save the `.txt` file.
4. Upload one or more `.txt` files in chetGPT and pick Chet's name exactly as it appears in the export(s). Multiple chats are merged into one brain. If his display name differs across chats, comma-separate aliases (e.g. `Chet, Chet W.`).

The parsed messages stay in `data/chet-brain.json` on your machine (gitignored). Don't commit real chats.

## How it works

1. Parse WhatsApp `.txt` and keep only Chet's lines.
2. On each message, retrieve similar Chet lines (cheap lexical match).
3. Ask **gpt-4o-mini** to reply in that style with those examples as few-shots.

No fine-tuning required.

## Privacy

Get Chet's okay before uploading. Keep exports and `data/` private.
