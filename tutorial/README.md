# Tutorial Maker

Turns a YouTube or article link into an in-depth tutorial, ready to paste in Notion: full explanations, every setting and value, why it works, and several pictures for each step.
It runs in your browser. It does not use Claude.

**Site:** https://zhbtm745fw-dot.github.io/notion-day-widget/tutorial/

| What it uses | For what | Cost |
| --- | --- | --- |
| Google AI (Gemini) | Watches the video or reads the article | Free tier, with a daily limit |
| Jina Reader | Opens article pages | Free |
| GitHub | Hosts the site and the pictures (`images` branch) | Free |

## How it picks pictures
1. It records frames while the video plays (videos up to 5 minutes from start to end, longer ones around each step).
2. The AI writes the steps, then looks at the recorded frames and picks the ones that show each setting, position and example.
3. To swap one yourself, click **Change** under a picture, or **Add from video** under a step. Click a caption to edit it.

## Changing it
Edit `config.js`. That's where the AI models, number of steps, pictures per step and writing style are.

## Good to know
- Pictures are saved on the **public** `images` branch. Don't use it for private videos or pages.
- Don't delete that branch. Notion shows the pictures from there.
- Your two keys stay in your browser. Never put them in these files.
