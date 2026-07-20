# chetGPT

Satirical ChatGPT parody that replies like your friend **Chet**, using their WhatsApp voice + GPT-4o-mini.

## Setup

1. Install deps:

```bash
npm install
```

2. Add your OpenAI key:

```bash
cp .env.local.example .env
# edit .env and paste OPENAI_API_KEY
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

Locally, parsed messages stay in `data/chet-brain.json` (gitignored). Don't commit real chats.

## How it works

1. Parse WhatsApp `.txt` and keep only Chet's lines.
2. On each message, retrieve similar Chet lines (cheap lexical match).
3. Ask **gpt-4o-mini** (OpenAI Responses API) to reply in that style with those examples as few-shots.

No fine-tuning required.

## Deploy to Vercel

Serverless functions have an ephemeral filesystem, so the brain is stored in **Vercel Blob** when `BLOB_READ_WRITE_TOKEN` is set.

1. Push this repo to GitHub and import it in [Vercel](https://vercel.com/new).
2. In the Vercel project:
   - **Storage → Create Blob store** and connect it to the project (sets `BLOB_READ_WRITE_TOKEN`).
   - **Settings → Environment Variables** add:
     - `OPENAI_API_KEY` (required)
     - `OPENAI_MODEL` (optional, default `gpt-4o-mini`)
     - `ADMIN_SECRET` (recommended on a public URL — gates upload / wipe)
3. Deploy. After the first deploy, open the site and **re-upload** the WhatsApp export(s) (local `data/` does not ship with the deploy).
4. Optional: enable [Deployment Protection](https://vercel.com/docs/security/deployment-protection) for an extra lock on the whole site.

OpenAI project tip: this app uses the **Responses** API. Ensure your API key’s project allows `gpt-4o-mini` for Responses (Chat Completions alone is not enough for restricted keys).

## Privacy

Get Chet's okay before uploading. Keep exports and `data/` private. Prefer `ADMIN_SECRET` + private Blob access on any shared URL.
