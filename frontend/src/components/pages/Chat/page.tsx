"use client";

import { useEffect, useRef, useState } from "react";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import {
    Message as MessageUI,
    MessageAvatar,
    MessageContent,
} from "@/components/ui/message";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { VoiceButton, VoiceStatus } from "@/src/components/ui/voice-button";
import { AudioVisualizer } from "@/src/components/ui/audio-visualizer";
import { useVoicePipeline } from "@/hooks/use-voice-pipeline";
import ReactMarkdown from "react-markdown";

export type ChatMessage = {
    role: "user" | "model";
    text: string;
};

export default function ChatContainerPage() {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const bottomRef = useRef<HTMLDivElement>(null);

    // Voice pipeline
    const voice = useVoicePipeline({
        onTranscriptReady: async (transcript) => {
            // Add user message
            const userMsg: ChatMessage = { role: "user", text: transcript };
            setMessages((prev) => [...prev, userMsg]);

            // Get AI response (use functional update to get latest messages)
            const response = await sendToAgent(
                transcript,
                [...messages, userMsg]
            );

            // Add AI message
            setMessages((prev) => [
                ...prev,
                { role: "model", text: response },
            ]);

            return response;
        },
        onError: (error) => {
            console.error("Voice error:", error);
            alert(`Lỗi giọng nói: ${error.message}`);
        },
    });

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    // Helper function to send message to agent
    async function sendToAgent(
        question: string,
        chatHistory: ChatMessage[]
    ): Promise<string> {
        const res = await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                question,
                chatHistory,
            }),
        });

        if (!res.body) throw new Error("No response body");

        const reader = res.body.getReader();
        const decoder = new TextDecoder();

        let accumulated = "";
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            accumulated += decoder.decode(value, { stream: true });
        }

        return accumulated;
    }

    async function handleSend() {
        const question = input.trim();
        if (!question || loading) return;

        const userMsg: ChatMessage = { role: "user", text: question };
        const updatedHistory = [...messages, userMsg];

        setMessages(updatedHistory);
        setInput("");
        setLoading(true);

        // Placeholder for AI reply, will be streamed in
        setMessages((prev) => [
            ...prev,
            { role: "model", text: "" } as ChatMessage,
        ]);

        try {
            const res = await fetch("/api/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    question,
                    chatHistory: messages,
                }),
            });

            if (!res.body) throw new Error("No response body");

            const reader = res.body.getReader();
            const decoder = new TextDecoder();

            let accumulated = "";
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                accumulated += decoder.decode(value, { stream: true });

                setMessages((prev) => {
                    const updated = [...prev];
                    updated[updated.length - 1] = {
                        role: "model",
                        text: accumulated,
                    };
                    return updated;
                });
            }
        } catch {
            setMessages((prev) => {
                const updated = [...prev];
                updated[updated.length - 1] = {
                    role: "model",
                    text: "Đã xảy ra lỗi. Vui lòng thử lại.",
                };
                return updated;
            });
        } finally {
            setLoading(false);
        }
    }

    function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    }

    function handleVoiceToggle() {
        console.log("Toggle voice - current state:", voice.state);
        voice.toggleVoice();
    }

    return (
        <div className="flex h-screen flex-col">
            {/* Message list */}
            <div className="flex-1 overflow-y-auto m-4">
                <div className="mx-auto flex flex-col gap-4 p-4">
                    {messages.map((msg, i) => {
                        const isUser = msg.role === "user";
                        return (
                            <MessageUI key={i} align={isUser ? "end" : "start"}>
                                <MessageAvatar>
                                    <Avatar>
                                        {isUser ? (
                                            <AvatarImage
                                                src="/images/avatar/user_avatar.png"
                                                alt="@User"
                                                className="border-[1.5px] border-teal-900 bg-teal-600"
                                            />
                                        ) : (
                                            <AvatarImage
                                                src="/images/avatar/AI_avatar.png"
                                                alt="@Unity"
                                                className="border-[1.5px] border-teal-900 bg-teal-600"
                                            />
                                        )}
                                    </Avatar>
                                </MessageAvatar>
                                <MessageContent>
                                    <Bubble variant={isUser ? "default" : "muted"}>
                                        <BubbleContent>
                                            {msg.text ? (
                                                isUser ? (
                                                    msg.text
                                                ) : (
                                                    <ReactMarkdown>{msg.text}</ReactMarkdown>
                                                )
                                            ) : loading && i === messages.length - 1 ? (
                                                <span className="animate-pulse text-muted-foreground">
                                                    Đang trả lời...
                                                </span>
                                            ) : null}
                                        </BubbleContent>
                                    </Bubble>
                                </MessageContent>
                            </MessageUI>
                        );
                    })}
                    <div ref={bottomRef} />
                </div>
            </div>

            {/* Voice controls - shown when voice is active */}
            {voice.isActive && (
                <div className="border-t bg-muted/30 px-4 py-3">
                    <div className="mx-auto flex max-w-2xl flex-col gap-3">
                        <VoiceStatus
                            state={voice.state}
                            transcript={voice.currentTranscript}
                        />
                        {voice.state === "user-speaking" && (
                            <AudioVisualizer
                                isActive={true}
                                audioLevel={voice.audioLevel}
                            />
                        )}
                    </div>
                </div>
            )}

            {/* Input bar */}
            <div className="border-t bg-background px-4 py-4 mt-2">
                <div className="mx-auto flex max-w-2xl gap-2">
                    {/* Voice button */}
                    <VoiceButton
                        state={voice.state}
                        onClick={handleVoiceToggle}
                        disabled={loading || !voice.canToggle}
                    />

                    {/* Text input */}
                    <Input
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Nhập câu hỏi..."
                        disabled={loading || voice.isActive}
                        className="flex-1"
                    />

                    {/* Send button */}
                    <Button
                        onClick={handleSend}
                        disabled={loading || !input.trim() || voice.isActive}
                    >
                        Gửi
                    </Button>
                </div>
            </div>
        </div>
    );
}
