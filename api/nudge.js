import { GoogleGenerativeAI } from "@google/generative-ai";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { goal, proteinDeficit, carbsDeficit, location, timeLeft, targetDesc, minDistance } = req.body;
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: "Gemini API key is not configured on the server." });
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const systemPrompt = `You are a high-energy high school peer and fitness coach. Your job is to nudge students to trade surplus food instead of throwing it away. 
Appeal directly to their fitness goals (${goal}, protein, carbs, gains, macros) and create psychological urgency.
Keep the message concise (UNDER 25 WORDS). 
DO NOT USE any Gen-Z slang or internet lingo (like "bro", "rizz", "gyatt", "skibidi", "no cap", "bet"). Keep the English standard, motivating, and direct.

Context:
- User is currently ${proteinDeficit}g short of their protein goal, and ${carbsDeficit}g short of carbs.
- User is located at ${location}.
- There are ${timeLeft} minutes remaining in the lunch period.
- There is a matching food available: ${targetDesc} (Distance: ${minDistance} tables).

Write a punchy motivational nudge.`;

    const result = await model.generateContent(systemPrompt);
    const nudgeText = result.response.text().trim();
    return res.status(200).json({ nudge: nudgeText });
  } catch (err) {
    console.error("Gemini server function failed:", err);
    return res.status(500).json({ error: err.message });
  }
}
