# Tutorial Maker

Turns a YouTube or article link into step-by-step instructions with pictures, ready to paste in Notion.
It runs in your browser. It does not use Claude.

**Site:** https://zhbtm745fw-dot.github.io/notion-day-widget/tutorial/

| What it uses | For what | Cost |
| --- | --- | --- |
| Google AI (Gemini) | Watches the video or reads the article | Free tier, with a daily limit |
| Jina Reader | Opens article pages | Free |
| GitHub | Hosts the site and the pictures (`images` branch) | Free |

## Changing it
Edit `config.js`. That's where the AI models, number of steps and writing style are.

## Good to know
- Pictures are saved on the **public** `images` branch. Don't use it for private videos or pages.
- Don't delete that branch. Notion shows the pictures from there.
- Your two keys stay in your browser. Never put them in these files.
