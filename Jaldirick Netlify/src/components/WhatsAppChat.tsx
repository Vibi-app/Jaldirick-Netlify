/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from "react";
import { 
  Phone, 
  Video, 
  MoreVertical, 
  ArrowLeft, 
  Smile, 
  Paperclip, 
  Mic, 
  Send,
  CheckCheck
} from "lucide-react";
import { Message } from "../types";

interface WhatsAppChatProps {
  avatar: string;
  name: string;
  status: string;
  messages: Message[];
  inputValue: string;
  onInputChange: (val: string) => void;
  onSend: () => void;
  placeholderText?: string;
  inputDisabled?: boolean;
  onSuggestedClick?: (text: string) => void;
  suggestedAction?: string;
  customActionArea?: React.ReactNode;
}

export const WhatsAppChat: React.FC<WhatsAppChatProps> = ({
  avatar,
  name,
  status,
  messages,
  inputValue,
  onInputChange,
  onSend,
  placeholderText = "Type a message",
  inputDisabled = false,
  onSuggestedClick,
  suggestedAction,
  customActionArea
}) => {
  const chatBodyRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to the bottom of the chat on new messages
  useEffect(() => {
    if (chatBodyRef.current) {
      chatBodyRef.current.scrollTo({
        top: chatBodyRef.current.scrollHeight,
        behavior: "smooth"
      });
    }
  }, [messages]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !inputDisabled && inputValue.trim()) {
      onSend();
    }
  };

  return (
    <div id="whatsapp-chat-container" className="flex flex-col h-full w-full bg-[#efeae2] rounded-xl overflow-hidden shadow-2xl border border-slate-300 relative font-sans">
      
      {/* WhatsApp Header */}
      <div className="bg-[#075e54] text-white px-3 py-2.5 flex items-center justify-between shadow-md shrink-0">
        <div className="flex items-center gap-2">
          <ArrowLeft className="w-5 h-5 cursor-pointer text-white/80 hover:text-white" />
          <div className="relative">
            <img 
              src={avatar} 
              alt={name} 
              className="w-10 h-10 rounded-full object-cover border border-white/20"
              referrerPolicy="no-referrer"
            />
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-[#25d366] border-2 border-[#075e54] rounded-full"></span>
          </div>
          <div className="flex flex-col">
            <span className="font-semibold text-sm leading-tight">{name}</span>
            <span className="text-[11px] text-emerald-100">{status}</span>
          </div>
        </div>
        
        {/* Call & Video Action Icons */}
        <div className="flex items-center gap-4 text-white/90">
          <Video className="w-4.5 h-4.5 cursor-pointer hover:text-white" />
          <Phone className="w-4 h-4 cursor-pointer hover:text-white" />
          <MoreVertical className="w-4.5 h-4.5 cursor-pointer hover:text-white" />
        </div>
      </div>

      {/* Chat Messages Body with WhatsApp Style Wallpaper */}
      <div 
        ref={chatBodyRef}
        className="flex-1 overflow-y-auto p-4 space-y-3 flex flex-col scrollbar-thin scrollbar-thumb-slate-400 chat-bg"
      >
        {/* Chat Encrypted Notification Badge */}
        <div className="self-center bg-[#ffeecf] text-[#54656f] text-[10px] px-3 py-1.5 rounded-md shadow-sm border border-[#e1d5bb] max-w-[85%] text-center leading-normal mb-2 select-none">
          🔒 Messages are end-to-end encrypted. No one outside of this chat, not even WhatsApp, can read them.
        </div>

        {/* Rendered Messages */}
        {messages.map((msg) => {
          const isOutgoing = msg.sender === "P" || msg.sender === "D";
          return (
            <div 
              key={msg.id}
              className={`flex flex-col max-w-[80%] ${
                isOutgoing ? "self-end items-end" : "self-start items-start"
              }`}
            >
              <div 
                className={`relative p-2.5 rounded-lg shadow-sm text-xs leading-relaxed ${
                  isOutgoing 
                    ? "bubble-out text-[#111b21] rounded-tr-none" 
                    : "bubble-in text-[#111b21] rounded-tl-none border border-slate-100"
                }`}
              >
                {/* Speech Bubble Tail for a premium realistic touch */}
                {isOutgoing ? (
                  <div className="absolute top-0 right-[-6px] w-0 h-0 border-t-[8px] border-t-[#DCF8C6] border-r-[8px] border-r-transparent"></div>
                ) : (
                  <div className="absolute top-0 left-[-6px] w-0 h-0 border-t-[8px] border-t-[#ffffff] border-l-[8px] border-l-transparent"></div>
                )}

                {/* Message Text / Location / Card Content */}
                {msg.type === "text" && (
                  <p className="whitespace-pre-line text-slate-900">{msg.text}</p>
                )}

                {msg.type === "location" && msg.locationCoords && (
                  <div className="flex flex-col gap-2 min-w-[200px]">
                    <div className="font-semibold text-emerald-700 flex items-center gap-1">
                      📍 Location Shared
                    </div>
                    <div className="bg-slate-100 p-2 rounded border border-slate-200 text-[11px] font-mono flex flex-col">
                      <span className="font-sans font-bold text-slate-800">{msg.text}</span>
                      <span className="text-slate-500 text-[10px]">
                        Latitude: {msg.locationCoords.lat.toFixed(4)}
                      </span>
                      <span className="text-slate-500 text-[10px]">
                        Longitude: {msg.locationCoords.lng.toFixed(4)}
                      </span>
                    </div>
                  </div>
                )}

                {/* Chat Metadata Bottom line */}
                <div className="flex items-center justify-end gap-1 mt-1 select-none">
                  <span className="text-[9px] text-[#667781] font-sans">{msg.timestamp}</span>
                  {isOutgoing && (
                    <CheckCheck className="w-3.5 h-3.5 text-[#53bdeb]" />
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {/* Custom Action Area (e.g. glowing cards, quick replies inside chat body) */}
        {customActionArea && (
          <div className="w-full py-2 shrink-0 animate-fade-in">
            {customActionArea}
          </div>
        )}
      </div>

      {/* Suggested Quick Action Indicator (Draft box helper to let users interact easily) */}
      {suggestedAction && onSuggestedClick && (
        <div className="bg-[#f0f2f5] px-3 py-2 border-t border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-1.5 text-xs text-slate-600">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-wa-teal animate-pulse"></span>
            <span>Suggested response available</span>
          </div>
          <button 
            onClick={() => onSuggestedClick(suggestedAction)}
            className="text-xs bg-[#128c7e] hover:bg-[#075e54] text-white px-3 py-1.5 rounded-full font-semibold transition shadow-sm active:scale-95"
          >
            Draft "{suggestedAction}"
          </button>
        </div>
      )}

      {/* WhatsApp Message Input Bar */}
      <div className="bg-[#f0f2f5] px-3 py-2 flex items-center gap-2.5 border-t border-slate-200 shrink-0">
        <Smile className="w-6 h-6 text-[#54656f] cursor-pointer hover:text-slate-700" />
        <Paperclip className="w-5.5 h-5.5 text-[#54656f] rotate-45 cursor-pointer hover:text-slate-700" />
        
        <input 
          type="text"
          value={inputValue}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={inputDisabled ? "Response locked for simulation flow" : placeholderText}
          disabled={inputDisabled}
          className="flex-1 bg-white text-slate-800 text-sm py-2 px-3.5 rounded-lg outline-none border border-white focus:border-slate-300 transition placeholder:text-slate-400"
        />

        {inputValue.trim() ? (
          <button 
            onClick={onSend}
            disabled={inputDisabled}
            className="bg-[#00a884] text-white p-2 rounded-full cursor-pointer hover:bg-[#008f72] active:scale-95 transition disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
          </button>
        ) : (
          <Mic className="w-5.5 h-5.5 text-[#54656f] cursor-pointer hover:text-slate-700" />
        )}
      </div>

    </div>
  );
};
