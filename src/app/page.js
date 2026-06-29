"use client";

import { useState, useEffect, useRef, useCallback } from "react";

const STORAGE_KEY = "qinche_chat_history";

/** 生成秦彻主动开场白 */
function getGreeting() {
  const h = new Date().getHours();
  if (h >= 17 && h < 20) return "刚醒。你今天比我先到了。";
  if (h >= 20 && h < 23) return "今晚的月色不错，适合来两杯金菲士。";
  if (h >= 23 || h < 5) return "这么晚还不睡？N109的黑暗可不值得你熬夜。";
  if (h >= 5 && h < 11) return "……这个点我应该在睡觉。不过既然你来了，说吧。";
  if (h >= 11 && h < 14) return "大中午的找我？什么事。";
  if (h >= 14 && h < 17) return "……你倒是会挑时间。让我再躺五分钟。";
  return "我在。你找我，什么时候都找得到。";
}

/** 模拟打字延迟（ms），基于字数 */
function getTypingDelay(text) {
  const base = text.length * 120; // 每字约120ms
  const random = Math.random() * 2000 + 500; // 额外0.5-2.5秒随机
  return Math.min(base + random, 8000); // 最多8秒
}

/** 格式化时间 */
function formatTime(date) {
  const d = new Date(date);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export default function Home() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const typingTimerRef = useRef(null);

  // 页面加载时恢复历史 + 发主动消息
  useEffect(() => {
    if (initialized) return;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.length > 0) {
          setMessages(parsed);
          setInitialized(true);
          return;
        }
      }
    } catch {}

    // 首次打开，秦彻主动发开场白
    const greeting = getGreeting();
    const greetMsg = {
      id: Date.now(),
      role: "assistant",
      content: greeting,
      time: new Date().toISOString(),
    };
    setMessages([greetMsg]);
    localStorage.setItem(STORAGE_KEY, JSON.stringify([greetMsg]));
    setInitialized(true);
  }, [initialized]);

  // 自动滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  // 保存到 localStorage
  const saveMessages = useCallback((msgs) => {
    try {
      const toSave = msgs.slice(-40); // 最多存40条
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
    } catch {}
  }, []);

  // 发送消息
  const sendMessage = async (text) => {
    if (!text.trim() || isTyping) return;

    const userMsg = {
      id: Date.now(),
      role: "user",
      content: text.trim(),
      time: new Date().toISOString(),
    };

    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    saveMessages(newMessages);
    setInput("");

    // 显示"正在输入..."
    setIsTyping(true);

    try {
      // 构建 API 请求的消息格式（最近30条）
      const apiMessages = newMessages.slice(-30).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: apiMessages }),
      });

      const data = await res.json();

      if (!res.ok || data.error) {
        throw new Error(data.error || "请求失败");
      }

      const reply = data.reply || "…";

      // 计算打字延迟
      const delay = getTypingDelay(reply);

      typingTimerRef.current = setTimeout(() => {
        setIsTyping(false);
        const assistantMsg = {
          id: Date.now(),
          role: "assistant",
          content: reply,
          time: new Date().toISOString(),
        };
        const updated = [...newMessages, assistantMsg];
        setMessages(updated);
        saveMessages(updated);
      }, delay);
    } catch (err) {
      setIsTyping(false);
      const errorMsg = {
        id: Date.now(),
        role: "assistant",
        content: "信号不太好。等会儿再试试。",
        time: new Date().toISOString(),
      };
      const updated = [...newMessages, errorMsg];
      setMessages(updated);
      saveMessages(updated);
    }
  };

  // 回车发送
  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  // 清除打字定时器
  useEffect(() => {
    return () => clearTimeout(typingTimerRef.current);
  }, []);

  return (
    <div className="flex justify-center h-full bg-[#faf6f5]">
      {/* 手机全宽 / 电脑窄卡片 */}
      <div className="w-full max-w-lg h-full flex flex-col bg-white shadow-sm relative overflow-hidden">
        {/* ===== 顶部状态栏 ===== */}
        <div className="flex-shrink-0 px-4 py-3 bg-white/90 backdrop-blur border-b border-[#f5ecec] z-10">
          <div className="flex items-center gap-3">
            {/* 头像 */}
            <div className="relative">
              <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#d4c5c5] to-[#a89999] flex items-center justify-center text-white text-lg shadow-sm">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <circle cx="12" cy="8" r="4"/>
                  <path d="M4 20c0-4 4-7 8-7s8 3 8 7"/>
                </svg>
              </div>
              <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-emerald-400 rounded-full border-2 border-white" />
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-base font-medium text-zinc-800 leading-tight">秦彻</h1>
              <p className="text-xs text-zinc-400 leading-tight">
                {isTyping ? "正在输入..." : "在线"}
              </p>
            </div>
            {/* 装饰 — 小星星 */}
            <div className="text-[#e0c8c8] opacity-60">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2l3 6 6 1-4.5 4.5L18 20l-6-3-6 3 1.5-6.5L3 9l6-1z"/>
              </svg>
            </div>
          </div>
        </div>

        {/* ===== 消息列表 ===== */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-3">
          {messages.length === 0 && (
            <div className="flex items-center justify-center h-full">
              <p className="text-zinc-300 text-sm">— 从这里开始 —</p>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"} bubble-enter`}
            >
              {msg.role === "assistant" && (
                <div className="flex-shrink-0 mr-2 mt-1">
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#e8d5d5] to-[#d4c0c0] flex items-center justify-center">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2">
                      <circle cx="12" cy="8" r="4"/>
                      <path d="M4 20c0-4 4-7 8-7s8 3 8 7"/>
                    </svg>
                  </div>
                </div>
              )}
              <div className={`max-w-[75%] ${msg.role === "user" ? "order-0" : ""}`}>
                <div
                  className={`px-3.5 py-2.5 text-[15px] leading-relaxed whitespace-pre-wrap break-words ${
                    msg.role === "user"
                      ? "bg-[#f0e0d6] text-zinc-800 rounded-2xl rounded-br-md"
                      : "bg-[#fdf7f7] text-zinc-700 rounded-2xl rounded-bl-md"
                  } shadow-sm`}
                >
                  {msg.content}
                </div>
                <p className={`text-[11px] text-zinc-300 mt-1 ${msg.role === "user" ? "text-right mr-1" : "ml-1"}`}>
                  {formatTime(msg.time)}
                </p>
              </div>
            </div>
          ))}

          {/* 正在输入... */}
          {isTyping && (
            <div className="flex justify-start items-end gap-1 bubble-enter">
              <div className="flex-shrink-0 mr-1">
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#e8d5d5] to-[#d4c0c0] flex items-center justify-center">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2">
                    <circle cx="12" cy="8" r="4"/>
                    <path d="M4 20c0-4 4-7 8-7s8 3 8 7"/>
                  </svg>
                </div>
              </div>
              <div className="bg-[#fdf7f7] rounded-2xl rounded-bl-md px-4 py-3 shadow-sm flex items-center gap-1.5">
                <span className="typing-dot w-2 h-2 bg-[#d4b8b8] rounded-full block" />
                <span className="typing-dot w-2 h-2 bg-[#d4b8b8] rounded-full block" />
                <span className="typing-dot w-2 h-2 bg-[#d4b8b8] rounded-full block" />
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* ===== 底部输入栏 ===== */}
        <div className="flex-shrink-0 px-3 py-3 bg-white border-t border-[#f5ecec]">
          <div className="flex items-end gap-2 bg-[#faf6f5] rounded-2xl px-3 py-2 border border-[#f5ecec] focus-within:border-[#e8c8c8] transition-colors">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="说点什么..."
              rows={1}
              className="flex-1 bg-transparent resize-none text-[15px] text-zinc-700 placeholder-zinc-300 py-1.5 leading-relaxed max-h-32"
              disabled={isTyping}
            />
            <button
              onClick={() => sendMessage(input)}
              disabled={!input.trim() || isTyping}
              className="flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center transition-all
                enabled:bg-[#e8c8c8] enabled:hover:bg-[#dbb8b8] enabled:active:scale-95
                disabled:bg-[#f5ecec] disabled:cursor-default"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
