import { useCallback, useEffect, useRef, useState } from "react";
import { IconSend, IconPlayerStop, IconRobot, IconUser } from "@tabler/icons-react";
import { useRPC, useRPCMutation, useGatewayEvent } from "../../lib/gateway-context";

interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
  timestamp?: number;
}

interface ChatHistoryResponse {
  messages?: ChatMessage[];
  history?: ChatMessage[];
  [key: string]: unknown;
}

function extractMessages(data: ChatHistoryResponse | undefined): ChatMessage[] {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.messages)) return data.messages;
  if (Array.isArray(data.history)) return data.history;
  return [];
}

export default function Chat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Load history on mount
  const history = useRPC<ChatHistoryResponse>("chat.history");
  useEffect(() => {
    if (history.data) setMessages(extractMessages(history.data));
  }, [history.data]);

  const sendMutation = useRPCMutation("chat.send");
  const abortMutation = useRPCMutation("chat.abort");

  // Listen for streaming chat events
  useGatewayEvent("chat", (payload) => {
    const msg = payload as { role?: string; content?: string; done?: boolean };
    if (msg.done) {
      setStreaming(false);
      return;
    }
    if (msg.content) {
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (last?.role === "assistant") {
          return [...prev.slice(0, -1), { ...last, content: last.content + msg.content }];
        }
        return [...prev, { role: "assistant", content: msg.content!, timestamp: Date.now() }];
      });
    }
  });

  // Auto-scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = useCallback(async () => {
    const text = input.trim();
    if (!text) return;
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: text, timestamp: Date.now() }]);
    setStreaming(true);
    try {
      await sendMutation.mutate({ message: text });
    } catch {
      setStreaming(false);
    }
  }, [input, sendMutation]);

  const abort = useCallback(() => {
    abortMutation.mutate();
    setStreaming(false);
  }, [abortMutation]);

  return (
    <div className="flex flex-col h-full">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 && (
          <div className="text-center text-muted-foreground text-sm mt-20">
            Send a message to begin
          </div>
        )}
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex gap-3 ${msg.role === "user" ? "justify-end" : ""}`}
          >
            {msg.role !== "user" && (
              <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                <IconRobot size={14} className="text-primary" />
              </div>
            )}
            <div
              className={`rounded-lg px-3 py-2 max-w-[75%] text-sm whitespace-pre-wrap ${
                msg.role === "user"
                  ? "bg-primary text-primary-foreground"
                  : "bg-card border border-border"
              }`}
            >
              {msg.content}
            </div>
            {msg.role === "user" && (
              <div className="w-7 h-7 rounded-full bg-accent flex items-center justify-center shrink-0">
                <IconUser size={14} />
              </div>
            )}
          </div>
        ))}
        {streaming && (
          <div className="flex gap-3">
            <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
              <IconRobot size={14} className="text-primary animate-pulse" />
            </div>
            <div className="rounded-lg px-3 py-2 bg-card border border-border text-sm text-muted-foreground">
              Thinking...
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="border-t border-border p-3">
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
            }}
            placeholder="Type a message..."
            className="flex-1 bg-input rounded-md px-3 py-2 text-sm outline-none placeholder:text-muted-foreground"
            disabled={streaming}
          />
          {streaming ? (
            <button onClick={abort} className="p-2 rounded-md bg-destructive text-destructive-foreground cursor-pointer">
              <IconPlayerStop size={18} />
            </button>
          ) : (
            <button onClick={send} className="p-2 rounded-md bg-primary text-primary-foreground cursor-pointer" disabled={!input.trim()}>
              <IconSend size={18} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
