import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import ChatPanel from './ChatPanel';

const statuses = ['Submitted', 'Under Review', 'Lawyer Selected', 'Accepted', 'Rejected', 'In Progress', 'Closed'];

export default function CaseDetail({ caseItem, onBack, onChanged }) {
  const { user } = useAuth();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ ...caseItem, isConfidential: Boolean(caseItem.is_confidential) });
  const [status, setStatus] = useState(caseItem.status);
  const [adminRemarks, setAdminRemarks] = useState(caseItem.admin_remarks || '');
  const [professionals, setProfessionals] = useState({ lawyers: [], advisors: [] });
  const [selectedProfessional, setSelectedProfessional] = useState('');
  const [professionalsLoading, setProfessionalsLoading] = useState(false);
  const [assignmentLoading, setAssignmentLoading] = useState(false);
  const [assignmentMessage, setAssignmentMessage] = useState('');
  const [error, setError] = useState('');
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const clientCanEdit = user.role === 'Client' && caseItem.status === 'Submitted';

  useEffect(() => {
    if (user.role !== 'Admin') return;

    const loadProfessionals = async () => {
      try {
        setProfessionalsLoading(true);
        const data = await api.availableProfessionals();
        setProfessionals({ lawyers: data.lawyers || [], advisors: data.advisors || [] });
      } catch (err) {
        setError(err.message);
      } finally {
        setProfessionalsLoading(false);
      }
    };

    loadProfessionals();
  }, [user.role]);

  const loadHistory = async () => {
    try {
      setHistoryLoading(true);
      setHistoryError('');
      const data = await api.caseStatusHistory(caseItem.case_id);
      setHistory(data.history);
    } catch (err) {
      setHistoryError(err.message);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => { loadHistory(); }, [caseItem.case_id]);

  const save = async (event) => { event.preventDefault(); try { await api.updateCase(caseItem.case_id, form); setEditing(false); await onChanged(); } catch (err) { setError(err.message); } };
  const remove = async () => { if (!window.confirm('Delete this submitted case?')) return; try { await api.deleteCase(caseItem.case_id); onBack(); await onChanged(); } catch (err) { setError(err.message); } };
  const updateStatus = async (event) => { event.preventDefault(); try { await api.updateCaseStatus(caseItem.case_id, { status, adminRemarks }); await onChanged(); await loadHistory(); } catch (err) { setError(err.message); } };
  const assignProfessional = async (event) => {
    event.preventDefault();
    if (!selectedProfessional) return;
    const [professionalType, professionalId] = selectedProfessional.split(':');
    try {
      setAssignmentLoading(true);
      setAssignmentMessage('');
      setError('');
      const data = await api.assignCase(caseItem.case_id, { professionalType, professionalId: Number(professionalId) });
      setAssignmentMessage(data.message);
      await onChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setAssignmentLoading(false);
    }
  };
  const set = (event) => setForm({ ...form, [event.target.name]: event.target.name === 'isConfidential' ? event.target.checked : event.target.value });

  return <div className="detail"><button className="back" onClick={onBack}>← Back to cases</button><section className="panel"><div className="section-heading"><div><p className="eyebrow">{caseItem.case_number}</p><h2>{caseItem.case_title}</h2></div><span className={`badge ${caseItem.status.toLowerCase().replaceAll(' ', '-')}`}>{caseItem.status}</span></div>{error && <p className="error">{error}</p>}
    {!editing ? <><dl className="case-info"><div><dt>Category</dt><dd>{caseItem.case_category}</dd></div><div><dt>Priority</dt><dd>{caseItem.priority}</dd></div><div><dt>Location</dt><dd>{caseItem.district}, {caseItem.state}</dd></div><div><dt>Confidential</dt><dd>{caseItem.is_confidential ? 'Yes' : 'No'}</dd></div><div><dt>Assigned lawyer</dt><dd>{caseItem.lawyer_name || 'Not assigned'}</dd></div><div><dt>Assigned legal advisor</dt><dd>{caseItem.advisor_name || 'Not assigned'}</dd></div><div><dt>Submitted</dt><dd>{new Date(caseItem.submission_date).toLocaleDateString()}</dd></div></dl><h3>Description</h3><p className="description">{caseItem.case_description}</p>{caseItem.admin_remarks && <p className="remarks"><strong>Admin remarks:</strong> {caseItem.admin_remarks}</p>}{clientCanEdit && <div className="actions"><button onClick={() => setEditing(true)}>Edit case</button><button className="danger" onClick={remove}>Delete case</button></div>}</> : <form className="form-grid" onSubmit={save}><label>Case title<input name="caseTitle" value={form.caseTitle || form.case_title} onChange={set} required /></label><label>Category<input name="caseCategory" value={form.caseCategory || form.case_category} onChange={set} required /></label><label className="full">Description<textarea name="caseDescription" value={form.caseDescription || form.case_description} onChange={set} required /></label><label>Priority<select name="priority" value={form.priority} onChange={set}><option>Low</option><option>Medium</option><option>High</option></select></label><label>District<input name="district" value={form.district} onChange={set} required /></label><label>State<input name="state" value={form.state} onChange={set} required /></label><label className="check"><input type="checkbox" name="isConfidential" checked={form.isConfidential} onChange={set} /> Keep this case confidential</label><div className="actions"><button>Save changes</button><button type="button" className="secondary" onClick={() => setEditing(false)}>Cancel</button></div></form>}
  </section>
  <section className="panel">
    <h2>Status History</h2>
    {historyLoading && <p className="muted">Loading history…</p>}
    {historyError && <p className="error">{historyError}</p>}
    {!historyLoading && !historyError && history.length === 0 && (
      <p className="empty">No status changes recorded yet.</p>
    )}
    {!historyLoading && history.length > 0 && (
      <ol className="status-timeline">
        {[...history].reverse().map((entry) => (
          <li key={entry.history_id} className="timeline-entry">
            <div className="timeline-status">
              <span className={`badge ${entry.old_status.toLowerCase().replaceAll(' ', '-')}`}>{entry.old_status}</span>
              <span className="timeline-arrow">→</span>
              <span className={`badge ${entry.new_status.toLowerCase().replaceAll(' ', '-')}`}>{entry.new_status}</span>
            </div>
            <p className="timeline-meta">
              <strong>{entry.updated_by_name || 'System'}</strong>
              {' '}({entry.status_changed_by_role})
              {' · '}
              {new Date(entry.updated_at).toLocaleString()}
            </p>
            {entry.remarks && <p className="timeline-remarks">{entry.remarks}</p>}
          </li>
        ))}
      </ol>
    )}
  </section>
  {user.role === 'Admin' ? <><section className="panel"><h2>Assign professional</h2><p className="muted">Only active, verified lawyers and legal advisors are shown.</p>{assignmentMessage && <p className="success">{assignmentMessage}</p>}<form className="status-form" onSubmit={assignProfessional}><select value={selectedProfessional} onChange={(event) => setSelectedProfessional(event.target.value)} required disabled={professionalsLoading || assignmentLoading}><option value="">Select a verified professional</option>{professionals.lawyers.length > 0 && <optgroup label="Verified Lawyers">{professionals.lawyers.map((professional) => <option key={`Lawyer:${professional.professional_id}`} value={`Lawyer:${professional.professional_id}`}>{professional.full_name}</option>)}</optgroup>}{professionals.advisors.length > 0 && <optgroup label="Verified Legal Advisors">{professionals.advisors.map((professional) => <option key={`Advisor:${professional.professional_id}`} value={`Advisor:${professional.professional_id}`}>{professional.full_name}</option>)}</optgroup>}</select><button disabled={!selectedProfessional || professionalsLoading || assignmentLoading}>{assignmentLoading ? 'Assigning…' : 'Assign professional'}</button></form>{!professionalsLoading && !professionals.lawyers.length && !professionals.advisors.length && <p className="notice">No verified professionals are currently available.</p>}</section><section className="panel"><h2>Case status management</h2><form className="status-form" onSubmit={updateStatus}><select value={status} onChange={(event) => setStatus(event.target.value)}>{statuses.map((item) => <option key={item}>{item}</option>)}</select><input value={adminRemarks} onChange={(event) => setAdminRemarks(event.target.value)} placeholder="Admin remarks (optional)"/><button>Update status</button></form></section></> : <ChatPanel caseId={caseItem.case_id} />}</div>;
}
