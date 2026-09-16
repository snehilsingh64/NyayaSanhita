import { useState, useEffect, useRef, useMemo } from 'react';
import { api } from '../../services/api';

export default function LawyerCaseCommunication({
  caseId,
  currentUser,
  caseItem,
  contacts: propContacts = [],
}) {
  const [messages, setMessages] = useState([]);
  const [contacts, setContacts] = useState(propContacts);
  const [activeThread, setActiveThread] = useState('client'); // 'client' | 'advisor'
  const [messageText, setMessageText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const messagesContainerRef = useRef(null);

  // Sync propContacts if passed from parent
  useEffect(() => {
    if (propContacts && propContacts.length > 0) {
      setContacts(propContacts);
    }
  }, [propContacts]);

  // Load messages and contacts if needed
  const loadCommunicationData = async () => {
    try {
      setError('');
      const promises = [api.messages(caseId)];
      if (!propContacts || propContacts.length === 0) {
        promises.push(api.whatsappContacts(caseId));
      }

      const [messagesData, contactsData] = await Promise.all(promises);
      setMessages(messagesData.messages || []);

      if (contactsData) {
        setContacts(contactsData.contacts || []);
      }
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

  // Scroll to bottom when messages or active thread changes
  useEffect(() => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
    }
  }, [messages, activeThread, loading]);

  // Identify Client and Advisor contacts
  const clientContact = useMemo(() => {
    return contacts.find((c) => c.role === 'Client') || null;
  }, [contacts]);

  const advisorContact = useMemo(() => {
    return contacts.find((c) => c.role === 'Advisor' || c.role === 'Legal Advisor') || null;
  }, [contacts]);

  // Check whether an advisor is assigned to this matter
  const hasAdvisor = Boolean(advisorContact || (caseItem?.advisor_name && caseItem.advisor_name !== 'Unassigned'));

  // Ensure activeThread stays valid
  useEffect(() => {
    if (!hasAdvisor && activeThread === 'advisor') {
      setActiveThread('client');
    }
  }, [hasAdvisor, activeThread]);

  const currentReceiver = activeThread === 'client' ? clientContact : advisorContact;

  // Filter messages for current thread
  const conversationMessages = useMemo(() => {
    if (!currentReceiver) {
      // Fallback: If contacts not loaded yet, or single participant, show text messages
      if (activeThread === 'client' && clientContact) {
        return messages.filter(
          (m) => m.sender_id === clientContact.user_id || m.receiver_id === clientContact.user_id
        );
      }
      return messages;
    }

    return messages.filter((msg) => {
      const isOut = msg.sender_id === currentUser?.user_id && msg.receiver_id === currentReceiver.user_id;
      const isIn = msg.sender_id === currentReceiver.user_id && msg.receiver_id === currentUser?.user_id;
      return isOut || isIn;
    });
  }, [messages, currentReceiver, activeThread, clientContact, currentUser?.user_id]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!currentReceiver?.user_id || !messageText.trim() || sending) return;

    try {
      setSending(true);
      setError('');
      await api.sendMessage(caseId, {
        receiverId: Number(currentReceiver.user_id),
        messageText: messageText.trim(),
      });
      setMessageText('');

      // Refresh messages list
      const updated = await api.messages(caseId);
      setMessages(updated.messages || []);
    } catch (err) {
      setError(err.message || 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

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

  const isCaseClosed = caseItem?.status === 'Closed';

  return (
    <section aria-labelledby="communication-heading" className="bg-white rounded-lg border border-slate-200 overflow-hidden shadow-sm">
      {/* Communication Header */}
      <div className="p-4 border-b border-slate-200 bg-white">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-blue-600">
              <svg className="w-4 h-4 text-blue-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800" id="communication-heading">
                Case Communication
              </h2>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Private case communication • Only authorized participants of this case can access this conversation.
            </p>
          </div>

          {/* Participant Selector Tabs */}
          <div id="thread-tabs" className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 shrink-0 text-xs self-start" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeThread === 'client'}
              onClick={() => setActiveThread('client')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors flex items-center gap-1.5 ${
                activeThread === 'client'
                  ? 'bg-white text-slate-900 shadow-sm border border-slate-200/60'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              <span>Client ({caseItem?.client_name || clientContact?.full_name || 'Client'})</span>
            </button>

            {hasAdvisor && (
              <button
                type="button"
                role="tab"
                aria-selected={activeThread === 'advisor'}
                onClick={() => setActiveThread('advisor')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                  activeThread === 'advisor'
                    ? 'bg-white text-slate-900 shadow-sm border border-slate-200/60 font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Legal Advisor ({caseItem?.advisor_name || advisorContact?.full_name || 'Advisor'})
              </button>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border-b border-red-200 text-xs text-red-700 flex items-center justify-between">
          <span>{error}</span>
          <button type="button" onClick={() => setError('')} className="text-red-500 hover:text-red-800 font-bold ml-2">
            ×
          </button>
        </div>
      )}

      {/* Chat Messages Timeline Container */}
      <div
        ref={messagesContainerRef}
        id="chat-messages"
        data-purpose="chat-messages-container"
        className="p-4 bg-slate-50/50 space-y-3.5 max-h-72 overflow-y-auto text-xs"
      >
        {loading ? (
          <div className="py-8 text-center text-slate-400 text-xs flex flex-col items-center justify-center gap-2">
            <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            <span>Loading conversation...</span>
          </div>
        ) : conversationMessages.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center gap-2">
            <svg className="w-8 h-8 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M3 12h4l2 3h6l2-3h4M5 12L3 6.6A1 1 0 014 5.2h16a1 1 0 01.96 1.4L19 12v5a2 2 0 01-2 2H7a2 2 0 01-2-2v-5z" />
            </svg>
            <p className="text-xs font-medium text-slate-500">No messages yet</p>
            <p className="text-[11px] text-slate-400 max-w-xs">
              {isCaseClosed
                ? 'No messages were recorded for this participant during this case.'
                : 'Start the conversation using the composer below. Messages here are private to this case.'}
            </p>
          </div>
        ) : (
          conversationMessages.map((msg) => {
            const isOut = msg.sender_id === currentUser?.user_id;
            return (
              <div
                key={msg.message_id}
                className={`flex flex-col ${isOut ? 'items-end ml-auto' : 'items-start'} max-w-[88%] sm:max-w-lg`}
              >
                <div className={`flex items-baseline gap-2 mb-1 ${isOut ? 'pr-1 flex-row-reverse' : 'pl-1'}`}>
                  <span className={`font-semibold text-[11px] ${isOut ? 'text-blue-900' : 'text-slate-800'}`}>
                    {isOut
                      ? `Adv. ${currentUser?.full_name || 'You'} (You)`
                      : `${msg.sender_name || 'Participant'} · ${activeThread === 'client' ? 'Client' : 'Legal Advisor'}`}
                  </span>
                  <span className="text-[10px] text-slate-500">{formatMessageTime(msg.sent_at)}</span>
                </div>
                <div
                  className={`px-3.5 py-2.5 rounded-2xl shadow-sm leading-relaxed text-xs break-words whitespace-pre-wrap ${
                    isOut
                      ? 'bg-blue-600 text-white rounded-tr-sm'
                      : 'bg-white border border-slate-200 text-slate-800 rounded-tl-sm'
                  }`}
                >
                  {msg.message_text}
                </div>
                {isOut && (
                  <span className="text-[10px] text-slate-400 mt-0.5 pr-1 inline-flex items-center gap-1">
                    <svg className="w-3 h-3 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                    </svg>
                    <span>{msg.is_read ? 'Read' : 'Sent'}</span>
                  </span>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Message Composer / Closed Notice */}
      <div className="p-3.5 bg-white border-t border-slate-200">
        {isCaseClosed ? (
          <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-md px-3 py-2.5">
            This case is closed. New messages can no longer be sent.
          </p>
        ) : (
          <form id="composer-form" className="space-y-2" onSubmit={handleSendMessage}>
            <label className="sr-only" htmlFor="chat-message-input">
              Write a confidential message
            </label>
            <textarea
              id="chat-message-input"
              rows="2"
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder="Write a confidential message..."
              disabled={sending || !currentReceiver}
              className="block w-full rounded-md border border-slate-300 text-xs p-2.5 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 placeholder-slate-400 resize-none disabled:bg-slate-100 disabled:text-slate-400"
            ></textarea>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
              <p className="text-[11px] text-slate-500">
                Text-only messaging. For scanned documents, affidavits, or evidence exchange, please use the WhatsApp channel.
              </p>
              <button
                type="submit"
                disabled={sending || !messageText.trim() || !currentReceiver}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-md bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 text-white font-semibold text-xs transition-colors shadow-sm shrink-0 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <span>{sending ? 'Sending...' : 'Send'}</span>
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
