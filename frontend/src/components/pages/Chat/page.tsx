"use client"

import { useEffect, useRef, useState } from "react"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { useVoicePipeline } from "@/hooks/use-voice-pipeline"
import { ChatMessages } from "./ChatMessages"
import { ChatComposer } from "./ChatComposer"

export type ChatMessage = {
  role: "user" | "model"
  text: string
}

export default function ChatContainerPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [voiceError, setVoiceError] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  //  Voice pipeline
  const voice = useVoicePipeline({
    onTranscriptReady: async (transcript) => {
      //  Add user message
      const userMsg: ChatMessage = { role: "user", text: transcript }
      setMessages((prev) => [...prev, userMsg])

      //  Get AI response (use functional update to get latest messages)
      const response = await sendToAgent(transcript, [...messages, userMsg])

      //  Add AI message
      setMessages((prev) => [...prev, { role: "model", text: response }])

      return response
    },
    onError: (error) => {
      console.error("Voice error:", error)
      setVoiceError(`Lỗi giọng nói: ${error.message}`)
    },
  })

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  //  Helper function to send message to agent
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
    })

    if (!res.body) throw new Error("No response body")

    const reader = res.body.getReader()
    const decoder = new TextDecoder()

    let accumulated = ""
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      accumulated += decoder.decode(value, { stream: true })
    }

    return accumulated
  }

  async function handleSend() {
    const question = input.trim()
    if (!question || loading) return

    const userMsg: ChatMessage = { role: "user", text: question }
    const updatedHistory = [...messages, userMsg]

    setMessages(updatedHistory)
    setInput("")
    setLoading(true)

    //  Placeholder for AI reply, will be streamed in
    setMessages((prev) => [...prev, { role: "model", text: "" } as ChatMessage])

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          chatHistory: messages,
        }),
      })

      if (!res.body) throw new Error("No response body")

      const reader = res.body.getReader()
      const decoder = new TextDecoder()

      let accumulated = ""
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        accumulated += decoder.decode(value, { stream: true })

        setMessages((prev) => {
          const updated = [...prev]
          updated[updated.length - 1] = {
            role: "model",
            text: accumulated,
          }
          return updated
        })
      }
    } catch {
      setMessages((prev) => {
        const updated = [...prev]
        updated[updated.length - 1] = {
          role: "model",
          text: "Đã xảy ra lỗi. Vui lòng thử lại.",
        }
        return updated
      })
    } finally {
      setLoading(false)
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  function handleVoiceToggle() {
    setVoiceError(null)
    console.log("Toggle voice - current state:", voice.state)
    voice.toggleVoice()
  }

  return (
    <div className="flex h-screen flex-col">
      <FeedbackMessage className="px-4 pt-3">{voiceError}</FeedbackMessage>
      <ChatMessages
        messages={messages}
        loading={loading}
        bottomRef={bottomRef}
      />
      <ChatComposer
        voice={voice}
        input={input}
        loading={loading}
        onInputChange={setInput}
        onKeyDown={handleKeyDown}
        onVoiceToggle={handleVoiceToggle}
        onSend={handleSend}
      />
    </div>
  )
}
