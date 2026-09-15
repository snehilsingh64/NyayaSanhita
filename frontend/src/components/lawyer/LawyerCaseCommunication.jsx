import { useState, useEffect, useRef } from 'react';
import { api } from '../../services/api';

export default function LawyerCaseCommunication({ caseId, currentUser }) {
  const [messages, setMessages] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [selectedReceiverId, setSelectedReceiverId] = useState(null);
  const [messageText, setMessageText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const messagesEndRef = useRef(null);

  const loadCommunicationData = async () => {
    try {
      setError('');
      const [messagesData, contactsData] = await Promise.all([
        api.messages(caseId),
        api.whatsappContacts(caseId),
      ]);

      const loadedContacts = contactsData.contacts || [];
      setMessages(messagesData.messages || []);
      setContacts(loadedContacts);

      // Default to the first contact (usually the Client) if none selected yet
      setSelectedReceiverId((prev) => {
        if (prev && loadedContacts.some((c) => c.user_id === prev)) {
          return prev;
        }
        return loadedContacts[0]?.user_id || null;
      });
    } catch (err) {
      setError(err.message || 'Failed to load case communication.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!caseId) return;
    setLoading(true);
    loadCommunicationData();
  }, [caseId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, selectedReceiverId]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!selectedReceiverId || !messageText.trim() || sending) return;

    try {
      setSending(true);
      setError('');
      await api.sendMessage(caseId, {
        receiverId: Number(selectedReceiverId),
        messageText: messageText.trim(),
      });
      setMessageText('');
      // Reload messages
      const updatedMessages = await api.messages(caseId);
      setMessages(updatedMessages.messages || []);
    } catch (err) {
      setError(err.message || 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const selectedContact = contacts.find((c) => c.user_id === selectedReceiverId);

  // Filter messages between the current user and the selected contact
  const conversationMessages = messages.filter((msg) => {
    if (!selectedReceiverId) return true;
    return (
      (msg.sender_id === currentUser.user_id && msg.receiver_id === selectedReceiverId) ||
      (msg.sender_id === selectedReceiverId && msg.receiver_id === currentUser.user_id)
    );
  });

  const formatMessageTime = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <section aria-labelledby="communication-heading" className="bg-white rounded-lg border border-slate-200 overflow-hidden shadow-sm">
      {/* Communication Header */}
      <div className="p-4 border-b border-slate-200 bg-white">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path>
              </svg>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800" id="communication-heading">
                Case Communication
              </h2>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Confidential Case Communication • Communication limited to authorized case participants.
            </p>
          </div>

          {/* Participant Selector Tabs */}
          {contacts.length > 0 && (
            <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 shrink-0 text-xs" role="tablist">
              {contacts.map((contact) => {
                const isSelected = contact.user_id === selectedReceiverId;
                return (
                  <button
                    key={contact.user_id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setSelectedReceiverId(contact.user_id)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-white text-slate-900 shadow-sm border border-slate-200/60'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span className={`inline-block w-1.5 h-1.5 rounded-full ${contact.role === 'Client' ? 'bg-emerald-500' : 'bg-indigo-500'}`}></span>
                    <span>{contact.role === 'Client' ? 'Client' : 'Legal Advisor'} ({contact.full_name})</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border-b border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      {/* Chat Conversation Timeline */}
      <div className="p-4 bg-slate-50/50 space-y-3.5 max-h-72 overflow-y-auto text-xs" data-purpose="chat-messages-container">
        {loading ? (
          <div className="py-6 text-center text-slate-400 text-xs">
            Loading messages...
          </div>
        ) : conversationMessages.length === 0 ? (
          <div className="py-8 text-center text-slate-400 text-xs">
            <p className="font-medium text-slate-600 mb-1">No messages recorded yet</p>
            <p className="text-[11px]">
              {selectedContact
                ? `Send a confidential private message to ${selectedContact.full_name} below.`
                : 'No authorized participant available for messaging.'}
            </p>
          </div>
        ) : (
          conversationMessages.map((msg) => {
            const isMine = msg.sender_id === currentUser.user_id;
            return (
              <div
                key={msg.message_id}
                className={`flex flex-col ${isMine ? 'items-end max-w-lg ml-auto' : 'items-start max-w-lg'}`}
              >
                <div className={`flex items-baseline gap-2 mb-1 ${isMine ? 'pr-1' : 'pl-1'}`}>
                  {isMine ? (
                    <>
                      <span className="text-[10px] text-slate-500">
                        {formatMessageTime(msg.sent_at)}
                      </span>
                      <span className="font-semibold text-blue-900 text-[11px]">
                        Adv. {currentUser.full_name} (You)
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="font-semibold text-slate-800 text-[11px]">
                        {msg.sender_name} ({selectedContact?.role || 'Participant'})
                      </span>
                      <span className="text-[10px] text-slate-500">
                        {formatMessageTime(msg.sent_at)}
                      </span>
                    </>
                  )}
                </div>
                <div
                  className={`px-3.5 py-2.5 rounded-2xl shadow-xs leading-relaxed break-words whitespace-pre-wrap ${
                    isMine
                      ? 'bg-blue-600 text-white rounded-tr-sm'
                      : 'bg-white border border-slate-200 text-slate-800 rounded-tl-sm'
                  }`}
                >
                  {msg.message_text}
                </div>
                {isMine && (
                  <span className="text-[9px] text-slate-400 mt-0.5 pr-1">
                    {msg.is_read ? '✓ Read' : '✓ Sent'}
                  </span>
                )}
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* In-App Text-Only Message Composer */}
      <div className="p-3.5 bg-white border-t border-slate-200">
        {contacts.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-2">
            No active participants available to receive in-app messages.
          </p>
        ) : (
          <form className="space-y-2" onSubmit={handleSendMessage}>
            <label className="sr-only" htmlFor="chat-message-input">
              Type message to {selectedContact?.full_name || 'Participant'}
            </label>
            <div className="relative rounded-md shadow-xs">
              <textarea
                id="chat-message-input"
                rows="2"
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                maxLength={5000}
                placeholder={
                  selectedContact
                    ? `Type a confidential message to ${selectedContact.full_name}...`
                    : 'Type a message...'
                }
                className="block w-full rounded-md border-slate-300 text-xs focus:border-blue-600 focus:ring-blue-600 placeholder-slate-400 resize-none"
                disabled={sending || !selectedReceiverId}
              ></textarea>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
              <p className="text-[11px] text-slate-500">
                Text-only messaging. For scanned documents, affidavits, or evidence exchange, please use the WhatsApp channel below.
              </p>
              <button
                type="submit"
                disabled={sending || !messageText.trim() || !selectedReceiverId}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-md bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 text-white font-semibold text-xs transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-blue-600 shrink-0"
              >
                <span>{sending ? 'Sending...' : 'Send Message'}</span>
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path d="M14 5l7 7m0 0l-7 7m7-7H3" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path>
                </svg>
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
