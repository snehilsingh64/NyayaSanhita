import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { api } from '../../services/api';

export default function AdvisorCaseCommunication({
  caseId,
  caseNumber,
  currentUser,
  participants,
  contacts: propContacts = [],
  isCaseClosed = false,
}) {
  const [messages, setMessages] = useState([]);
  const [fetchedContacts, setFetchedContacts] = useState([]);
  const [userSelectedParty, setUserSelectedParty] = useState(null);
  const [messageText, setMessageText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [failedMessage, setFailedMessage] = useState(null);
  const [fetchError, setFetchError] = useState('');
  const messagesContainerRef = useRef(null);

  const contacts = propContacts && propContacts.length > 0 ? propContacts : fetchedContacts;

  // Explicit retry or refetch invoked from user actions
  const loadMessages = useCallback(async () => {
    if (!caseId) return;
    try {
      setLoading(true);
      setFetchError('');
      const promises = [api.messages(caseId)];
      if (!propContacts || propContacts.length === 0) {
        promises.push(api.whatsappContacts(caseId));
      }

      const [messagesData, contactsData] = await Promise.all(promises);
      setMessages(messagesData.messages || []);
      if (contactsData?.contacts) {
        setFetchedContacts(contactsData.contacts);
      }
    } catch (err) {
      setFetchError(err.message || 'Failed to load case communication.');
    } finally {
      setLoading(false);
    }
  }, [caseId, propContacts]);

  // Initial load on mount or caseId change
  useEffect(() => {
    if (!caseId) return;
    let ignore = false;

    const init = async () => {
      try {
        const promises = [api.messages(caseId)];
        if (!propContacts || propContacts.length === 0) {
          promises.push(api.whatsappContacts(caseId));
        }
        const [messagesData, contactsData] = await Promise.all(promises);
        if (ignore) return;

        setMessages(messagesData.messages || []);
        if (contactsData?.contacts) {
          setFetchedContacts(contactsData.contacts);
        }
      } catch (err) {
        if (!ignore) {
          setFetchError(err.message || 'Failed to load case communication.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    init();

    return () => {
      ignore = true;
    };
  }, [caseId, propContacts]);

  // Extract client and lawyer contacts
  const clientContact = useMemo(() => {
    return (
      contacts.find((c) => c.role === 'Client') ||
      (participants?.client_user_id
        ? {
            user_id: participants.client_user_id,
            full_name: participants.client_name,
            role: 'Client',
          }
        : null)
    );
  }, [contacts, participants]);

  const lawyerContact = useMemo(() => {
    return (
      contacts.find((c) => c.role === 'Lawyer') ||
      (participants?.lawyer_user_id
        ? {
            user_id: participants.lawyer_user_id,
            full_name: participants.lawyer_name,
            role: 'Lawyer',
          }
        : null)
    );
  }, [contacts, participants]);

  // Derive activeParty without effect
  const activeParty = useMemo(() => {
    if (userSelectedParty === 'lawyer' && lawyerContact) return 'lawyer';
    if (userSelectedParty === 'client' && clientContact) return 'client';
    if (clientContact) return 'client';
    if (lawyerContact) return 'lawyer';
    return 'client';
  }, [userSelectedParty, clientContact, lawyerContact]);

  // Clear sendError when switching active party
  const handleSelectParty = (party) => {
    setUserSelectedParty(party);
    setSendError('');
  };

  // Scroll to bottom when messages or active party changes
  useEffect(() => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
    }
  }, [messages, activeParty, loading]);

  const currentReceiver = activeParty === 'client' ? clientContact : lawyerContact;

  // Filter messages for current thread
  const threadMessages = useMemo(() => {
    if (!currentReceiver?.user_id) {
      return messages;
    }

    const currentUserId = currentUser?.user_id;
    const receiverUserId = Number(currentReceiver.user_id);

    return messages.filter((msg) => {
      const isOut =
        msg.sender_id === currentUserId && msg.receiver_id === receiverUserId;
      const isIn =
        msg.sender_id === receiverUserId && msg.receiver_id === currentUserId;
      return isOut || isIn;
    });
  }, [messages, currentReceiver, currentUser?.user_id]);

  const handleSendMessage = async (textOverride, receiverIdOverride) => {
    const text = (textOverride !== undefined ? textOverride : messageText).trim();
    const receiverId = Number(receiverIdOverride || currentReceiver?.user_id);
    if (!receiverId || !text || sending) return;

    try {
      setSending(true);
      setSendError('');

      await api.sendMessage(caseId, {
        receiverId,
        messageText: text,
      });

      // Clear only upon confirmed success
      setMessageText('');
      setFailedMessage(null);

      // Refresh messages list
      const updated = await api.messages(caseId);
      setMessages(updated.messages || []);
    } catch (err) {
      setSendError(
        err.message ||
          "The message couldn't be delivered to this case thread. Check your connection and send it again."
      );
      setFailedMessage({ text, receiverId });
      if (!messageText) {
        setMessageText(text);
      }
    } finally {
      setSending(false);
    }
  };

  const handleRetrySend = () => {
    if (failedMessage) {
      handleSendMessage(failedMessage.text, failedMessage.receiverId);
    } else if (messageText.trim()) {
      handleSendMessage(messageText.trim(), currentReceiver?.user_id);
    }
  };

  const formatMessageTime = (dateStr) => {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr);
      return d.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
    } catch {
      return '';
    }
  };

  const formatMessageDateGroup = (dateStr) => {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    } catch {
      return '';
    }
  };

  const advisorDisplayName = currentUser?.full_name || 'Legal Advisor';

  return (
    <section className="bg-surface-container-lowest rounded-xl border border-outline-variant/40 shadow-sm flex flex-col overflow-hidden">
      {/* Header */}
      <div className="p-5 sm:p-6 pb-4 flex flex-col gap-3.5 border-b border-outline-variant/20">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2.5">
              <span className="material-symbols-outlined text-[20px] text-secondary">forum</span>
              <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider">
                Case Communication
              </h3>
            </div>
            <p className="text-xs text-secondary">
              Confidential case communication. Messages stay inside case {caseNumber || 'this case'} and
              are visible only to the participant you select.
            </p>
          </div>

          {/* Participant selector */}
          <div className="flex flex-col gap-1.5 shrink-0" id="participant-selector">
            <span className="text-[10px] font-bold text-secondary uppercase tracking-wider lg:text-right">
              Communicate with
            </span>
            <div className="inline-flex items-center bg-surface-container-high/60 p-1 rounded-lg border border-outline-variant/30 gap-1">
              {clientContact && (
                <button
                  type="button"
                  id="party-btn-client"
                  onClick={() => handleSelectParty('client')}
                  className={`px-3.5 py-1.5 rounded text-xs transition-all whitespace-nowrap ${
                    activeParty === 'client'
                      ? 'font-semibold bg-slate-900 text-white shadow-sm'
                      : 'font-medium text-secondary hover:text-on-surface hover:bg-surface-container'
                  }`}
                >
                  Client
                </button>
              )}
              {lawyerContact && (
                <button
                  type="button"
                  id="party-btn-lawyer"
                  onClick={() => handleSelectParty('lawyer')}
                  className={`px-3.5 py-1.5 rounded text-xs transition-all whitespace-nowrap ${
                    activeParty === 'lawyer'
                      ? 'font-semibold bg-slate-900 text-white shadow-sm'
                      : 'font-medium text-secondary hover:text-on-surface hover:bg-surface-container'
                  }`}
                >
                  Lawyer
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Selected participant banner */}
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-container-low border border-outline-variant/25">
          <span className="w-7 h-7 rounded-full bg-slate-900 text-white flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[15px]">person</span>
          </span>
          <div className="flex flex-col min-w-0">
            <span className="text-[13px] font-semibold text-on-surface leading-tight truncate" id="thread-party-name">
              {currentReceiver?.full_name || (activeParty === 'client' ? 'Client' : 'Assigned Lawyer')}
            </span>
            <span className="text-[11px] text-secondary leading-tight" id="thread-party-role">
              {activeParty === 'client' ? 'Client' : 'Assigned lawyer'} · Case {caseNumber}
            </span>
          </div>
          <span className="ml-auto text-[11px] text-secondary hidden sm:inline" id="thread-count">
            {threadMessages.length} {threadMessages.length === 1 ? 'message' : 'messages'}
          </span>
        </div>
      </div>

      {/* Messages Thread Region */}
      <div
        ref={messagesContainerRef}
        className="p-5 sm:p-6 flex flex-col gap-4 bg-surface-container-low/30 min-h-[280px] max-h-[420px] overflow-y-auto"
        id="thread-region"
      >
        {/* STATE 3: Loading messages (7_desktop_loading_messages.png) */}
        {loading ? (
          <div className="flex flex-col gap-4" id="thread-loading">
            <div className="flex flex-col gap-1.5 max-w-[78%]">
              <div className="h-3 w-40 rounded skeleton" />
              <div className="h-14 rounded-xl skeleton" />
            </div>
            <div className="flex flex-col gap-1.5 max-w-[78%] self-end items-end w-[70%]">
              <div className="h-3 w-36 rounded skeleton" />
              <div className="h-16 rounded-xl skeleton w-full" />
            </div>
            <div className="flex flex-col gap-1.5 max-w-[78%]">
              <div className="h-3 w-32 rounded skeleton" />
              <div className="h-12 rounded-xl skeleton" />
            </div>
          </div>
        ) : fetchError ? (
          <div className="flex flex-col items-center justify-center gap-2 py-10 text-center text-secondary">
            <span className="material-symbols-outlined text-[24px] text-rose-600">error_outline</span>
            <p className="text-xs text-rose-800">{fetchError}</p>
            <button
              type="button"
              onClick={loadMessages}
              className="mt-1 px-3 py-1.5 text-xs font-semibold rounded bg-slate-900 text-white hover:bg-slate-800 transition-colors"
            >
              Retry
            </button>
          </div>
        ) : threadMessages.length === 0 ? (
          /* STATE 4: Empty conversation (8_desktop_empty_conversation.png) */
          <div className="flex flex-col items-center justify-center gap-2 py-14 text-center" id="thread-empty">
            <span className="w-12 h-12 rounded-full bg-surface-container border border-outline-variant/25 flex items-center justify-center text-secondary">
              <span className="material-symbols-outlined text-[24px]">chat_bubble</span>
            </span>
            <h4 className="text-sm font-bold text-on-surface">No messages yet</h4>
            <p className="text-xs text-secondary max-w-xs">
              Start the conversation with{' '}
              <span className="font-semibold text-on-surface" id="empty-party-name">
                {currentReceiver?.full_name || (activeParty === 'client' ? 'Client' : 'Assigned Lawyer')}
              </span>{' '}
              about this case. Messages are text only.
            </p>
          </div>
        ) : (
          threadMessages.map((msg, index) => {
            const isOutgoing = msg.sender_id === currentUser?.user_id;
            const currentDate = formatMessageDateGroup(msg.sent_at);
            const prevDate =
              index > 0 ? formatMessageDateGroup(threadMessages[index - 1].sent_at) : null;
            const showDateSeparator = currentDate && currentDate !== prevDate;

            return (
              <div key={msg.message_id || index} className="flex flex-col gap-4">
                {showDateSeparator && (
                  <div className="flex justify-center">
                    <span className="px-2.5 py-0.5 rounded-full bg-surface-container border border-outline-variant/25 text-[10px] font-semibold text-secondary uppercase tracking-wider">
                      {currentDate}
                    </span>
                  </div>
                )}

                {isOutgoing ? (
                  // Outgoing Message (Legal Advisor)
                  <div className="flex flex-col gap-1 max-w-[85%] sm:max-w-[78%] self-end items-end">
                    <div className="flex items-baseline gap-2">
                      <span className="text-[11px] text-secondary tabular-nums">
                        {formatMessageTime(msg.sent_at)}
                      </span>
                      <span className="text-[12px] font-bold text-on-surface">
                        {advisorDisplayName} (You)
                      </span>
                    </div>
                    <div className="rounded-xl rounded-tr-sm bg-slate-900 text-white px-3.5 py-2.5 shadow-sm">
                      <p className="text-[13px] leading-relaxed whitespace-pre-wrap">
                        {msg.message_text}
                      </p>
                    </div>
                    <span className="flex items-center gap-1 text-[10px] text-secondary">
                      <span className="material-symbols-outlined text-[12px]">
                        {msg.is_read ? 'done_all' : 'done'}
                      </span>{' '}
                      {msg.is_read ? 'Read' : 'Delivered · unread'}
                    </span>
                  </div>
                ) : (
                  // Incoming Message (Client or Lawyer)
                  <div className="flex flex-col gap-1 max-w-[85%] sm:max-w-[78%]">
                    <div className="flex items-baseline gap-2">
                      <span className="text-[12px] font-bold text-on-surface">
                        {msg.sender_name || (activeParty === 'client' ? 'Client' : 'Lawyer')}
                      </span>
                      <span className="text-[10px] font-semibold text-secondary uppercase tracking-wide">
                        {activeParty === 'client' ? 'Client' : 'Lawyer'}
                      </span>
                      <span className="text-[11px] text-secondary tabular-nums">
                        {formatMessageTime(msg.sent_at)}
                      </span>
                    </div>
                    <div className="rounded-xl rounded-tl-sm bg-surface-container-lowest border border-outline-variant/30 px-3.5 py-2.5 shadow-sm">
                      <p className="text-[13px] text-on-surface leading-relaxed whitespace-pre-wrap">
                        {msg.message_text}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Composer or Closed notice */}
      <div className="p-4 sm:p-5 border-t border-outline-variant/20 bg-surface-container-lowest flex flex-col gap-2.5">
        {isCaseClosed ? (
          <p className="text-xs text-secondary bg-surface-container-low border border-outline-variant/30 rounded-md px-3.5 py-2.5">
            This case is closed. New messages can no longer be sent.
          </p>
        ) : (
          <>
            {/* STATE 5: Send error banner (9_desktop_send_error.png) */}
            {sendError && (
              <div
                className="flex items-start gap-2.5 px-3 py-2.5 rounded-lg bg-rose-50 border border-rose-200"
                id="send-error-banner"
              >
                <span className="material-symbols-outlined text-[18px] text-rose-700 shrink-0">
                  error_outline
                </span>
                <div className="flex flex-col gap-0.5 flex-1 min-w-0">
                  <p className="text-[12px] font-semibold text-rose-900">Message not sent</p>
                  <p className="text-[11px] text-rose-800/90 leading-relaxed">
                    {sendError}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleRetrySend}
                  className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-semibold hover:bg-slate-800 transition-all shrink-0"
                >
                  Retry
                </button>
              </div>
            )}

            <div className="flex items-end gap-2.5">
              <div className="flex-1 min-w-0">
                <label className="sr-only" htmlFor="message-input">
                  Message
                </label>
                <textarea
                  id="message-input"
                  rows={2}
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                  placeholder={
                    activeParty === 'client'
                      ? 'Write a message to the client about this case…'
                      : 'Write a message to the assigned lawyer about this case…'
                  }
                  className="w-full resize-none px-3.5 py-2.5 rounded-lg border border-outline-variant/40 bg-surface text-sm text-on-surface placeholder:text-secondary focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                />
              </div>
              <button
                type="button"
                onClick={() => handleSendMessage()}
                disabled={sending || !messageText.trim()}
                className="px-4 py-2.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm transition-all flex items-center gap-1.5 shrink-0"
              >
                {sending ? (
                  <>
                    <span className="material-symbols-outlined animate-spin text-[16px]">
                      progress_activity
                    </span>
                    <span>Sending…</span>
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[16px]">send</span>
                    <span>Send</span>
                  </>
                )}
              </button>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-secondary">
              <span className="material-symbols-outlined text-[14px]">text_fields</span>
              Text messages only. Case documents and evidence are exchanged outside the portal.
            </div>
          </>
        )}
      </div>
    </section>
  );
}
