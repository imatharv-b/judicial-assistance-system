import { useState, useRef, useEffect } from 'react';
import { useCases } from '../../context/CaseContext';

export default function AIChatPanel({ caseData, onClose }) {
  const { chatWithAI } = useCases();
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: `I'm your AI Legal Assistant. I have analyzed **${caseData?.title || 'this case'}** (${caseData?.caseNumber || caseData?.case_number || ''}).\n\nAsk me anything about the case — bail provisions, applicable sections, precedents, sentencing guidelines, or next steps.`
    }
  ]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const sendMessage = async () => {
    if (!input.trim() || thinking) return;

    const question = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: question }]);
    setThinking(true);

    const history = messages.map(m => ({ role: m.role, content: m.content }));
    const result = await chatWithAI(caseData._id || caseData.id, question, history);

    setThinking(false);
    setMessages(prev => [...prev, { role: 'assistant', content: result.answer }]);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const suggestedQuestions = [
    'What are the bail provisions?',
    'Relevant IPC sections?',
    'What precedents apply?',
    'Recommended next steps?'
  ];

  return (
    <div className="chat-panel">
      <div className="chat-header">
        <div className="chat-header-info">
          <span className="chat-header-icon">🤖</span>
          <div>
            <h3>AI Legal Assistant</h3>
            <span className="chat-case-tag">{caseData?.caseNumber || caseData?.case_number}</span>
          </div>
        </div>
        <button className="chat-close-btn" onClick={onClose}>✕</button>
      </div>

      <div className="chat-messages">
        {messages.map((msg, i) => (
          <div key={i} className={`chat-msg ${msg.role}`}>
            <div className="chat-msg-avatar">
              {msg.role === 'assistant' ? '🤖' : '👨‍⚖️'}
            </div>
            <div className="chat-msg-bubble">
              <div className="chat-msg-text" dangerouslySetInnerHTML={{ 
                __html: msg.content
                  .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                  .replace(/\n/g, '<br/>')
              }} />
            </div>
          </div>
        ))}

        {thinking && (
          <div className="chat-msg assistant">
            <div className="chat-msg-avatar">🤖</div>
            <div className="chat-msg-bubble">
              <div className="chat-thinking">
                <span></span><span></span><span></span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {messages.length <= 1 && (
        <div className="chat-suggestions">
          {suggestedQuestions.map((q, i) => (
            <button key={i} className="chat-suggestion-btn" onClick={() => { setInput(q); }}>
              {q}
            </button>
          ))}
        </div>
      )}

      <div className="chat-input-area">
        <textarea
          ref={inputRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask about this case..."
          rows={1}
          className="chat-input"
        />
        <button className="chat-send-btn" onClick={sendMessage} disabled={thinking || !input.trim()}>
          ➤
        </button>
      </div>
    </div>
  );
}
