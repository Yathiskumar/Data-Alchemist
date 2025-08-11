import { NextResponse } from "next/server";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(req: Request) {
  const { error, cellValue } = await req.json();

  console.log("📥 API Received:", { error, cellValue });

  try {
    let prompt = `
You are a CSV data correction assistant.
Error Type: ${error.type}
Error Message: ${error.message}
Current Cell Value: ${cellValue || "(empty)"}.

Provide ONLY the corrected value. No explanations, no quotes, just the fixed value.
    `.trim();

    // Special handling for missing ClientID
    if (error.type === "MissingID" && error.column === "ClientID") {
      prompt = `
The ClientID is missing. Generate a unique placeholder ID in the format "CUST_XXXX"
where XXXX is a random 4-digit number. Do not include quotes or any other text.
      `.trim();
    }

    const response = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: "You are a helpful CSV data correction assistant." },
        { role: "user", content: prompt },
      ],
      max_tokens: 20,
      temperature: 0,
    });

    const suggestion = response.choices[0]?.message?.content?.trim();
    console.log("📤 AI Suggestion:", suggestion);

    return NextResponse.json({
      suggestion: suggestion || cellValue || "",
    });
  } catch (err) {
    console.error("❌ AI Suggestion Error:", err);
    return NextResponse.json({ suggestion: cellValue || "" });
  }
}
