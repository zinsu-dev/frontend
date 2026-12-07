import { createContext, useCallback, useContext, useRef, useState, ReactNode } from 'react';
import { getChatSession, sendChat } from '../api';

export interface Message {
  id: string;
  type: 'user' | 'ai';
  text?: string;
  image?: string;
  hasImage?: boolean;
  diagnosis?: {
    disease: string;
    symptoms: string[];
    treatment: string[];
    prevention?: string[];
    expertAdvice?: string;
  };
  contextRelated?: boolean;
  timestamp: Date;
}

export interface ChatSession {
  id: string;
  messages: Message[];
  thumbnail?: string;
  date: Date;
}

interface ChatContextType {
  sessions: ChatSession[];
  currentSession: ChatSession | null;
  createNewSession: () => string;
  addMessage: (message: Message) => void;
  loadSession: (sessionId: string) => Promise<void>;
  sendMessage: (text: string, image?: string | null) => Promise<void>;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

function mapServerMessage(message: any): Message {
  const diagnosis = message.diagnosis;
  return {
    id: message.id,
    type: message.type === 'user' ? 'user' : 'ai',
    text: message.text,
    image: message.image,
    hasImage: message.has_image || Boolean(message.image),
    diagnosis: diagnosis
      ? {
          disease: diagnosis.predicted_class || diagnosis.disease || 'Unknown',
          symptoms: diagnosis.symptoms || [],
          treatment: diagnosis.treatment || [],
          prevention: diagnosis.prevention || [],
          expertAdvice: diagnosis.expert_advice,
        }
      : undefined,
    contextRelated: message.context_related,
    timestamp: new Date(message.timestamp),
  };
}

export function ChatProvider({ children }: { children: ReactNode }) {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSession, setCurrentSession] = useState<ChatSession | null>(null);
  const currentSessionRef = useRef<ChatSession | null>(null);

  const createNewSession = () => {
    const newSession: ChatSession = {
      id: crypto.randomUUID(),
      messages: [],
      date: new Date(),
    };
    currentSessionRef.current = newSession;
    setCurrentSession(newSession);
    return newSession.id;
  };

  const addMessage = (message: Message) => {
    const session = currentSessionRef.current ?? {
      id: Date.now().toString(),
      messages: [],
      date: new Date(),
    };
    const updated = {
      ...session,
      messages: [...session.messages, message],
      thumbnail: message.image || session.thumbnail,
    };

    currentSessionRef.current = updated;
    setCurrentSession(updated);
    setSessions(prevSessions => {
      const existingIndex = prevSessions.findIndex(item => item.id === updated.id);
      if (existingIndex < 0) {
        return [...prevSessions, updated];
      }

      const newSessions = [...prevSessions];
      newSessions[existingIndex] = updated;
      return newSessions;
    });
  };

  const loadSession = useCallback(async (sessionId: string) => {
    const response = await getChatSession(sessionId);
    const session: ChatSession = {
      id: response.data.id,
      date: new Date(response.data.date),
      messages: response.data.messages.map(mapServerMessage),
    };

    currentSessionRef.current = session;
    setCurrentSession(session);
    setSessions(previous => {
      const existingIndex = previous.findIndex(item => item.id === session.id);
      if (existingIndex < 0) return [...previous, session];
      const updated = [...previous];
      updated[existingIndex] = session;
      return updated;
    });
  }, []);

  const sendMessage = async (text: string, image?: string | null) => {
    const messageText = text.trim();
    if (!messageText && !image) return;

    let session = currentSessionRef.current;
    if (!session) {
      createNewSession();
      session = currentSessionRef.current;
    }

    addMessage({
      id: crypto.randomUUID(),
      type: 'user',
      text: messageText || undefined,
      image: image || undefined,
      hasImage: Boolean(image),
      timestamp: new Date(),
    });

    let response;
    if (image) {
      const [metadata, encoded] = image.split(',');
      const mime = metadata.match(/data:(.*?);base64/)?.[1];
      if (!mime || !encoded) {
        throw new Error('The selected image could not be read. Please choose it again.');
      }

      const binary = atob(encoded);
      const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
      const formData = new FormData();
      formData.append('session_id', session.id);
      if (messageText) formData.append('message', messageText);
      formData.append('image', new File([bytes], 'plant-image', { type: mime }));
      response = await sendChat(formData);
    } else {
      response = await sendChat({ session_id: session.id, message: messageText });
    }

    addMessage(mapServerMessage(response.data.assistant_message));
  };

  return (
    <ChatContext.Provider value={{
      sessions,
      currentSession,
      createNewSession,
      addMessage,
      loadSession,
      sendMessage,
    }}>
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const context = useContext(ChatContext);
  if (context === undefined) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
}
