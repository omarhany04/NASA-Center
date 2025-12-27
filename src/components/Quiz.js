import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Check, MessageSquare, RotateCcw, Trophy, X } from "lucide-react";

const ANSWER_DELAY = 1250;

const QUIZ_QUESTIONS = [
  { question: "What is the largest planet in our solar system?", options: ["Earth", "Jupiter", "Mars", "Saturn"], answer: "Jupiter" },
  { question: "Which planet is known as the Red Planet?", options: ["Venus", "Mars", "Mercury", "Neptune"], answer: "Mars" },
  { question: "How many moons does Earth have?", options: ["1", "2", "5", "None"], answer: "1" },
  { question: "Which planet has the most moons?", options: ["Jupiter", "Saturn", "Uranus", "Neptune"], answer: "Saturn" },
  { question: "What is the name of NASA's most famous space telescope?", options: ["Kepler", "Chandra", "Hubble", "James Webb"], answer: "Hubble" },
];

const Quiz = ({ onClose, onOpenChat, isChatOpen }) => {
  const [step, setStep] = useState(0);
  const [score, setScore] = useState(0);
  const [selected, setSelected] = useState(null);

  const total = QUIZ_QUESTIONS.length;
  const isCompleted = step >= total;
  const current = QUIZ_QUESTIONS[step];
  const answered = selected === null ? step : step + 1;

  // Show the correct answer for a moment, then move on
  useEffect(() => {
    if (selected === null) return undefined;

    const timeout = setTimeout(() => {
      setSelected(null);
      setStep((prevStep) => prevStep + 1);
    }, ANSWER_DELAY);

    return () => clearTimeout(timeout);
  }, [selected]);

  const handleAnswer = (option) => {
    if (selected !== null) return;
    setSelected(option);
    if (option === current.answer) setScore((prevScore) => prevScore + 1);
  };

  const restartQuiz = () => {
    setStep(0);
    setScore(0);
  };

  const getOptionStyle = (option) => {
    if (selected === null) return "border-blue-500/30 bg-gray-800 hover:border-blue-400 hover:bg-blue-600/30";
    if (option === current.answer) return "border-green-400 bg-green-600/30";
    if (option === selected) return "border-red-400 bg-red-600/30";
    return "border-blue-500/20 bg-gray-800 opacity-50";
  };

  const getResultText = () => {
    if (score === total) return "Perfect score! You're ready for launch. 🚀";
    if (score >= total / 2) return "Great job, space explorer! 🌌";
    return "Keep exploring and try again! 🔭";
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      aria-label="Space Quiz"
      className={`[color-scheme:dark] fixed inset-x-2 bottom-2 sm:left-auto sm:right-4 sm:bottom-4 sm:w-96 max-h-[calc(100vh-5rem)] supports-[height:100dvh]:max-h-[calc(100dvh-5rem)] flex flex-col overflow-hidden rounded-2xl border border-blue-500/30 bg-gray-900 text-white text-left shadow-2xl shadow-black/60 ${
        isChatOpen ? "md:right-[26rem] md:w-80 lg:w-96" : ""
      }`}
    >
      <header className="flex shrink-0 items-center justify-between gap-2 bg-gradient-to-r from-blue-900 to-indigo-900 px-4 py-3">
        <h3 className="whitespace-nowrap text-base min-[360px]:text-lg font-bold">🧑‍🚀 Space Quiz</h3>
        <div className="flex items-center gap-2">
          {!isChatOpen && (
            <button
              onClick={onOpenChat}
              className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium hover:bg-white/20 transition-colors"
            >
              <MessageSquare size={14} /> NASA Bot
            </button>
          )}
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-gray-300 hover:bg-white/10 hover:text-white transition-colors"
            aria-label="Close quiz"
          >
            <X size={20} />
          </button>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
        {isCompleted ? (
          <div className="flex flex-col items-center py-2 text-center">
            <span className="rounded-full bg-gradient-to-br from-blue-600 to-indigo-700 p-4">
              <Trophy size={32} />
            </span>
            <h4 className="mt-4 text-xl font-bold">Quiz Completed!</h4>
            <p className="mt-1 text-3xl font-bold text-blue-300">
              {score} / {total}
            </p>
            <p className="mt-2 text-sm text-gray-300">{getResultText()}</p>
            <button
              onClick={restartQuiz}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-blue-600 px-4 py-3 text-sm font-medium hover:bg-blue-500 transition-colors"
            >
              <RotateCcw size={16} /> Restart Quiz
            </button>
          </div>
        ) : (
          <>
            <div className="flex justify-between text-xs text-gray-400">
              <span>Question {step + 1} of {total}</span>
              <span>Score: {score}</span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 transition-all duration-500"
                style={{ width: `${(answered / total) * 100}%` }}
              />
            </div>

            <p className="mt-4 flex min-h-[3rem] items-center break-words text-base font-semibold leading-6">{current.question}</p>

            <div className="mt-3 space-y-2">
              {current.options.map((option) => (
                <motion.button
                  key={`${step}-${option}`}
                  disabled={selected !== null}
                  onClick={() => handleAnswer(option)}
                  className={`flex min-h-[2.875rem] w-full items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-left text-sm transition-colors ${getOptionStyle(option)}`}
                  whileTap={{ scale: 0.97 }}
                >
                  {option}
                  {selected !== null && option === current.answer && <Check size={18} className="shrink-0 text-green-400" />}
                  {selected === option && option !== current.answer && <X size={18} className="shrink-0 text-red-400" />}
                </motion.button>
              ))}
            </div>
            <p className="sr-only" role="status">
              {selected !== null && (selected === current.answer ? "Correct" : `Wrong. The answer is ${current.answer}`)}
            </p>
          </>
        )}
      </div>
    </motion.section>
  );
};

export default Quiz;
