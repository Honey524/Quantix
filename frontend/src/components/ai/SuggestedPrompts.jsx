import { FiMessageSquare } from 'react-icons/fi';

const SuggestedPrompts = ({ onSelectPrompt }) => {
  const prompts = [
    "Summarize the key growth drivers and business risks described in the MD&A section.",
    "What were the material changes in total operating liabilities compared to the previous year?",
    "Explain the critical accounting policies or estimates highlighted in the supplementary notes.",
    "Are there any significant regulatory disputes or material litigation cases mentioned?"
  ];

  return (
    <div className="space-y-2">
      <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider block mb-1">
        Suggested Research Queries
      </span>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {prompts.map((prompt, idx) => (
          <button
            key={idx}
            onClick={() => onSelectPrompt(prompt)}
            className="text-left p-3.5 bg-zinc-900/30 hover:bg-zinc-900/70 border border-zinc-900 hover:border-zinc-800 rounded-xl transition-all flex items-start space-x-3 text-xs text-zinc-300 font-sans group active:scale-[0.99]"
          >
            <FiMessageSquare className="w-4 h-4 text-zinc-500 group-hover:text-violet-400 mt-0.5 flex-shrink-0 transition-colors" />
            <span className="leading-relaxed group-hover:text-zinc-100 transition-colors">
              {prompt}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default SuggestedPrompts;
