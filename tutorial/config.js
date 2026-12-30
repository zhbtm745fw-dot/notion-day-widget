// SETTINGS YOU CAN EDIT. Change a value, click "Commit changes" on GitHub, wait a minute, refresh the site.
window.CONFIG = {
  // Free Google AI models, tried from top to bottom. If one is busy, used up for the day,
  // or retired by Google, the next one is used. If all are gone, the site looks up a new one by itself.
  models: ["gemini-3.8-flash", "gemini-3.6-flash", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"],

  // Where the pictures are saved, so Notion can show them
  owner: "zhbtm745fw-dot",
  repo: "notion-day-widget",
  branch: "images",

  // Most steps in one set of instructions
  maxSteps: 15,

  // How the instructions should be written
  style: "Use short, plain sentences. Start each step with an action. Name the exact button, menu, key or value.",

  // Picture quality, 0.5 (small) to 0.95 (sharp)
  quality: 0.95
};
