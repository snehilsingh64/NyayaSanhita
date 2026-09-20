import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

export default function ChatPanel({ caseId }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [receiverId, setReceiverId] = useState('');
  const [messageText, setMessageText] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const [messageData, contactData] = await Promise.all([
        api.messages(caseId),
        api.whatsappContacts(caseId),
      ]);
      setMessages(messageData.messages || []);
      setContacts(contactData.contacts || []);
      setReceiverId((current) => current || String(contactData.contacts?.[0]?.user_id || ''));
      setError('');
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    load();
  }, [caseId]);

  const send = async (event) => {
    event.preventDefault();
    try {
      await api.sendMessage(caseId, { receiverId: Number(receiverId), messageText });
      setMessageText('');
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="bg-surface rounded-lg p-6 shadow-[0px_2px_4px_rgba(0,40,85,0.05)] border border-outline-variant/30 flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-outline-variant/20">
        <div>
          <h2 className="text-headline-sm font-headline-sm text-on-surface font-semibold flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[22px]">chat</span>
            Case Chat
          </h2>
          <p className="text-body-sm text-secondary mt-0.5">Private messages for this case only</p>
        </div>

        {contacts.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {contacts.map((contact) => (
              <a
                key={contact.user_id}
                href={contact.whatsapp_url}
                target="_blank"
                rel="noreferrer"
                className="border border-[#25D366] text-[#128C7E] hover:bg-[#25D366]/10 text-xs font-semibold px-3 py-1.5 rounded-DEFAULT transition-colors inline-flex items-center gap-1.5 cursor-pointer no-underline bg-transparent"
              >
                <svg className="w-3.5 h-3.5 text-[#25D366]" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12.031 21c-1.566 0-3.069-.42-4.404-1.223l-4.912 1.288 1.312-4.789a9.96 9.96 0 0 1-1.325-4.972 9.99 9.99 0 0 1 9.99-9.988A9.99 9.99 0 0 1 22.02 11.316a9.99 9.99 0 0 1-9.989 9.684zm0-18.3A8.32 8.32 0 0 0 3.714 11.025a8.31 8.31 0 0 0 1.295 4.35l-1.026 3.743 3.829-1.004a8.31 8.31 0 0 0 4.219 1.144h.003a8.32 8.32 0 0 0 8.316-8.317 8.32 8.32 0 0 0-8.319-8.241zm4.568 11.385c-.25-.125-1.482-.731-1.712-.815-.231-.084-.4-.125-.569.125-.169.25-.646.815-.792.982-.146.167-.292.188-.542.063-.25-.125-1.057-.39-2.014-1.246-.745-.666-1.248-1.487-1.394-1.737-.146-.25-.015-.386.11-.511.113-.113.25-.292.375-.438.125-.146.167-.25.25-.417.083-.167.042-.313-.021-.438-.063-.125-.569-1.375-.779-1.884-.204-.496-.413-.429-.569-.438h-.486c-.167 0-.438.063-.667.313-.229.25-.875.854-.875 2.083 0 1.229.896 2.417 1.021 2.583.125.167 1.762 2.688 4.27 3.77.597.257 1.062.41 1.425.525.6.19 1.148.163 1.577.098.482-.072 1.482-.606 1.691-1.192.208-.586.208-1.088.146-1.192-.063-.104-.23-.167-.48-.292z" />
                </svg>
                WhatsApp {contact.full_name}
              </a>
            ))}
          </div>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-DEFAULT bg-error-container text-on-error-container text-body-sm">
          {error}
        </div>
      )}

      <div className="flex flex-col gap-3 max-h-[380px] overflow-y-auto p-4 bg-surface-container-lowest rounded-lg border border-outline-variant/20">
        {!messages.length && (
          <div className="py-8 text-center text-secondary">
            <span className="material-symbols-outlined text-[32px] text-outline mb-1">forum</span>
            <p className="text-body-sm font-medium text-on-surface">No messages yet.</p>
            <p className="text-xs text-secondary mt-1">Start a conversation with your assigned advocate or advisor.</p>
          </div>
        )}
        {messages.map((message) => {
          const isMine = message.sender_id === user.user_id;
          return (
            <div
              key={message.message_id}
              className={`flex flex-col max-w-[85%] sm:max-w-[75%] rounded-lg p-3 ${
                isMine
                  ? 'self-end bg-primary text-on-primary rounded-br-none shadow-xs'
                  : 'self-start bg-surface border border-outline-variant/40 text-on-surface rounded-bl-none shadow-xs'
              }`}
            >
              <div className="flex items-center justify-between gap-4 mb-1">
                <span className={`text-xs font-bold ${isMine ? 'text-on-primary' : 'text-primary'}`}>
                  {isMine ? 'You' : message.sender_name}
                </span>
                <span className={`text-[10px] ${isMine ? 'text-on-primary/70' : 'text-secondary'}`}>
                  {new Date(message.sent_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  {isMine && (message.is_read ? ' · Read' : ' · Sent')}
                </span>
              </div>
              <p className="text-body-sm break-words whitespace-pre-wrap m-0 leading-relaxed">
                {message.message_text}
              </p>
            </div>
          );
        })}
      </div>

      {contacts.length > 0 ? (
        <form className="flex flex-col sm:flex-row items-stretch gap-2 pt-2" onSubmit={send}>
          <select
            value={receiverId}
            onChange={(event) => setReceiverId(event.target.value)}
            required
            className="border border-outline-variant/50 rounded-DEFAULT px-3 py-2.5 text-body-sm text-on-surface bg-surface focus:outline-none focus:border-primary sm:w-1/3"
          >
            {contacts.map((contact) => (
              <option value={contact.user_id} key={contact.user_id}>
                {contact.full_name} ({contact.role})
              </option>
            ))}
          </select>
          <input
            value={messageText}
            onChange={(event) => setMessageText(event.target.value)}
            maxLength="5000"
            placeholder="Write a message..."
            required
            className="flex-grow border border-outline-variant/50 rounded-DEFAULT px-4 py-2.5 text-body-sm text-on-surface focus:outline-none focus:border-primary"
          />
          <button
            type="submit"
            className="bg-primary text-on-primary text-label-md font-label-md px-6 py-2.5 rounded-DEFAULT hover:bg-primary/90 transition-colors flex items-center justify-center gap-1.5 cursor-pointer border-none shadow-xs"
          >
            <span className="material-symbols-outlined text-[18px]">send</span>
            Send
          </button>
        </form>
      ) : (
        <p className="text-xs text-secondary italic py-1">
          Messaging is available once an advocate or advisor is assigned to this case.
        </p>
      )}
    </section>
  );
}
