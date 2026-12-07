import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Camera, Image as ImageIcon, Send } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Textarea } from '../components/ui/textarea';
import Header from '../components/layout/Header';
import { ChatProvider, useChat } from '../contexts/ChatContext';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { useEffect, useState, useRef } from 'react';
import CameraCapture from '../components/CameraCapture';

function ChatViewContent() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { loadSession, currentSession, sendMessage } = useChat();
  const [inputText, setInputText] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingSession, setLoadingSession] = useState(true);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!id) {
      setLoadingSession(false);
      return;
    }

    let active = true;
    setLoadingSession(true);
    setError('');
    loadSession(id)
      .catch((err) => {
        if (active) setError(err.response?.data?.detail || 'Failed to load this chat');
      })
      .finally(() => {
        if (active) setLoadingSession(false);
      });

    return () => {
      active = false;
    };
  }, [id, loadSession]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSendMessage = async () => {
    if (!selectedImage && !inputText.trim()) return;
    setLoading(true);
    setError('');
    try {
      await sendMessage(inputText, selectedImage);
      setInputText('');
      setSelectedImage(null);
    } catch (err: any) {
      setError(err.response?.data?.detail || err.message || 'Failed to send message');
    } finally {
      setLoading(false);
      setTimeout(scrollToBottom, 100);
    }
  };

  if (!currentSession && loadingSession) {
    return (
      <div className="min-h-screen flex items-center justify-center" role="status">
        Loading chat...
      </div>
    );
  }

  if (!currentSession) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-green-50 to-white dark:from-gray-900 dark:to-gray-950 flex flex-col">
        <Header />
        <main className="flex-1 container mx-auto px-4 py-8 flex items-center justify-center">
          <Card className="p-8 border-green-100 dark:border-green-800 dark:bg-gray-800 text-center">
            <h3 className="text-green-900 dark:text-green-100 mb-2">Chat Not Found</h3>
            <p className="text-neutral-600 dark:text-neutral-400 mb-6">
              {error || "This chat session doesn't exist or has been deleted."}
            </p>
            <Button onClick={() => navigate('/chat-history')} className="bg-green-600 hover:bg-green-700">
              Back to History
            </Button>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="chat-viewport bg-gradient-to-b from-green-50 to-white dark:from-gray-900 dark:to-gray-950 flex flex-col">
      <Header />

      <main className="chat-layout flex-1 w-full px-4 py-6 flex flex-col">
        {/* Back Button */}
        <div className="chat-content-width mb-4">
          <Button variant="ghost" onClick={() => navigate('/chat-history')} className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Back to History
          </Button>
        </div>

        {/* Chat Messages */}
        <div className="chat-transcript flex-1 overflow-y-auto mb-4">
          <div className="chat-content-width chat-message-column space-y-4">
            {currentSession.messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {message.type === 'user' ? (
                <Card className="max-w-[80%] p-4 bg-green-600 border-green-600 text-white">
                  {message.text && <p className="text-sm">{message.text}</p>}
                  {message.image && (
                    <div className="mt-2 rounded-lg overflow-hidden">
                      <ImageWithFallback
                        src={message.image}
                        alt="Uploaded plant"
                        className="w-full h-auto max-w-xs"
                      />
                    </div>
                  )}
                  {message.hasImage && !message.image && (
                    <p className="text-sm">Plant image analyzed</p>
                  )}
                </Card>
              ) : (
                <Card className="max-w-[85%] p-5 border-green-100 dark:border-green-800 bg-white dark:bg-gray-800">
                  {message.text && <p className="text-sm text-neutral-700 dark:text-neutral-300 mb-3">{message.text}</p>}
                  {message.diagnosis && (
                    <div className="space-y-4">
                      <div>
                        <div className="inline-block bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 px-3 py-1 rounded-full text-sm mb-3">
                          Disease Detected
                        </div>
                        <h3 className="text-green-900 dark:text-green-100 mb-1">{message.diagnosis.disease}</h3>
                      </div>

                      <div>
                        <h4 className="text-sm text-neutral-700 dark:text-neutral-300 mb-2">Symptoms:</h4>
                        <ul className="space-y-1">
                          {message.diagnosis.symptoms.map((symptom, idx) => (
                            <li key={idx} className="text-sm text-neutral-600 dark:text-neutral-400 flex items-start">
                              <span className="text-green-600 dark:text-green-400 mr-2">•</span>
                              {symptom}
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <h4 className="text-sm text-neutral-700 dark:text-neutral-300 mb-2">Recommended Treatment:</h4>
                        <ul className="space-y-1">
                          {message.diagnosis.treatment.map((step, idx) => (
                            <li key={idx} className="text-sm text-neutral-600 dark:text-neutral-400 flex items-start">
                              <span className="text-green-600 dark:text-green-400 mr-2">{idx + 1}.</span>
                              {step}
                            </li>
                          ))}
                        </ul>
                      </div>
                      {message.diagnosis.prevention?.length ? (
                        <div>
                          <h4 className="text-sm text-neutral-700 dark:text-neutral-300 mb-2">Prevention:</h4>
                          <ul className="space-y-1">
                            {message.diagnosis.prevention.map((step, idx) => (
                              <li key={idx} className="text-sm text-neutral-600 dark:text-neutral-400">
                                <span className="text-green-600 dark:text-green-400 mr-2">•</span>
                                {step}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                      {message.diagnosis.expertAdvice && (
                        <p className="text-sm text-neutral-600 dark:text-neutral-400">{message.diagnosis.expertAdvice}</p>
                      )}
                    </div>
                  )}
                </Card>
              )}
            </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Continue Chat Input */}
        <Card className="chat-composer border-green-100 dark:border-green-800 dark:bg-gray-800 shadow-lg">
          {selectedImage && (
            <div className="p-4 border-b border-green-100 dark:border-green-800">
              <div className="relative inline-block">
                <ImageWithFallback
                  src={selectedImage}
                  alt="Selected"
                  className="h-20 w-20 object-cover rounded-lg"
                />
                <button
                  onClick={() => setSelectedImage(null)}
                  className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600"
                >
                  ×
                </button>
              </div>
            </div>
          )}

          <div className="p-4 flex gap-2">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleImageSelect}
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
            />

            <Button
              variant="outline"
              size="icon"
              onClick={() => fileInputRef.current?.click()}
              className="flex-shrink-0 border-green-200 dark:border-green-700 hover:bg-green-50 dark:hover:bg-green-900/20"
            >
              <ImageIcon className="h-5 w-5 text-green-600 dark:text-green-400" />
            </Button>

            <Button
              variant="outline"
              size="icon"
              onClick={() => setShowCamera(true)}
              className="flex-shrink-0 border-green-200 dark:border-green-700 hover:bg-green-50 dark:hover:bg-green-900/20"
            >
              <Camera className="h-5 w-5 text-green-600 dark:text-green-400" />
            </Button>

            <Textarea
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Continue the conversation..."
              className="flex-1 min-h-[44px] max-h-32 resize-none border-green-200 dark:border-green-700 focus:border-green-500 dark:focus:border-green-500 dark:bg-gray-900 dark:text-white"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
            />

            <Button
              onClick={handleSendMessage}
              disabled={loading || (!selectedImage && !inputText.trim())}
              className="flex-shrink-0 bg-green-600 hover:bg-green-700"
              size="icon"
            >
              <Send className="h-5 w-5" />
            </Button>
          </div>
        </Card>

        {showCamera && (
          <CameraCapture
            onClose={() => setShowCamera(false)}
            onCapture={(image) => {
              setSelectedImage(image);
              setShowCamera(false);
            }}
          />
        )}
      </main>
    </div>
  );
}

export default function ChatView() {
  return (
    <ChatProvider>
      <ChatViewContent />
    </ChatProvider>
  );
}