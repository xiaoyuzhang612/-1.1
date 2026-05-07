import React, { useState, useRef, useEffect } from 'react';
import { voiceAsk } from '../api';

export default function VoicePage() {
  const [messages, setMessages] = useState([
    { role: 'ai', text: '你好！我是小药箱 🏥，有什么用药问题都可以问我哦~' }
  ]);
  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef(null);
  const recognitionRef = useRef(null);

  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.lang = 'zh-CN';
      recognitionRef.current.interimResults = false;
      recognitionRef.current.continuous = false;

      recognitionRef.current.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setInput(transcript);
        setListening(false);
      };
      recognitionRef.current.onerror = () => setListening(false);
      recognitionRef.current.onend = () => setListening(false);
    }

    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch(e) {}
      }
    };
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  function toggleListening() {
    if (!recognitionRef.current) {
      alert('您的浏览器不支持语音识别，请使用Chrome');
      return;
    }
    if (listening) {
      recognitionRef.current.stop();
      setListening(false);
    } else {
      recognitionRef.current.start();
      setListening(true);
    }
  }

  async function handleSend() {
    const question = input.trim();
    if (!question) return;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: question }]);
    setLoading(true);
    try {
      const res = await voiceAsk(question);
      const answer = res.data.result;
      setMessages(prev => [...prev, { role: 'ai', text: answer }]);
      if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(answer);
        utterance.lang = 'zh-CN';
        utterance.rate = 0.9;
        window.speechSynthesis.speak(utterance);
      }
    } catch (e) {
      const msg = e.response?.data?.error || '抱歉，我暂时无法回答，请检查网络连接';
      setMessages(prev => [...prev, { role: 'ai', text: msg }]);
    }
    setLoading(false);
  }

  const quickQuestions = [
    '感冒了吃什么药？',
    '这个药什么时候吃？',
    '高血压不能吃什么药？',
    '小孩能吃这个药吗？',
    '布洛芬能和感冒灵一起吃吗？',
  ];

  return (
    <div className="main-content-inner" style={{ height: 'calc(100vh - 28px)', display: 'flex', flexDirection: 'column', padding: '20px 32px 0' }}>
      <div className="page-header" style={{ flexShrink: 0 }}>
        <h1>🎙️ 语音助手</h1>
        <p>语音或文字提问，AI即时回答用药问题</p>
      </div>

      <div className="voice-layout" style={{ flex: 1, minHeight: 0 }}>
        {/* Chat area */}
        <div className="voice-chat-area">
          <div className="voice-chat-messages">
            {messages.map((msg, i) => (
              <div key={i} className={`chat-bubble ${msg.role}`}>
                {msg.text}
              </div>
            ))}
            {loading && (
              <div className="chat-bubble ai">
                <div className="loading-dots" style={{ display: 'inline-flex' }}>
                  <span></span><span></span><span></span>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>
          <div className="voice-chat-input">
            <button
              onClick={toggleListening}
              style={{
                width: 42, height: 42, borderRadius: '50%', border: 'none',
                background: listening ? 'var(--danger)' : 'var(--primary-light)',
                color: listening ? 'white' : 'var(--primary)',
                fontSize: 18, cursor: 'pointer', flexShrink: 0,
                transition: 'all 0.2s'
              }}
            >🎙️</button>
            <input
              className="input-box"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSend()}
              placeholder={listening ? '正在聆听...' : '输入用药问题...'}
              style={{ borderRadius: 12, padding: '10px 16px' }}
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || loading}
              style={{
                width: 42, height: 42, borderRadius: 12, border: 'none',
                background: 'var(--primary)', color: 'white', fontSize: 16,
                cursor: input.trim() ? 'pointer' : 'not-allowed', flexShrink: 0,
                opacity: input.trim() ? 1 : 0.5,
                transition: 'all 0.2s'
              }}
            >➤</button>
          </div>
        </div>

        {/* Sidebar: Voice button + Quick questions */}
        <div className="voice-sidebar-panel">
          <button className={`voice-btn ${listening ? 'recording' : ''}`} onClick={toggleListening}>
            🎙️
          </button>
          <div style={{ fontWeight: 700, color: listening ? 'var(--danger)' : 'var(--text)' }}>
            {listening ? '正在聆听...' : '点击语音输入'}
          </div>
          <div style={{ width: '100%' }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 10 }}>
              快捷提问
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {quickQuestions.map((q, i) => (
                <button
                  key={i}
                  className="chip"
                  style={{ width: '100%', textAlign: 'left' }}
                  onClick={() => setInput(q)}
                >{q}</button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
