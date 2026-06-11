'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import { IconPlus, IconSend, IconTrash } from '@/components/ui/icons';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Button } from '@/components/ui/button';
import { api, streamChat } from '@/lib/api';
import type { Conversation, Message } from '@/lib/types';

export default function ChatPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    if (activeId) loadMessages(activeId);
    else setMessages([]);
  }, [activeId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function loadConversations() {
    try {
      const data = await api.get<Conversation[]>('/chat/conversations');
      setConversations(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function loadMessages(id: string) {
    const data = await api.get<Conversation>(`/chat/conversations/${id}`);
    setMessages(data.messages ?? []);
  }

  async function handleSend(e: FormEvent) {
    e.preventDefault();
    if (!input.trim() || streaming) return;

    const userMessage = input.trim();
    setInput('');
    setStreaming(true);

    const tempUserMsg: Message = {
      id: 'temp-user',
      role: 'USER',
      content: userMessage,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);

    let assistantContent = '';
    const tempAssistantMsg: Message = {
      id: 'temp-assistant',
      role: 'ASSISTANT',
      content: '',
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempAssistantMsg]);

    try {
      await streamChat(userMessage, activeId ?? undefined, (event) => {
        if (event.type === 'conversation' && typeof event.conversationId === 'string') {
          setActiveId(event.conversationId);
        }
        if (event.type === 'token' && typeof event.content === 'string') {
          assistantContent += event.content;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === 'temp-assistant' ? { ...m, content: assistantContent } : m,
            ),
          );
        }
        if (event.type === 'done') {
          if (typeof event.conversationId === 'string') {
            loadMessages(event.conversationId);
            loadConversations();
          }
        }
        if (event.type === 'error') {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === 'temp-assistant'
                ? { ...m, content: `Error: ${event.message}` }
                : m,
            ),
          );
        }
      });
    } catch (err) {
      console.error(err);
    } finally {
      setStreaming(false);
    }
  }

  async function handleNewChat() {
    setActiveId(null);
    setMessages([]);
  }

  async function handleDelete(id: string) {
    await api.delete(`/chat/conversations/${id}`);
    if (activeId === id) {
      setActiveId(null);
      setMessages([]);
    }
    loadConversations();
  }

  return (
    <DashboardLayout>
      <div className="flex h-[calc(100vh-4rem)] gap-4">
        <div className="flex w-64 flex-col rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 p-4">
            <h2 className="font-semibold">Conversations</h2>
            <Button size="sm" variant="ghost" onClick={handleNewChat}>
              <IconPlus className="h-4 w-4" />
            </Button>
          </div>
          <div className="flex-1 overflow-y-auto p-2">
            {loading ? (
              <p className="p-2 text-sm text-slate-500">Loading...</p>
            ) : conversations.length === 0 ? (
              <p className="p-2 text-sm text-slate-500">No conversations yet</p>
            ) : (
              conversations.map((c) => (
                <div
                  key={c.id}
                  className={`group flex items-center justify-between rounded-lg px-3 py-2 text-sm cursor-pointer ${
                    activeId === c.id ? 'bg-brand-50 text-brand-700' : 'hover:bg-slate-50'
                  }`}
                >
                  <button
                    className="flex-1 truncate text-left"
                    onClick={() => setActiveId(c.id)}
                  >
                    {c.title}
                  </button>
                  <button
                    onClick={() => handleDelete(c.id)}
                    className="hidden text-slate-400 hover:text-red-500 group-hover:block"
                  >
                    <IconTrash className="h-3 w-3" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="flex flex-1 flex-col rounded-xl border border-slate-200 bg-white">
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {messages.length === 0 ? (
              <div className="flex h-full items-center justify-center text-slate-400">
                <div className="text-center">
                  <p className="text-lg font-medium">AI Support Chat</p>
                  <p className="mt-1 text-sm">Ask a question — answers use your knowledge base</p>
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'USER' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[75%] rounded-2xl px-4 py-2 text-sm ${
                      msg.role === 'USER'
                        ? 'bg-brand-600 text-white'
                        : 'bg-slate-100 text-slate-900'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  </div>
                </div>
              ))
            )}
            <div ref={bottomRef} />
          </div>

          <form onSubmit={handleSend} className="border-t border-slate-200 p-4">
            <div className="flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type your message..."
                disabled={streaming}
                className="flex-1 rounded-lg border border-slate-300 px-4 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
              <Button type="submit" disabled={streaming || !input.trim()}>
                <IconSend className="h-4 w-4" />
              </Button>
            </div>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}
