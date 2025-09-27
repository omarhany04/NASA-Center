const { handleChatRequest } = require("./_lib/chat");

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  try {
    return res.status(200).json(await handleChatRequest(req.body));
  } catch (error) {
    if (!error.statusCode) console.error("Chat Error:", error);
    return res.status(error.statusCode || 500).json({
      error: error.statusCode ? error.message : "The assistant is unavailable right now. Please try again.",
    });
  }
};
