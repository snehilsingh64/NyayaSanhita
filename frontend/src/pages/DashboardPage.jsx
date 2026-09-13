import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import CaseDetail from '../components/CaseDetail';
import NotificationsPanel from '../components/NotificationsPanel';
import VerificationPanel from '../components/VerificationPanel';

const blankCase = { caseTitle: '', caseDescription: '', caseCategory: '', priority: 'Medium', district: '', state: '', isConfidential: true };

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const [view, setView] = useState('cases');
  const [cases, setCases] = useState([]);
  const [selected, setSelected] = useState(null);
  const [verifications, setVerifications] = useState([]);
  const [form, setForm] = useState(blankCase);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const admin = user.role === 'Admin';
  const client = user.role === 'Client';

  const loadCases = async () => {
    try { setLoading(true); const result = admin ? await api.allCases() : client ? await api.myCases() : await api.assignedCases(); setCases(result.cases); setError(''); }
    catch (err) { setError(err.message); } finally { setLoading(false); }
  };
  const loadVerifications = async () => { if (admin) try { setVerifications((await api.pendingVerifications()).verifications); } catch (err) { setError(err.message); } };
  useEffect(() => { loadCases(); loadVerifications(); }, []);
  const openCase = async (id) => { try { setSelected((await api.getCase(id)).case); setView('detail'); } catch (err) { setError(err.message); } };
  const createCase = async (event) => { event.preventDefault(); try { await api.createCase(form); setForm(blankCase); setView('cases'); loadCases(); } catch (err) { setError(err.message); } };
  const decide = async (id, approve) => { const remarks = window.prompt('Remarks (optional):') || ''; if (!approve) { const reason = window.prompt('Rejection reason:'); if (!reason) return; try { await api.rejectVerification(id, reason, remarks); await loadVerifications(); } catch (err) { setError(err.message); } } else try { await api.approveVerification(id, remarks); await loadVerifications(); } catch (err) { setError(err.message); } };
  const setCase = (event) => setForm({ ...form, [event.target.name]: event.target.name === 'isConfidential' ? event.target.checked : event.target.value });
  const title = admin ? 'Admin dashboard' : `${user.role === 'Advisor' ? 'Legal Advisor' : user.role} dashboard`;

  if (selected && view === 'detail') return <Shell user={user} logout={logout} title={title} setView={setView}><CaseDetail caseItem={selected} onBack={() => setView('cases')} onChanged={async () => { await loadCases(); setSelected((await api.getCase(selected.case_id)).case); }} /></Shell>;
  return <Shell user={user} logout={logout} title={title} setView={setView}><div className="dashboard-grid"><main>{error && <p className="error">{error}</p>}
    {view === 'create' && client && <section className="panel"><h2>Create a case</h2><p className="muted">Case documents are not uploaded here. Share them externally through WhatsApp after assignment.</p><form className="form-grid" onSubmit={createCase}><label>Case title<input name="caseTitle" value={form.caseTitle} onChange={setCase} required /></label><label>Category<input name="caseCategory" value={form.caseCategory} onChange={setCase} required /></label><label className="full">Description<textarea name="caseDescription" value={form.caseDescription} onChange={setCase} required /></label><label>Priority<select name="priority" value={form.priority} onChange={setCase}><option>Low</option><option>Medium</option><option>High</option></select></label><label>District<input name="district" value={form.district} onChange={setCase} required /></label><label>State<input name="state" value={form.state} onChange={setCase} required /></label><label className="check"><input type="checkbox" name="isConfidential" checked={form.isConfidential} onChange={setCase} /> Keep this case confidential</label><div className="actions"><button>Create case</button><button className="secondary" type="button" onClick={() => setView('cases')}>Cancel</button></div></form></section>}
    {view === 'cases' && <section className="panel"><div className="section-heading"><div><h2>{client ? 'My cases' : admin ? 'All cases' : 'Assigned cases'}</h2><p>{client ? 'Manage your requests for legal aid.' : 'Cases you are permitted to access.'}</p></div>{client && <button onClick={() => setView('create')}>Create case</button>}</div>{loading ? <p>Loading cases…</p> : !cases.length ? <p className="empty">No cases are available.</p> : <div className="case-list">{cases.map((item) => <button className="case-card" key={item.case_id} onClick={() => openCase(item.case_id)}><div><span className="eyebrow">{item.case_number}</span><h3>{item.case_title}</h3><p>{item.case_category} · {item.district}, {item.state}</p></div><span className={`badge ${item.status.toLowerCase().replaceAll(' ', '-')}`}>{item.status}</span></button>)}</div>}</section>}
    {view === 'verification' && admin && <section className="panel"><h2>Verification requests</h2>{!verifications.length ? <p className="empty">No pending verification requests.</p> : verifications.map((item) => <article className="verification" key={item.verification_id}><div><h3>{item.full_name} <span className="muted">({item.verification_type})</span></h3><p>{item.email || item.phone}</p><p>Document: {item.document_name} ({item.document_type})</p></div><div className="actions"><button onClick={() => decide(item.verification_id, true)}>Approve</button><button className="danger" onClick={() => decide(item.verification_id, false)}>Reject</button></div></article>)}</section>}
    {view === 'verification' && (user.role === 'Lawyer' || user.role === 'Advisor') && <VerificationPanel />}
    {view === 'notifications' && <NotificationsPanel />}
  </main><aside><section className="panel"><h2>Welcome, {user.full_name}</h2><p>{title}</p><div className="stat"><strong>{cases.length}</strong><span>{client ? 'My cases' : admin ? 'Total cases' : 'Assigned cases'}</span></div></section></aside></div></Shell>;
}

function Shell({ user, logout, title, setView, children }) { return <div className="app-shell"><header><div className="brand"><span>⚖</span><div><h1>NyayaSanhita</h1><p>{title}</p></div></div><nav><button onClick={() => setView('cases')}>Cases</button>{user.role === 'Client' && <button onClick={() => setView('create')}>Create case</button>}{user.role === 'Admin' && <button onClick={() => setView('verification')}>Verifications</button>}{(user.role === 'Lawyer' || user.role === 'Advisor') && <button onClick={() => setView('verification')}>Verification</button>}<button onClick={() => setView('notifications')}>Notifications</button><button className="secondary" onClick={logout}>Logout</button></nav></header>{children}</div>; }
