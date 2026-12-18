import React, { useState, useRef, useEffect } from 'react';
import { Bot, Send, X, Sparkles, Car, AlertCircle, CheckCircle2, ChevronRight, MessageSquare } from 'lucide-react';
import { assistantApi } from '../services/api';

interface AIShoppingAssistantProps {
  onSelectProduct?: (productId: number) => void;
}

export const AIShoppingAssistant: React.FC<AIShoppingAssistantProps> = ({ onSelectProduct }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Array<{ role: 'assistant' | 'user'; text: string; data?: any[] }>>([
    {
      role: 'assistant',
      text: "Hello! I am your AutoStock AI Assistant. Ask me anything about genuine parts, vehicle compatibility (e.g. 'parts for Toyota Corolla'), bestsellers, or restock alerts."
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsLoading(true);

    try {
      const res = await assistantApi.chat(userMsg);
      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          text: res.data.answer || "Here is what I found in our database:",
          data: res.data.data
        }
      ]);
    } catch (err) {
      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          text: "I'm having trouble querying the store database right now. Please try again."
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const quickQuestions = [
    "Parts for Toyota Corolla",
    "Brake pads & disc rotors",
    "Top selling fast moving parts",
    "Which products are low in stock?"
  ];

  return (
    <>
      {/* Floating Trigger Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 bg-cw-accent hover:bg-cw-accent-hover text-cw-bg font-bold text-sm rounded-full shadow-2xl transition-all hover:scale-105 select-none"
        >
          <Bot className="w-5 h-5 text-cw-bg" />
          <span>AI Assistant</span>
          <span className="w-2 h-2 rounded-full bg-cw-bg animate-ping" />
        </button>
      )}

      {/* Slide-over / Modal Chat Window */}
      {isOpen && (
        <div className="fixed bottom-6 right-6 z-50 w-[420px] max-w-[calc(100vw-2rem)] h-[580px] max-h-[85vh] bg-cw-surface border border-cw-border rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-5">
          {/* Header */}
          <div className="p-4 bg-cw-elevated border-b border-cw-border flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-cw-accent/20 flex items-center justify-center border border-cw-accent/30 text-cw-accent">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-cw-primary flex items-center gap-1.5">
                  AutoStock AI Assistant
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cw-accent/15 text-cw-accent">
                    ONLINE
                  </span>
                </h3>
                <p className="text-[11px] text-cw-secondary">Natural language auto parts advisor</p>
              </div>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-lg text-cw-muted hover:text-cw-primary hover:bg-cw-surface transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Quick Prompts Bar */}
          <div className="p-2.5 bg-cw-bg/50 border-b border-cw-border/50 flex items-center gap-1.5 overflow-x-auto no-scrollbar text-xs">
            {quickQuestions.map((q, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setInput(q);
                  setTimeout(() => handleSend(), 50);
                }}
                className="px-2.5 py-1 bg-cw-surface hover:bg-cw-elevated border border-cw-border/60 hover:border-cw-accent/50 rounded-full text-[11px] text-cw-secondary hover:text-cw-primary whitespace-nowrap transition-colors"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Messages Area */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3.5 text-xs">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] p-3 rounded-xl leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-cw-accent text-cw-bg font-medium rounded-br-none'
                      : 'bg-cw-elevated border border-cw-border/60 text-cw-primary rounded-bl-none shadow-sm'
                  }`}
                >
                  <p>{m.text}</p>

                  {/* Render Data Items If Returned */}
                  {m.data && m.data.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-cw-border/50 space-y-2">
                      <p className="text-[10px] font-mono text-cw-accent uppercase font-bold tracking-wider">
                        Matched Catalog Results ({m.data.length})
                      </p>
                      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                        {m.data.slice(0, 5).map((item: any, i: number) => (
                          <div
                            key={i}
                            onClick={() => {
                              if (item.id && onSelectProduct) {
                                onSelectProduct(item.id);
                                setIsOpen(false);
                              }
                            }}
                            className="p-2 rounded-lg bg-cw-surface/90 hover:bg-cw-surface border border-cw-border/60 hover:border-cw-accent/40 cursor-pointer flex items-center justify-between gap-2 transition-all"
                          >
                            <div className="truncate">
                              <p className="font-semibold text-cw-primary truncate">
                                {item.product_name || item.name}
                              </p>
                              <p className="text-[10px] font-mono text-cw-muted">
                                Part: {item.part_number || "OEM"} • {item.category || "Auto Part"}
                              </p>
                            </div>
                            {item.selling_price !== undefined && (
                              <span className="font-mono font-bold text-cw-accent shrink-0 text-[11px]">
                                ${Number(item.selling_price).toFixed(2)}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex items-center gap-2 p-3 bg-cw-elevated rounded-xl w-32 border border-cw-border/60">
                <span className="w-2 h-2 rounded-full bg-cw-accent animate-bounce" />
                <span className="w-2 h-2 rounded-full bg-cw-accent animate-bounce [animation-delay:0.2s]" />
                <span className="w-2 h-2 rounded-full bg-cw-accent animate-bounce [animation-delay:0.4s]" />
                <span className="text-[10px] text-cw-muted ml-1">Analyzing...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Footer */}
          <form onSubmit={handleSend} className="p-3 bg-cw-elevated border-t border-cw-border flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about parts, car model, stock..."
              className="flex-1 bg-cw-bg border border-cw-border rounded-xl px-3.5 py-2 text-xs text-cw-primary placeholder-cw-muted focus:outline-none focus:border-cw-accent font-sans"
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="p-2.5 rounded-xl bg-cw-accent hover:bg-cw-accent-hover disabled:opacity-40 text-cw-bg font-bold transition-all shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};
