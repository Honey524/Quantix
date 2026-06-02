import React, { useState, useRef, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { queryChat } from '../../api/ragApi';
import { FiMessageSquare, FiSend, FiFileText, FiChevronDown, FiChevronUp, FiCpu, FiTrendingUp, FiAlertTriangle } from 'react-icons/fi';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import SuggestedPrompts from '../../components/ai/SuggestedPrompts';

const Chat = () => {
  const { company, year } = useParams();
  
  const [messages, setMessages] = useState([]);
  const [inputVal, setInputVal] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const chatEndRef = useRef(null);

  // Auto scroll to bottom on new messages
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSendMessage = async (queryText) => {
    const textToSend = queryText || inputVal;
    if (!textToSend.trim() || !company || !year) return;

    // Add user message
    const userMessage = {
      role: 'user',
      text: textToSend
    };

    setMessages(prev => [...prev, userMessage]);
    if (!queryText) setInputVal('');
    setLoading(true);
    setErrorMsg('');

    try {
      const response = await queryChat(textToSend, company, year);
      if (response && response.available) {
        // Add AI message
        const aiMessage = {
          role: 'assistant',
          text: response.answer,
          sources: response.sources || [],
          detectedSection: response.detected_section
        };
        setMessages(prev => [...prev, aiMessage]);
      } else {
        setErrorMsg('Search database responded with an error status.');
      }
    } catch (err) {
      console.error('RAG query failed', err);
      setErrorMsg(err.response?.data?.error || err.message || 'Failed connecting to database chatbot.');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Inline dynamic cited sources explorer component
  const SourcesExplorer = ({ sources }) => {
    const [expandedIdx, setExpandedIdx] = useState(null);

    if (!sources || sources.length === 0) return null;

    return (
      <div className="mt-4 pt-3 border-t border-zinc-800/80 space-y-2">
        <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider block">
          Verified Cited Sources ({sources.length})
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
          {sources.map((src, idx) => {
            const isExpanded = expandedIdx === idx;
            // Cosine score display helper
            const score = src.similarity_score ? (src.similarity_score * 100).toFixed(0) : (src.score ? (src.score * 100).toFixed(0) : '85');
            const pageNum = src.page_number || src.metadata?.page || src.page || 'N/A';
            const secName = src.section || src.metadata?.section || 'General';

            return (
              <div key={idx} className="flex flex-col">
                <button
                  onClick={() => setExpandedIdx(isExpanded ? null : idx)}
                  className="text-left p-2.5 bg-zinc-950/60 hover:bg-zinc-900/50 border border-zinc-900 hover:border-zinc-850 rounded-lg flex items-center justify-between text-[11px] text-zinc-300 font-mono transition-all group"
                >
                  <span className="flex items-center truncate pr-2">
                    <FiFileText className="w-3.5 h-3.5 mr-1.5 text-zinc-500 group-hover:text-violet-400 flex-shrink-0" />
                    Page {pageNum} • {secName.replace('_', ' ').toUpperCase()}
                  </span>
                  <div className="flex items-center space-x-1.5 flex-shrink-0">
                    <Badge variant="accent" className="px-1.5 py-0 text-[9px]">
                      {score}% match
                    </Badge>
                    {isExpanded ? <FiChevronUp className="w-3 h-3 text-zinc-500" /> : <FiChevronDown className="w-3 h-3 text-zinc-500" />}
                  </div>
                </button>

                {isExpanded && (
                  <div className="mt-1 p-3 bg-zinc-950 border border-zinc-900 rounded-lg text-xs text-zinc-400 font-sans leading-relaxed whitespace-pre-wrap max-h-48 overflow-y-auto">
                    {src.text}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-4xl w-full mx-auto flex flex-col h-[calc(100vh-14rem)]">
      
      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto pr-2 space-y-6 pb-6">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center space-y-8 py-12">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-zinc-900 border border-zinc-850 animate-pulse">
              <FiMessageSquare className="h-6 w-6 text-violet-400" />
            </div>
            
            <div className="space-y-2">
              <h3 className="text-lg font-bold text-zinc-200 font-sans">
                RAG Contextual Chat Desk
              </h3>
              <p className="text-zinc-500 text-xs max-w-sm mx-auto leading-relaxed">
                Interrogate indexed corporate PDF filings. AI models synthesize precise answers grounded strictly in primary vectors.
              </p>
            </div>

            <div className="w-full max-w-2xl">
              <SuggestedPrompts onSelectPrompt={handleSendMessage} />
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {messages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-3xl w-full rounded-xl border p-5 space-y-3 ${
                  msg.role === 'user'
                    ? 'bg-zinc-900/20 border-zinc-900/60 max-w-xl'
                    : 'bg-zinc-900/40 border-zinc-800/80 shadow-md'
                }`}>
                  {/* Sender title */}
                  <div className="flex items-center space-x-2.5 mb-1">
                    {msg.role === 'user' ? (
                      <>
                        <span className="text-[10px] font-mono text-zinc-500 uppercase">ANALYST QUERY</span>
                      </>
                    ) : (
                      <>
                        <div className="flex h-5 w-5 items-center justify-center rounded bg-zinc-950 border border-zinc-900 flex-shrink-0">
                          <FiCpu className="h-3 w-3 text-violet-400" />
                        </div>
                        <span className="text-[10px] font-mono text-zinc-400 uppercase">QUANTIX INTEL</span>
                        {msg.detectedSection && (
                          <Badge variant="success" className="px-1.5 py-0 text-[9px] font-mono uppercase">
                            Grounded: {msg.detectedSection}
                          </Badge>
                        )}
                      </>
                    )}
                  </div>

                  {/* Body Text */}
                  <p className="text-zinc-200 text-sm leading-relaxed whitespace-pre-wrap font-sans">
                    {msg.text}
                  </p>

                  {/* Dynamic Cited source explorer */}
                  {msg.role === 'assistant' && msg.sources && msg.sources.length > 0 && (
                    <SourcesExplorer sources={msg.sources} />
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="max-w-3xl w-full bg-zinc-900/40 border border-zinc-800/80 rounded-xl p-5 space-y-3 shadow-md animate-pulse">
                  <div className="flex items-center space-x-2.5">
                    <FiCpu className="h-3 w-3 text-violet-400 animate-spin" />
                    <span className="text-[10px] font-mono text-zinc-500 uppercase">Quantix Synthesis...</span>
                  </div>
                  <div className="space-y-2 pt-1">
                    <div className="h-3.5 bg-zinc-800/80 rounded w-11/12" />
                    <div className="h-3.5 bg-zinc-800/80 rounded w-10/12" />
                    <div className="h-3.5 bg-zinc-800/80 rounded w-6/12" />
                  </div>
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="flex justify-start">
                <div className="max-w-md w-full bg-red-950/20 border border-red-900/40 rounded-xl p-4 flex items-start space-x-3">
                  <FiAlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] font-mono text-red-400 font-bold uppercase block">RAG_BOT_ERROR</span>
                    <p className="text-xs text-red-300 font-mono mt-0.5 leading-relaxed">
                      {errorMsg}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Persistent Prompt Box */}
      <div className="border-t border-zinc-900 pt-4 bg-zinc-950">
        <div className="relative flex items-center bg-zinc-900/60 border border-zinc-800 focus-within:border-zinc-700/85 focus-within:ring-1 focus-within:ring-zinc-750 rounded-xl px-4 py-3 transition-all">
          <textarea
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder="Ask research questions about this corporate annual report..."
            rows={1}
            disabled={loading}
            className="flex-1 bg-transparent text-zinc-100 placeholder-zinc-500 resize-none text-sm focus:outline-none max-h-24 pr-10 font-sans"
          />
          <button
            onClick={() => handleSendMessage()}
            disabled={loading || !inputVal.trim()}
            className="absolute right-3.5 top-3.5 text-zinc-400 hover:text-zinc-200 transition-colors disabled:opacity-30 disabled:cursor-not-allowed bg-zinc-950/80 border border-zinc-850 p-1.5 rounded-lg hover:border-zinc-750"
          >
            <FiSend className="w-4 h-4" />
          </button>
        </div>
        <span className="text-[9px] font-mono text-zinc-600 block text-right mt-1.5 mr-1">
          Shift + Enter for new line • Grounded in Cosine Similarity
        </span>
      </div>

    </div>
  );
};

export default Chat;
