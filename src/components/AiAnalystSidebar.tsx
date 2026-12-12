import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Loader2,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import type { ForecastTriggerAction } from '../types/hospital';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  forecastApplied?: ForecastTriggerAction | null;
}

interface AiAnalystSidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  datasetContext: Record<string, unknown>;
  onTriggerForecast: (trigger: ForecastTriggerAction) => void;
}

const STARTER_PROMPTS = [
  'Which department had the longest wait times last month?',
  "What's our current bed occupancy rate?",
  'Show me overtime and staffing shortfall trends for Emergency',
  'Forecast admissions for the next 2 weeks',
];

function renderFormattedText(text: string): React.ReactNode {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 text-[13px] leading-relaxed">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;

        const renderInline = (segment: string) => {
          const parts = segment.split(/(\*\*[^*]+\*\*)/g);
          return parts.map((part, idx) => {
            if (part.startsWith('**') && part.endsWith('**')) {
              return (
                <strong key={idx} className="font-semibold text-white">
                  {part.slice(2, -2)}
                </strong>
              );
            }
            return <React.Fragment key={idx}>{part}</React.Fragment>;
          });
        };

        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span className="text-[#00A887] mt-1">•</span>
              <span>{renderInline(trimmed.slice(2))}</span>
            </div>
          );
        }

        if (/^#{1,3}\s+/.test(trimmed)) {
          return (
            <div key={i} className="font-bold text-[#00A887] pt-1">
              {renderInline(trimmed.replace(/^#{1,3}\s+/, ''))}
            </div>
          );
        }

        return <p key={i}>{renderInline(trimmed)}</p>;
      })}
    </div>
  );
}

export const AiAnalystSidebar: React.FC<AiAnalystSidebarProps> = ({
  isOpen,
  onToggle,
  datasetContext,
  onTriggerForecast,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Ask any operational question about admissions, wait times, staffing shortfalls, bed occupancy, or request a 7–30 day forecast. All answers are computed strictly from the loaded datasets.',
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isLoading) return;

    setErrorMsg(null);
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory
            .filter((m) => m.id !== 'welcome')
            .map((m) => ({ role: m.role, content: m.content })),
          datasetContext,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Server error (${res.status})`);
      }

      if (data.forecastTrigger) {
        onTriggerForecast(data.forecastTrigger);
      }

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        forecastApplied: data.forecastTrigger ?? null,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to reach analytics AI endpoint.';
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <aside
      className="no-print fixed top-0 right-0 z-40 h-screen w-full sm:w-[390px] flex flex-col text-white border-l border-[#02808F]/30"
      style={{ backgroundColor: '#0A3641' }}
    >
      {/* Header */}
      <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div
            className="w-8 h-8 rounded-[8px] flex items-center justify-center"
            style={{ backgroundColor: '#00A887' }}
          >
            <Bot className="w-4 h-4 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">
              Operations AI Analyst
            </h3>
            <p className="text-[11px] text-white/70">
              Grounded in live loaded hospital tables
            </p>
          </div>
        </div>
        <button
          onClick={onToggle}
          className="p-1.5 rounded-[6px] hover:bg-white/10 text-white/80 hover:text-white transition-colors"
          aria-label="Collapse AI chat sidebar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Starter Prompts */}
      <div className="px-4 py-3 border-b border-white/10 space-y-2">
        <div className="text-[10px] font-mono uppercase tracking-wider text-[#00A887]">
          Quick Executive Queries
        </div>
        <div className="flex flex-wrap gap-1.5">
          {STARTER_PROMPTS.map((q) => (
            <button
              key={q}
              onClick={() => sendMessage(q)}
              disabled={isLoading}
              className="text-left text-[11px] px-2.5 py-1.5 rounded-[6px] bg-white/5 hover:bg-[#00A887]/25 text-white/90 border border-white/10 transition-colors disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex flex-col ${
              m.role === 'user' ? 'items-end' : 'items-start'
            }`}
          >
            <div
              className={`max-w-[92%] rounded-[8px] px-3.5 py-2.5 ${
                m.role === 'user'
                  ? 'text-white'
                  : 'bg-white/10 text-white/90 border border-white/10'
              }`}
              style={
                m.role === 'user' ? { backgroundColor: '#02808F' } : undefined
              }
            >
              {m.role === 'assistant' ? (
                renderFormattedText(m.content)
              ) : (
                <p className="text-[13px] leading-relaxed">{m.content}</p>
              )}

              {m.forecastApplied && (
                <div className="mt-2.5 pt-2 border-t border-white/15 flex items-center gap-1.5 text-[11px] font-mono text-[#00A887]">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    Updated Section 03 chart: {m.forecastApplied.horizonDays}d{' '}
                    {m.forecastApplied.metric} ({m.forecastApplied.department})
                  </span>
                </div>
              )}
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex items-center gap-2 text-xs text-white/75 px-1">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#00A887]" />
            <span>Querying dataset metrics & generating analysis...</span>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 rounded-[6px] bg-red-950/60 border border-red-400/40 text-xs text-red-200">
            {errorMsg}
          </div>
        )}
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="p-3.5 border-t border-white/10 flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about wait times, occupancy, or forecasts..."
          disabled={isLoading}
          className="flex-1 bg-white/10 border border-white/15 rounded-[6px] px-3 py-2 text-xs text-white placeholder:text-white/50 focus:outline-none focus:border-[#00A887]"
        />
        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          className="p-2 rounded-[6px] text-white transition-colors disabled:opacity-40"
          style={{ backgroundColor: '#00A887' }}
          aria-label="Send question"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </aside>
  );
};
