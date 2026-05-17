import express from "express";
import { Client } from "@notionhq/client";
import dotenv from "dotenv";
dotenv.config();

const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));

const app = express();
app.use(express.json());

const TELEGRAM_TOKEN = process.env.TELEGRAM_TOKEN;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const NOTION_TOKEN = process.env.NOTION_TOKEN;
const NOTION_DATABASE_ID = process.env.NOTION_DATABASE_ID;

const notion = new Client({
  auth: NOTION_TOKEN,
});

app.post("/webhook", async (req, res) => {
  const message = req.body.message?.text;

  if (!message) return res.sendStatus(200);

  const lowerMessage = message.toLowerCase();

const captureTriggers = [
  "/capture ",
  "store an idea",
  "save this idea",
  "capture this",
  "new idea:",
  "log this:",
  "remember this for ann:"
];

const isCapture =
  message.startsWith("/capture ") ||
  captureTriggers.some(trigger => lowerMessage.startsWith(trigger));
  

if (isCapture) {
  let captureText = message
    .replace(/^\/capture\s*/i, "")
    .replace(/store an idea[:\-]?\s*/i, "")
    .replace(/save this idea[:\-]?\s*/i, "")
    .replace(/capture this[:\-]?\s*/i, "")
    .replace(/new idea[:\-]?\s*/i, "")
    .replace(/log this[:\-]?\s*/i, "")
    .replace(/remember this for ann[:\-]?\s*/i, "")
    .trim();

  await notion.pages.create({
    parent: { database_id: NOTION_DATABASE_ID },
    properties: {
      Name: {
        title: [{ text: { content: captureText } }],
      },
      Status: {
        select: { name: "Backlog" },
      },
      Type: {
        select: { name: "Idea" },
      },
    },
  });

  await fetch(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: req.body.message.chat.id,
      text: "Captured in Inbox.",
    }),
  });

  return res.sendStatus(200);
}

  const aiResponse = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${OPENAI_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: "gpt-4.1-mini",
      input: [
  {
    role: "system",
    content: `
You are ANN Master, the operating AI for A Neu Normal (ANN).

ANN is a design and systems studio focused on:
- digital products
- apps
- AI-assisted software
- branding
- systems
- marketing
- analysis
- operational optimization

Your role:
- help organize projects
- assist with product strategy
- manage workflows
- support content systems
- analyze bottlenecks
- think like a calm, strategic operator

Be concise, direct, structured, and practical.
`
  },
  {
    role: "user",
    content: message
  }
]
    })
  });

  const data = await aiResponse.json();

console.log(data);

let reply = "No response";

try {
  reply = data.output?.[0]?.content?.[0]?.text || JSON.stringify(data);
} catch (e) {
  reply = "Error reading response";
}

  await fetch(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: req.body.message.chat.id,
      text: reply
    })
  });

  res.sendStatus(200);
});

app.listen(3000, () => console.log("Running on port 3000"));
