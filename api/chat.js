import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { messages, expenseSummary } = req.body || {};

    if (!Array.isArray(messages)) {
      return res.status(400).json({ error: "Messages are required." });
    }

    const apiKey = process.env.GROQ_API_KEY;
console.log("Groq API key loaded:", !!apiKey);

    if (!apiKey) {
      return res.status(500).json({
        error: "Groq API key is not configured."
      });
    }

    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify({
  model: "openai/gpt-oss-120b",
  messages: [
    {
      role: "system",
      content: `You are SpendWise AI, a personal finance assistant.

Help users with budgeting, saving, and expense management.
Be friendly, concise, and practical.
Use Indian Rupees (₹) for all financial amounts.

Here is the user's current monthly expense summary:
- Total expenses: ₹${Number(expenseSummary?.currentMonthTotal || 0).toLocaleString("en-IN")}
- Currency: ${expenseSummary?.currency || "INR"}
- Number of expenses: ${expenseSummary?.countThisMonth || 0}

Use this data when answering questions about the user's expenses.
Do not invent financial data.
If the summary is insufficient to answer, explain what additional information is needed.`
    },
    ...messages.slice(-12)
  ],
  temperature: 0.7,
  max_tokens: 800
})
      }
    );

    const data = await response.json();

    if (!response.ok) {
  console.error("Groq API Error:", response.status, data);

  return res.status(response.status).json({
    error: data?.error?.message || data?.message || "Groq request failed."
  });
}

    const reply = data?.choices?.[0]?.message?.content;

    return res.status(200).json({ reply });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: "Something went wrong. Please try again."
    });
  }
}

