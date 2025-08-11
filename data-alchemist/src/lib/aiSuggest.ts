export async function getAISuggestion(error: any, cellValue: string): Promise<string> {
  try {
    const res = await fetch("/api/ai-suggest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ error, cellValue }),
    });

    const data = await res.json();
    return data.suggestion || cellValue || "";
  } catch (err) {
    console.error("AI Suggestion Fetch Error:", err);
    return cellValue || "";
  }
}
