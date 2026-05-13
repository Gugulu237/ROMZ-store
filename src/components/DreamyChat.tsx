import React, { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { MessageCircle, X, Send, Bot } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

const CHIP_MAP: Record<string, string> = {
  'Book Table': 'I want to book a table for a dessert party',
  'See Menu': 'What is on the dessert menu?',
  'Location': 'Where are you located?',
  'Hours': 'When are you open?',
  'Treats': 'What flavors of ice cream do you have?',
  'Order Now': 'How do I order online?',
  'Read Story': 'Who is the founder of ROMZ?',
  'View Gallery': 'Show me pictures of ROMZ',
  'Join Rewards': 'How do the rewards work?',
  'Contact Info': 'What is your phone number?',
}

const KB = [
  {
    keys: ['menu', 'food', 'eat', 'hungry', 'dessert', 'cake', 'waffle'],
    reply: `Excellent! Our **Dessert Menu** has something for every sweet tooth. We've got **NY Cheesecake**, **Classic Tiramisu**, and **Fresh Belgian Waffles**—all perfect with a scoop of ice cream. Shall I show you the menu?`,
    chips: ['See Menu', 'Order Now'],
    action: '/desserts'
  },
  {
    keys: ['ice cream', 'gelato', 'flavor', 'treat', 'sweet', 'scoop'],
    reply: `Ah, now we're talking! ROMZ has **Artisan Ice Cream** and authentic **Italian Gelato**. Whether you want a **Pistachio Gelato** or an **Oreo Monster Shake**, we've got you covered. What catches your taste?`,
    chips: ['Book Table', 'See Menu'],
    action: '/ice-creams'
  },
  {
    keys: ['vip', 'book', 'table', 'reservation', 'bottle service', 'party', 'birthday'],
    reply: `Perfect! We love hosting dessert parties. You can book a **Main Room Booth** or **Patio Seating** and pick a special package like our **Family Gelato Tub** or **Custom Birthday Cake**. I can help you reserve it right now. What day are you thinking?`,
    chips: ['Call Us'],
    action: '/contact'
  },
  {
    keys: ['location', 'where', 'address', 'find', 'mile 2', 'bamenda'],
    reply: `We're at **Mile 2, Bamenda** — right in the heart of the action. Easy to find, impossible to forget.`,
    chips: ['Hours', 'Contact Info']
  },
  {
    keys: ['hours', 'open', 'close', 'time', 'when', '24'],
    reply: `ROMZ never closes—we're **OPEN 24/7, every single day**. Whether it's a morning pastry or a 3 AM gelato craving, we're here.`,
    chips: ['Book Table', 'Location']
  },
  {
    keys: ['music', 'dj', 'dance', 'event', 'tonight', 'afrobeats', 'live', 'vibe'],
    reply: `Every day is sweet here! We have a warm café atmosphere with golden lights and the best dessert spread in town.`,
    chips: ['Book Table', 'View Gallery']
  },
  {
    keys: ['order', 'buy', 'delivery', 'cart', 'checkout', 'pay'],
    reply: `Simple as it gets: Browse the **Ice Creams** or **Desserts** menu, hit **Add**, build your cart, then click **Order** at the top. You'll check out via **WhatsApp** and get your treats fast.`,
    chips: ['See Menu', 'Treats'],
    action: '/order'
  },
  {
    keys: ['founder', 'owner', 'who owns', 'history', 'story', 'about'],
    reply: `ROMZ isn't just a shop—it's a vision. Our **Founder** built this for Bamenda, to provide a space where every bite feels like a reward. Check the **Founder page** to read the full story.`,
    chips: ['Read Story', 'View Gallery'],
    action: '/founder'
  },
  {
    keys: ['gallery', 'photos', 'pictures', 'look like', 'vibe', 'inside', 'atmosphere'],
    reply: `ROMZ has a warm, vibrant atmosphere with golden lighting and an amazing gelato display. Come visit us at Mile 2, Bamenda — open 24/7!`,
    chips: ['Find Us'],
    action: '/contact'
  },
  {
    keys: ['contact', 'phone', 'call', 'reach', 'number', 'whatsapp'],
    reply: `You can reach us **anytime, 24/7**. Check the **Contact page** for our phone and WhatsApp links, or use the **Call Now** buttons throughout the site.`,
    chips: ['Contact Info', 'Location'],
    action: '/contact'
  },
  {
    keys: ['rewards', 'points', 'loyalty', 'discount', 'free', 'signup', 'earn'],
    reply: `Join **ROMZ Rewards** and earn points on every scoop, slice, and party booking. Redeem for exclusive perks and complimentary desserts.`,
    chips: ['Join Rewards'],
    action: '/rewards'
  },
  {
    keys: ['hello', 'hi', 'hey', 'sup', 'yo', 'morning', 'evening', 'welcome'],
    reply: `Welcome to ROMZ! I'm **Romzy**—your AI Gelato Guide. I'm here to make your visit sweet—whether you need dessert recommendations, party bookings, or just want to chat. What are you craving?`,
    chips: ['Book Table', 'Read Story', 'Order Now']
  }
]

const WELCOME = {
  type: 'bot',
  text: `Welcome to ROMZ! I'm **Romzy**, your AI Gelato Guide. Here to satisfy your sweet cravings. What can I help you find?`,
  chips: ['Book Table', 'See Menu', 'Hours'],
  id: 'welcome-1'
}

const FALLBACK = {
    reply: `I didn't quite catch that! Try asking about our **menu**, **ice creams**, **tables**, or **hours**.`,
  chips: ['Treats', 'Book Table', 'See Menu'],
  action: undefined as string | undefined
}

function renderMarkdown(text: string) {
  const parts = text.split(/(\*\*.*?\*\*)/g)
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={index} className="text-romz-red font-semibold">
          {part.slice(2, -2)}
        </strong>
      )
    }
    return <span key={index}>{part}</span>
  })
}

export function RomzyChat({ 
  isOpen, 
  setIsOpen 
}: { 
  isOpen: boolean
  setIsOpen: (v: boolean | ((prev: boolean) => boolean)) => void 
}) {
  const [messages, setMessages] = useState<any[]>([])
  const [input, setInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const [mounted, setMounted] = useState(false)

  // Avoid hydration mismatch and ensure document.body exists
  useEffect(() => {
    setMounted(true)
    const saved = sessionStorage.getItem('romz_chatbot_messages')
    if (saved) {
      try {
        setMessages(JSON.parse(saved))
      } catch (e) {
        setMessages([WELCOME])
      }
    } else {
      setMessages([WELCOME])
    }
  }, [])

  useEffect(() => {
    if (messages.length > 0) {
      sessionStorage.setItem('romz_chatbot_messages', JSON.stringify(messages))
    }
    if (isOpen) {
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
      }, 100)
    }
  }, [messages, isTyping, isOpen])

  const getBotResponse = (userInput: string) => {
    const lower = userInput.toLowerCase()
    for (const item of KB) {
      if (item.keys.some(k => lower.includes(k))) {
        return item
      }
    }
    return FALLBACK
  }

  const handleSendMessage = (text: string) => {
    if (!text.trim()) return

    const userMsg = { type: 'user', text, id: Date.now().toString() }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setIsTyping(true)

    const response = getBotResponse(text)

    const delay = 600 + Math.min(response.reply.length * 8, 1800)

    setTimeout(() => {
      const botMsg = {
        type: 'bot',
        text: response.reply,
        chips: response.chips,
        action: response.action,
        id: (Date.now() + 1).toString()
      }
      setMessages(prev => [...prev, botMsg])
      setIsTyping(false)
    }, delay)
  }

  const handleChipClick = (chip: string) => {
    const phrase = CHIP_MAP[chip] || chip
    handleSendMessage(phrase)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage(input)
    }
  }

  if (!mounted) return null

  // The chat UI floating element
  const chatUI = (
    <div className="fixed bottom-6 right-6 z-[9999] flex flex-col items-end pointer-events-none">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="pointer-events-auto mb-4 flex h-[500px] max-h-[75vh] w-[340px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-romz-surface/95 backdrop-blur-xl shadow-2xl sm:w-[380px]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 bg-black/40 px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-romz-red/20 text-romz-red">
                  <Bot size={20} />
                </div>
                <div>
                  <h3 className="font-headline text-romz-ivory font-semibold tracking-tight">Romzy</h3>
                  <p className="text-xs text-romz-red">ROMZ Gelato Guide</p>
                </div>
              </div>
              <button 
                onClick={() => setIsOpen(false)}
                className="rounded-full p-2 text-white/50 hover:bg-white/10 hover:text-white transition-colors"
                aria-label="Close chat"
              >
                <X size={18} />
              </button>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-5 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-white/10">
              <div className="flex flex-col gap-4">
                {messages.map((msg) => (
                  <div key={msg.id} className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-[15px] leading-relaxed ${
                      msg.type === 'user' 
                        ? 'bg-romz-red text-white rounded-br-sm' 
                        : 'bg-white/10 text-romz-ivory rounded-bl-sm border border-white/5'
                    }`}>
                      {msg.type === 'bot' ? renderMarkdown(msg.text) : msg.text}
                      
                      {/* Action Link (Sales Nudge) */}
                      {msg.action && msg.type === 'bot' && !isTyping && (
                        <div className="mt-3 border-t border-white/10 pt-3">
                          <button
                            onClick={() => {
                              navigate(msg.action)
                              setIsOpen(false)
                            }}
                            className="inline-flex items-center font-headline text-[12px] font-bold uppercase tracking-widest text-romz-red transition-colors hover:text-white"
                          >
                            Explore <span className="ml-1 text-lg leading-none">→</span>
                          </button>
                        </div>
                      )}

                      {/* Interactive Chips for Bot Messages */}
                      {msg.chips && msg.type === 'bot' && msg === messages[messages.length - 1] && !isTyping && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {msg.chips.map((chip: string) => (
                            <button
                              key={chip}
                              onClick={() => handleChipClick(chip)}
                              className="rounded-full border border-romz-red/40 bg-romz-red/10 px-3 py-1.5 text-xs font-medium text-romz-red transition-colors hover:bg-romz-red/20"
                            >
                              {chip}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                
                {/* Typing Indicator */}
                {isTyping && (
                  <div className="flex justify-start">
                    <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm bg-white/10 px-4 py-4 border border-white/5">
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-white/40" style={{ animationDelay: '0ms' }}></span>
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-white/40" style={{ animationDelay: '150ms' }}></span>
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-white/40" style={{ animationDelay: '300ms' }}></span>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            </div>

            {/* Input Area */}
            <div className="border-t border-white/10 bg-black/20 p-4">
              <div className="relative flex items-center">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask Romzy anything..."
                  className="w-full rounded-full border border-white/15 bg-white/5 py-3 pl-5 pr-12 text-sm text-romz-ivory placeholder-white/40 outline-none transition-all focus:border-romz-red/50 focus:bg-white/10"
                />
                <button
                  onClick={() => handleSendMessage(input)}
                  disabled={!input.trim() || isTyping}
                  className="absolute right-2 flex h-8 w-8 items-center justify-center rounded-full bg-romz-red text-white transition-transform disabled:opacity-50 hover:scale-105 active:scale-95"
                  aria-label="Send message"
                >
                  <Send size={14} className="ml-0.5" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Trigger Button (Hidden on mobile) */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(!isOpen)}
        className="pointer-events-auto relative hidden h-14 w-14 items-center justify-center rounded-full bg-romz-red text-white shadow-lg shadow-romz-red/20 md:flex"
      >
        <AnimatePresence mode="wait">
          {isOpen ? (
            <motion.div
              key="close"
              initial={{ opacity: 0, rotate: -90 }}
              animate={{ opacity: 1, rotate: 0 }}
              exit={{ opacity: 0, rotate: 90 }}
              transition={{ duration: 0.2 }}
            >
              <X size={24} />
            </motion.div>
          ) : (
            <motion.div
              key="chat"
              initial={{ opacity: 0, rotate: 90 }}
              animate={{ opacity: 1, rotate: 0 }}
              exit={{ opacity: 0, rotate: -90 }}
              transition={{ duration: 0.2 }}
            >
              <MessageCircle size={24} />
            </motion.div>
          )}
        </AnimatePresence>
        
        {/* Unread dot simulation */}
        {!isOpen && messages.length <= 1 && (
          <span className="absolute right-0 top-0 flex h-4 w-4 items-center justify-center rounded-full border-2 border-romz-bg bg-white text-[9px] font-bold text-romz-red">
            1
          </span>
        )}
      </motion.button>
    </div>
  )

  return createPortal(chatUI, document.body)
}
