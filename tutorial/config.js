// SETTINGS YOU CAN EDIT. Change a value, click "Commit changes" on GitHub, wait a minute, refresh the site.
window.CONFIG = {
  // Free Google AI models, tried from top to bottom. If one is busy, used up for the day,
  // or retired by Google, the next one is used. If all are gone, the site looks up a new one by itself.
  models: ["gemini-3.8-flash", "gemini-3.6-flash", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"],

  // Where the pictures are saved, so Notion can show them
  owner: "zhbtm745fw-dot",
  repo: "notion-day-widget",
  branch: "images",

  // Most steps in one tutorial, and most pictures in one step
  maxSteps: 40,
  picturesPerStep: 6,

  // Videos up to this many seconds are recorded from start to end, so no shot is missed.
  // In longer ones, only the seconds around each step are recorded.
  watchAll: 300,

  // Keep sharing this tab after a guide is done, so your browser asks only once.
  // false: stop after every guide, and ask each time.
  keepSharing: true,

  // Extra wishes for how the steps are written
  style: "Use plain words and explain any term a beginner wouldn't know. Name the exact button, menu, key or value.",

  // Tall pictures (Shorts, phone screens) are put side by side. Colors behind and under them.
  // For Notion in light mode use "#ffffff" and "#37352f".
  pictureBackground: "#191919",
  pictureText: "#e6e6e4",

  // Picture quality, 0.5 (small) to 0.95 (sharp)
  quality: 0.95
};
