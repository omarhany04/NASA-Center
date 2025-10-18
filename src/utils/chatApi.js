export const askAssistant = async (messages) => {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages }),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.answer) {
    throw new Error(data?.error || "The assistant is unavailable right now. Please try again.");
  }
  return data;
};
