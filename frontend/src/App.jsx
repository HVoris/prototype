import { useState, useRef, useEffect } from 'react'

const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

const features = [
  { icon: '📊', title: 'Financial Analysis', desc: 'P&L, cash flow, margins, burn rate' },
  { icon: '🎯', title: 'Business Strategy', desc: 'Market entry, pricing, growth plans' },
  { icon: '⚙️', title: 'Operations', desc: 'Workflow, automation, hiring' },
  { icon: '📋', title: 'Accounting', desc: 'Bookkeeping, tax basics, budgeting' },
  { icon: '⚠️', title: 'Risk Assessment', desc: 'What could go wrong & how to fix it' },
  { icon: '💡', title: 'Actionable Advice', desc: 'Concrete next steps, no fluff' },
]

function App() {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [aiType, setAiType] = useState('local')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const bottomRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    inputRef.current?.focus()
  }, [loading])

  const sendMessage = async () => {
    if (!input.trim() || loading) return

    const userMsg = { role: 'user', content: input }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)

    try {
      const res = await fetch(`${API_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMsg.content,
          history: messages.filter(m => m.role !== 'system').slice(-10),
        }),
      })
      const data = await res.json()
      setMessages(prev => [...prev, { role: 'assistant', content: data.reply }])
      setAiType(data.used_openai ? 'openai' : 'local')
    } catch (err) {
      setMessages(prev => [...prev, { role: 'assistant', content: `Connection error: ${err.message}. Make sure the backend is running.` }])
    } finally {
      setLoading(false)
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const renderContent = (content) => {
    const parts = content.split(/(\*\*.*?\*\*|`.*?`)/g)
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**'))
        return <strong key={i} className="font-semibold">{part.slice(2, -2)}</strong>
      if (part.startsWith('`') && part.endsWith('`'))
        return <code key={i} className="bg-white/20 px-1.5 py-0.5 rounded text-sm font-mono">{part.slice(1, -1)}</code>
      const lines = part.split('\n')
      return lines.map((line, j) => {
        if (line.startsWith('- '))
          return <li key={`${i}-${j}`} className="ml-4 list-disc opacity-90">{line.slice(2)}</li>
        return <span key={`${i}-${j}`}>{line}<br /></span>
      })
    })
  }

  const newChat = () => {
    setMessages([])
    setAiType('local')
  }

  return (
    <div className="h-screen flex bg-slate-950 text-white overflow-hidden">

      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'w-72' : 'w-0'} transition-all duration-300 flex-shrink-0 overflow-hidden bg-slate-900/80 border-r border-slate-800/50 flex flex-col`}>
        <div className="p-5">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-indigo-500 flex items-center justify-center font-bold text-lg shadow-lg shadow-emerald-500/20">A</div>
            <div>
              <h1 className="font-bold text-base">Ava</h1>
              <p className="text-xs text-slate-400">Business Advisor</p>
            </div>
          </div>
          <button onClick={newChat} className="w-full flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-slate-700 text-slate-400 hover:border-emerald-500 hover:text-emerald-400 transition-all text-sm">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
            New conversation
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-3 space-y-1 custom-scrollbar">
          {messages.length > 0 && (
            <div className="px-2 py-1.5 text-xs text-slate-500 font-medium uppercase tracking-wider">Today</div>
          )}
          {messages.filter(m => m.role === 'user').map((msg, i) => (
            <div key={i} className="px-3 py-2.5 rounded-xl text-sm text-slate-300 hover:bg-slate-800/50 cursor-pointer truncate transition-colors">
              {msg.content}
            </div>
          ))}
          {messages.length === 0 && (
            <div className="px-3 text-xs text-slate-600 text-center mt-8">
              <p>Your conversations will appear here</p>
            </div>
          )}
        </div>
        <div className="p-4 border-t border-slate-800/50">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <div className={`w-2 h-2 rounded-full ${aiType === 'openai' ? 'bg-emerald-400' : 'bg-indigo-400'}`} />
            {aiType === 'openai' ? 'GPT-4o' : 'Local AI'}
          </div>
        </div>
      </div>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-800/50 bg-slate-950/80 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(!sidebarOpen)} className="text-slate-500 hover:text-slate-300 transition-colors p-1">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
            </button>
            <span className="text-sm text-slate-400">{messages.length === 0 ? 'Start a conversation' : messages.filter(m => m.role === 'user').slice(-1)[0]?.content?.slice(0, 30) + '...'}</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className={`px-2.5 py-1 rounded-full ${aiType === 'openai' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-indigo-500/20 text-indigo-300'}`}>
              {aiType === 'openai' ? 'GPT-4o' : 'Local'}
            </span>
          </div>
        </div>

        {/* Chat area */}
        <div className="flex-1 overflow-y-auto px-4 md:px-8 custom-scrollbar bg-gradient-to-b from-slate-950 via-slate-950 to-slate-900/50">
          <div className="max-w-3xl mx-auto py-8">
            {messages.length === 0 ? (
              <div className="animate-fadeIn">
                <div className="text-center mb-12 mt-8">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-400 to-indigo-500 flex items-center justify-center text-3xl mx-auto mb-4 shadow-xl shadow-emerald-500/20">A</div>
                  <h2 className="text-2xl font-bold bg-gradient-to-r from-emerald-300 to-indigo-300 bg-clip-text text-transparent">How can I help your business?</h2>
                  <p className="text-slate-400 mt-2 text-sm">Ask me anything about finance, strategy, operations, or accounting</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {features.map((f, i) => (
                    <div key={i} className="group bg-slate-900/50 border border-slate-800/50 rounded-xl p-4 hover:border-emerald-500/30 hover:bg-slate-900/80 transition-all cursor-pointer" onClick={() => { setInput(`Can you help me with ${f.title.toLowerCase()}?`) }}>
                      <div className="text-2xl mb-2">{f.icon}</div>
                      <h3 className="font-semibold text-sm text-white group-hover:text-emerald-300 transition-colors">{f.title}</h3>
                      <p className="text-xs text-slate-500 mt-1">{f.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                {messages.map((msg, i) => (
                  <div key={i} className={`flex items-start gap-3 animate-slideIn ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                    {msg.role === 'assistant' && (
                      <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-400 to-indigo-500 flex items-center justify-center text-sm font-bold flex-shrink-0 shadow-lg shadow-emerald-500/10">A</div>
                    )}
                    <div className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                      msg.role === 'user'
                        ? 'bg-indigo-600/90 text-white rounded-tr-md shadow-lg shadow-indigo-600/20'
                        : 'bg-slate-800/60 border border-slate-700/50 rounded-tl-md backdrop-blur-sm'
                    }`}>
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">{renderContent(msg.content)}</p>
                    </div>
                  </div>
                ))}
                {loading && (
                  <div className="flex items-start gap-3 animate-slideIn">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-400 to-indigo-500 flex items-center justify-center text-sm font-bold flex-shrink-0">A</div>
                    <div className="bg-slate-800/60 border border-slate-700/50 rounded-2xl rounded-tl-md px-5 py-4">
                      <div className="flex gap-1.5">
                        <div className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                        <div className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                        <div className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
            <div ref={bottomRef} />
          </div>
        </div>

        {/* Input area */}
        <div className="border-t border-slate-800/50 bg-slate-950/80 backdrop-blur-sm px-4 md:px-8 py-4">
          <div className="max-w-3xl mx-auto">
            <div className="flex gap-3 items-end bg-slate-900/80 border border-slate-700/50 rounded-2xl px-4 py-2.5 focus-within:border-emerald-500/50 transition-colors">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask Ava about your business..."
                rows={1}
                className="flex-1 resize-none bg-transparent text-white placeholder-slate-500 text-sm focus:outline-none py-1 max-h-32"
              />
              <button
                onClick={sendMessage}
                disabled={loading || !input.trim()}
                className="bg-gradient-to-r from-emerald-500 to-indigo-500 hover:from-emerald-400 hover:to-indigo-400 disabled:from-slate-700 disabled:to-slate-700 disabled:text-slate-500 text-white p-2.5 rounded-xl transition-all shadow-lg shadow-emerald-500/20 disabled:shadow-none"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M12 5l7 7-7 7" /></svg>
              </button>
            </div>
            <p className="text-[10px] text-slate-600 text-center mt-2">Ava uses hybrid AI — simple queries run locally, complex analysis uses GPT-4o</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default App
