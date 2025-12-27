import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Bot, ExternalLink, MessageSquare, Send, SkipForward, X } from "lucide-react";
import Quiz from "./Quiz";
import { askAssistant } from "../utils/chatApi";

const TYPING_INTERVAL = 20;
const TYPING_STEPS = 100;

const WELCOME_MESSAGE = {
  id: 0,
  role: "assistant",
  text: "Hello! I'm your NASA AI Assistant. Ask me anything about space, NASA missions, or this website! 🚀",
  suggestions: [
    "Show me today's astronomy picture",
    "Any asteroids near Earth today?",
    "Show me Mars rover photos",
  ],
  isLocal: true,
};

const Chatbot = () => {
  const [query, setQuery] = useState("");
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [quizOpen, setQuizOpen] = useState(false);
  const [typing, setTyping] = useState(null);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);
  const nextId = useRef(1);

  const isBusy = loading || Boolean(typing);
  const typingId = typing?.id;
  const typingLength = typing?.text.length;

  // Typing effect for responses
  useEffect(() => {
    if (typingId === undefined) return undefined;

    const step = Math.max(1, Math.ceil(typingLength / TYPING_STEPS));
    const interval = setInterval(() => {
      setTyping((current) => {
        if (!current || current.shown + step >= current.text.length) return null;
        return { ...current, shown: current.shown + step };
      });
    }, TYPING_INTERVAL);

    return () => clearInterval(interval);
  }, [typingId, typingLength]);

  // Keep the latest message in view
  useEffect(() => {
    const element = scrollRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [messages, typing, loading, isOpen]);

  // Focus the input on devices that have a physical keyboard
  useEffect(() => {
    if (isOpen && window.matchMedia("(hover: hover)").matches) inputRef.current?.focus();
  }, [isOpen]);

  const addMessage = (message) => {
    const id = nextId.current++;
    setMessages((current) => [...current, { ...message, id }]);
    return id;
  };

  const handleAsk = async (question) => {
    const text = question.trim();
    if (!text || isBusy) return;

    const history = [...messages, { role: "user", text }]
      .filter((message) => !message.isLocal)
      .map(({ role, text: content }) => ({ role, text: content }));

    addMessage({ role: "user", text });
    setQuery("");
    setLoading(true);

    let reply;
    try {
      const data = await askAssistant(history);
      reply = {
        text: data.answer,
        cards: data.cards,
        link: data.link,
        suggestions: data.suggestions,
        isLocal: data.failed,
      };
    } catch (error) {
      console.error("Chat Error:", error);
      reply = {
        text: "I couldn't reach the assistant. Check your connection and try again.",
        suggestions: [text],
        isLocal: true,
      };
    }

    const id = addMessage({ role: "assistant", ...reply });
    setTyping({ id, text: reply.text, shown: 0 });
    setLoading(false);
  };

  const openQuiz = () => {
    setQuizOpen(true);
    // The quiz and the chat do not fit side by side on small screens
    if (window.innerWidth < 768) setIsOpen(false);
  };

  const openChat = () => {
    setIsOpen(true);
    if (window.innerWidth < 768) setQuizOpen(false);
  };

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {!isOpen && !quizOpen && (
        <motion.button
          onClick={openChat}
          className="bg-gradient-to-br from-blue-600 to-indigo-700 text-white p-4 rounded-full shadow-lg shadow-blue-900/50 flex items-center"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
          aria-label="Open chat"
        >
          <MessageSquare size={24} />
        </motion.button>
      )}

      {isOpen && (
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          aria-label="NASA Bot"
          className="[color-scheme:dark] fixed inset-x-2 bottom-2 h-[75vh] sm:left-auto sm:right-4 sm:bottom-4 sm:w-96 sm:h-[34rem] max-h-[calc(100vh-5rem)] supports-[height:100dvh]:max-h-[calc(100dvh-5rem)] flex flex-col overflow-hidden rounded-2xl border border-blue-500/30 bg-gray-900 text-white text-left shadow-2xl shadow-black/60"
        >
          <header className="flex items-center justify-between gap-3 bg-gradient-to-r from-blue-900 to-indigo-900 px-4 py-3">
            <h3 className="flex items-center gap-2 text-lg font-bold">
              <Bot className="w-5 h-5 text-blue-300" /> NASA Bot
            </h3>
            <div className="flex items-center gap-2">
              <button
                onClick={openQuiz}
                className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium hover:bg-white/20 transition-colors"
              >
                📝 Space Quiz
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="rounded-full p-1.5 text-gray-300 hover:bg-white/10 hover:text-white transition-colors"
                aria-label="Close chat"
              >
                <X size={20} />
              </button>
            </div>
          </header>

          <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 space-y-3" aria-live="polite">
            {messages.map((message, index) => (
              <Message
                key={message.id}
                message={message}
                shownText={typing?.id === message.id ? message.text.slice(0, typing.shown) : message.text}
                isTyping={typing?.id === message.id}
                showSuggestions={index === messages.length - 1 && !isBusy}
                onSuggestion={handleAsk}
              />
            ))}
            {loading && (
              <div className="flex w-fit gap-1.5 rounded-2xl rounded-bl-sm bg-gray-800 px-4 py-4" role="status" aria-label="Thinking">
                {[0, 150, 300].map((delay) => (
                  <span
                    key={delay}
                    className="h-2 w-2 rounded-full bg-blue-400 animate-bounce"
                    style={{ animationDelay: `${delay}ms` }}
                  />
                ))}
              </div>
            )}
          </div>

          {typing && (
            <button
              onClick={() => setTyping(null)}
              className="mx-3 mb-2 flex items-center gap-1 self-end text-xs text-blue-300 hover:text-white"
            >
              <SkipForward size={14} /> Skip typing
            </button>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAsk(query);
            }}
            className="flex items-center gap-2 border-t border-blue-500/20 p-3"
          >
            <input
              ref={inputRef}
              type="text"
              dir="auto"
              maxLength={1000}
              className="min-w-0 flex-1 rounded-full border border-blue-500/30 bg-black/30 px-4 py-2.5 text-base sm:text-sm placeholder:text-gray-400 focus:border-blue-400 focus:outline-none"
              placeholder="Ask about space or NASA..."
              aria-label="Your question"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button
              type="submit"
              disabled={!query.trim() || isBusy}
              className="shrink-0 rounded-full bg-blue-600 p-3 hover:bg-blue-500 transition-colors disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Send"
            >
              <Send size={18} />
            </button>
          </form>
        </motion.section>
      )}

      {quizOpen && <Quiz onClose={() => setQuizOpen(false)} onOpenChat={openChat} isChatOpen={isOpen} />}
    </div>
  );
};

const Message = ({ message, shownText, isTyping, showSuggestions, onSuggestion }) => {
  if (message.role === "user") {
    return (
      <p dir="auto" className="ml-auto w-fit max-w-[85%] break-words rounded-2xl rounded-br-sm bg-blue-600 px-4 py-2.5 text-sm">
        {message.text}
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <div className="w-fit max-w-[90%] space-y-3 rounded-2xl rounded-bl-sm bg-gray-800 px-4 py-2.5 text-sm">
        <p dir="auto" className="whitespace-pre-wrap break-words leading-6">{shownText}</p>

        {!isTyping && message.cards?.length > 0 && (
          <div className={`grid gap-2 ${message.cards.length > 1 && message.cards[0].image ? "grid-cols-2" : ""}`}>
            {message.cards.map((card) => (
              <div key={card.image || card.title} className="overflow-hidden rounded-lg bg-gray-900/70">
                {card.image && (
                  <img src={card.image} alt={card.title} loading="lazy" className="aspect-[4/3] w-full bg-black object-cover" />
                )}
                <div className="p-2">
                  <p className="text-xs font-semibold line-clamp-2">{card.title}</p>
                  {card.subtitle && <p className="mt-0.5 text-xs text-gray-400">{card.subtitle}</p>}
                </div>
              </div>
            ))}
          </div>
        )}

        {!isTyping && message.link && (
          <Link to={message.link} className="inline-flex items-center gap-1 text-xs font-medium text-blue-300 hover:text-white">
            See more <ExternalLink size={12} />
          </Link>
        )}
      </div>

      {showSuggestions && message.suggestions?.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {message.suggestions.map((suggestion) => (
            <button
              key={suggestion}
              dir="auto"
              onClick={() => onSuggestion(suggestion)}
              className="rounded-full border border-blue-500/40 px-3 py-1.5 text-left text-xs text-blue-200 hover:bg-blue-600/30 transition-colors"
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default Chatbot;
