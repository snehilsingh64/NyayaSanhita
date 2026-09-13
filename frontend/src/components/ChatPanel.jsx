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
      const [messageData, contactData] = await Promise.all([api.messages(caseId), api.whatsappContacts(caseId)]);
      setMessages(messageData.messages);
      setContacts(contactData.contacts);
      setReceiverId((current) => current || String(contactData.contacts[0]?.user_id || ''));
      setError('');
    } catch (err) { setError(err.message); }
  };

  useEffect(() => { load(); }, [caseId]);

  const send = async (event) => {
    event.preventDefault();
    try {
      await api.sendMessage(caseId, { receiverId: Number(receiverId), messageText });
      setMessageText('');
      await load();
    } catch (err) { setError(err.message); }
  };

  return <section className="panel chat-panel">
    <div className="section-heading"><div><h2>Case chat</h2><p>Private messages for this case only</p></div></div>
    {error && <p className="error">{error}</p>}
    <div className="whatsapp-row">{contacts.map((contact) => <a className="whatsapp" key={contact.user_id} href={contact.whatsapp_url} target="_blank" rel="noreferrer">WhatsApp {contact.full_name}</a>)}</div>
    <div className="messages">{!messages.length && <p className="empty">No messages yet.</p>}{messages.map((message) => <div className={`message ${message.sender_id === user.user_id ? 'mine' : ''}`} key={message.message_id}>
      <strong>{message.sender_id === user.user_id ? 'You' : message.sender_name}</strong><p>{message.message_text}</p><small>{new Date(message.sent_at).toLocaleString()} {message.sender_id === user.user_id && (message.is_read ? '· Read' : '· Sent')}</small>
    </div>)}</div>
    {!!contacts.length && <form className="message-form" onSubmit={send}><select value={receiverId} onChange={(event) => setReceiverId(event.target.value)} required>{contacts.map((contact) => <option value={contact.user_id} key={contact.user_id}>{contact.full_name} ({contact.role})</option>)}</select><input value={messageText} onChange={(event) => setMessageText(event.target.value)} maxLength="5000" placeholder="Write a message" required/><button>Send</button></form>}
  </section>;
}
