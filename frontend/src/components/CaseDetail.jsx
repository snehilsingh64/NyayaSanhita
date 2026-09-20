import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import ChatPanel from './ChatPanel';

const statuses = ['Submitted', 'Under Review', 'Lawyer Selected', 'Accepted', 'Rejected', 'In Progress', 'Closed'];

const getStatusBadgeStyle = (statusName) => {
  if (!statusName) return 'bg-surface-container text-secondary font-medium';
  switch (statusName) {
    case 'In Progress':
    case 'Accepted':
    case 'Lawyer Selected':
      return 'bg-primary-fixed text-on-primary-fixed font-semibold';
    case 'Under Review':
    case 'Submitted':
      return 'bg-[#fef7e0] text-[#b06000] font-semibold';
    case 'Closed':
      return 'bg-surface-container text-secondary font-medium';
    case 'Rejected':
      return 'bg-error-container text-on-error-container font-semibold';
    default:
      return 'bg-surface-container-high text-secondary';
  }
};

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
      setHistory(data.history || []);
    } catch (err) {
      setHistoryError(err.message);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => { loadHistory(); }, [caseItem.case_id]);

  const save = async (event) => {
    event.preventDefault();
    try {
      await api.updateCase(caseItem.case_id, form);
      setEditing(false);
      await onChanged();
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async () => {
    if (!window.confirm('Delete this submitted case?')) return;
    try {
      await api.deleteCase(caseItem.case_id);
      onBack();
      await onChanged();
    } catch (err) {
      setError(err.message);
    }
  };

  const updateStatus = async (event) => {
    event.preventDefault();
    try {
      await api.updateCaseStatus(caseItem.case_id, { status, adminRemarks });
      await onChanged();
      await loadHistory();
    } catch (err) {
      setError(err.message);
    }
  };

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

  const set = (event) => setForm({
    ...form,
    [event.target.name]: event.target.name === 'isConfidential' ? event.target.checked : event.target.value
  });

  return (
    <div className="flex flex-col gap-6 text-left max-w-5xl mx-auto">
      <div>
        <button
          onClick={onBack}
          className="text-primary hover:text-primary/80 font-medium flex items-center gap-1.5 bg-transparent border-none cursor-pointer p-0 text-body-sm mb-2"
        >
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          Back to cases
        </button>
      </div>

      <section className="bg-surface rounded-lg p-6 shadow-[0px_2px_4px_rgba(0,40,85,0.05)] border border-outline-variant/30 flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-outline-variant/20">
          <div>
            <p className="text-label-md font-label-md text-secondary tracking-wider uppercase">{caseItem.case_number}</p>
            <h2 className="text-headline-md font-headline-md text-primary font-bold mt-0.5">{caseItem.case_title}</h2>
          </div>
          <span className={`self-start sm:self-center text-label-md font-label-md px-3 py-1 rounded-sm ${getStatusBadgeStyle(caseItem.status)}`}>
            {caseItem.status}
          </span>
        </div>

        {error && (
          <div className="p-3 rounded-DEFAULT bg-error-container text-on-error-container text-body-sm">
            {error}
          </div>
        )}

        {!editing ? (
          <>
            <dl className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 py-2">
              <div>
                <dt className="text-xs text-secondary font-medium uppercase tracking-wider">Category</dt>
                <dd className="text-body-sm font-semibold text-on-surface mt-0.5">{caseItem.case_category}</dd>
              </div>
              <div>
                <dt className="text-xs text-secondary font-medium uppercase tracking-wider">Priority</dt>
                <dd className="text-body-sm font-semibold text-on-surface mt-0.5">{caseItem.priority}</dd>
              </div>
              <div>
                <dt className="text-xs text-secondary font-medium uppercase tracking-wider">Location</dt>
                <dd className="text-body-sm font-semibold text-on-surface mt-0.5">{caseItem.district}, {caseItem.state}</dd>
              </div>
              <div>
                <dt className="text-xs text-secondary font-medium uppercase tracking-wider">Confidential</dt>
                <dd className="text-body-sm font-semibold text-on-surface mt-0.5">{caseItem.is_confidential ? 'Yes' : 'No'}</dd>
              </div>
              <div>
                <dt className="text-xs text-secondary font-medium uppercase tracking-wider">Assigned Lawyer</dt>
                <dd className="text-body-sm font-semibold text-on-surface mt-0.5">{caseItem.lawyer_name || 'Not assigned'}</dd>
              </div>
              <div>
                <dt className="text-xs text-secondary font-medium uppercase tracking-wider">Assigned Legal Advisor</dt>
                <dd className="text-body-sm font-semibold text-on-surface mt-0.5">{caseItem.advisor_name || 'Not assigned'}</dd>
              </div>
              <div>
                <dt className="text-xs text-secondary font-medium uppercase tracking-wider">Submitted</dt>
                <dd className="text-body-sm font-semibold text-on-surface mt-0.5">{new Date(caseItem.submission_date).toLocaleDateString()}</dd>
              </div>
            </dl>

            <div className="pt-2 border-t border-outline-variant/20">
              <h3 className="text-body-md font-semibold text-on-surface mb-2">Description</h3>
              <p className="text-body-sm text-secondary leading-relaxed bg-surface-container-lowest p-4 rounded-DEFAULT border border-outline-variant/20 m-0">
                {caseItem.case_description}
              </p>
            </div>

            {caseItem.admin_remarks && (
              <div className="p-3 rounded-DEFAULT bg-primary-container/20 border border-primary/20 text-body-sm text-primary">
                <strong>Admin remarks:</strong> {caseItem.admin_remarks}
              </div>
            )}

            {clientCanEdit && (
              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={() => setEditing(true)}
                  className="border border-primary text-primary hover:bg-primary/5 text-label-md font-label-md px-4 py-2 rounded-DEFAULT transition-colors cursor-pointer bg-transparent"
                >
                  Edit case
                </button>
                <button
                  onClick={remove}
                  className="border border-error text-error hover:bg-error-container/20 text-label-md font-label-md px-4 py-2 rounded-DEFAULT transition-colors cursor-pointer bg-transparent"
                >
                  Delete case
                </button>
              </div>
            )}
          </>
        ) : (
          <form onSubmit={save} className="flex flex-col gap-4">
            <div>
              <label className="block text-body-sm font-medium text-on-surface mb-1">Case Title</label>
              <input
                name="caseTitle"
                value={form.caseTitle || form.case_title}
                onChange={set}
                required
                className="w-full border border-outline-variant/50 rounded-DEFAULT p-3 text-body-sm text-on-surface focus:outline-none focus:border-primary"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-body-sm font-medium text-on-surface mb-1">Category</label>
                <input
                  name="caseCategory"
                  value={form.caseCategory || form.case_category}
                  onChange={set}
                  required
                  className="w-full border border-outline-variant/50 rounded-DEFAULT p-3 text-body-sm text-on-surface focus:outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="block text-body-sm font-medium text-on-surface mb-1">Priority</label>
                <select
                  name="priority"
                  value={form.priority}
                  onChange={set}
                  className="w-full border border-outline-variant/50 rounded-DEFAULT p-3 text-body-sm text-on-surface focus:outline-none focus:border-primary bg-white cursor-pointer"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-body-sm font-medium text-on-surface mb-1">Description</label>
              <textarea
                name="caseDescription"
                rows={4}
                value={form.caseDescription || form.case_description}
                onChange={set}
                required
                className="w-full border border-outline-variant/50 rounded-DEFAULT p-3 text-body-sm text-on-surface focus:outline-none focus:border-primary"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-body-sm font-medium text-on-surface mb-1">District</label>
                <input
                  name="district"
                  value={form.district}
                  onChange={set}
                  required
                  className="w-full border border-outline-variant/50 rounded-DEFAULT p-3 text-body-sm text-on-surface focus:outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="block text-body-sm font-medium text-on-surface mb-1">State</label>
                <input
                  name="state"
                  value={form.state}
                  onChange={set}
                  required
                  className="w-full border border-outline-variant/50 rounded-DEFAULT p-3 text-body-sm text-on-surface focus:outline-none focus:border-primary"
                />
              </div>
            </div>
            <div className="flex items-center gap-3 py-1">
              <input
                type="checkbox"
                id="editCaseConfidential"
                name="isConfidential"
                checked={form.isConfidential}
                onChange={set}
                className="w-4 h-4 text-primary rounded border-outline-variant cursor-pointer"
              />
              <label htmlFor="editCaseConfidential" className="text-body-sm text-on-surface cursor-pointer select-none">
                Keep this case confidential
              </label>
            </div>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                className="bg-primary text-on-primary text-label-md font-label-md px-6 py-2.5 rounded-DEFAULT hover:bg-primary/90 transition-colors cursor-pointer border-none shadow-xs"
              >
                Save changes
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="border border-outline-variant text-secondary text-label-md font-label-md px-6 py-2.5 rounded-DEFAULT hover:bg-surface-container transition-colors cursor-pointer bg-transparent"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="bg-surface rounded-lg p-6 shadow-[0px_2px_4px_rgba(0,40,85,0.05)] border border-outline-variant/30 flex flex-col gap-4">
        <h2 className="text-headline-sm font-headline-sm text-on-surface font-semibold flex items-center gap-2">
          <span className="material-symbols-outlined text-primary text-[22px]">history</span>
          Status History
        </h2>
        {historyLoading && <p className="text-body-sm text-secondary">Loading history…</p>}
        {historyError && <p className="text-body-sm text-error">{historyError}</p>}
        {!historyLoading && !historyError && history.length === 0 && (
          <p className="text-body-sm text-secondary italic py-2">No status changes recorded yet.</p>
        )}
        {!historyLoading && history.length > 0 && (
          <ol className="relative pl-6 border-l-2 border-outline-variant/50 flex flex-col gap-5 mt-2">
            {[...history].reverse().map((entry) => {
              const oldLabel = entry.old_status || 'Initial Submission';
              return (
                <li key={entry.history_id} className="relative">
                  <div className="absolute -left-[31px] top-1.5 w-3 h-3 rounded-full bg-primary ring-4 ring-surface" />
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className={`text-xs px-2.5 py-0.5 rounded-sm ${getStatusBadgeStyle(entry.old_status)}`}>
                      {oldLabel}
                    </span>
                    <span className="text-secondary text-xs font-bold">→</span>
                    <span className={`text-xs px-2.5 py-0.5 rounded-sm ${getStatusBadgeStyle(entry.new_status)}`}>
                      {entry.new_status}
                    </span>
                  </div>
                  <p className="text-xs text-secondary mt-1">
                    <strong>{entry.updated_by_name || 'System'}</strong> ({entry.status_changed_by_role}) · {new Date(entry.updated_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                  </p>
                  {entry.remarks && (
                    <p className="text-body-sm text-on-surface mt-2 italic bg-surface-container-low p-2.5 rounded border-l-2 border-primary/40 m-0">
                      {entry.remarks}
                    </p>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {user.role === 'Admin' ? (
        <>
          <section className="bg-surface rounded-lg p-6 shadow-[0px_2px_4px_rgba(0,40,85,0.05)] border border-outline-variant/30 flex flex-col gap-4">
            <h2 className="text-headline-sm font-headline-sm text-on-surface font-semibold">Assign professional</h2>
            <p className="text-body-sm text-secondary">Only active, verified lawyers and legal advisors are shown.</p>
            {assignmentMessage && <p className="text-body-sm text-primary font-semibold">{assignmentMessage}</p>}
            <form className="flex flex-col sm:flex-row gap-3 items-stretch" onSubmit={assignProfessional}>
              <select
                value={selectedProfessional}
                onChange={(event) => setSelectedProfessional(event.target.value)}
                required
                disabled={professionalsLoading || assignmentLoading}
                className="border border-outline-variant/50 rounded-DEFAULT p-2.5 text-body-sm text-on-surface flex-grow bg-surface"
              >
                <option value="">Select a verified professional</option>
                {professionals.lawyers.length > 0 && (
                  <optgroup label="Verified Lawyers">
                    {professionals.lawyers.map((professional) => (
                      <option key={`Lawyer:${professional.professional_id}`} value={`Lawyer:${professional.professional_id}`}>
                        {professional.full_name}
                      </option>
                    ))}
                  </optgroup>
                )}
                {professionals.advisors.length > 0 && (
                  <optgroup label="Verified Legal Advisors">
                    {professionals.advisors.map((professional) => (
                      <option key={`Advisor:${professional.professional_id}`} value={`Advisor:${professional.professional_id}`}>
                        {professional.full_name}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
              <button
                disabled={!selectedProfessional || professionalsLoading || assignmentLoading}
                className="bg-primary text-on-primary text-label-md font-label-md px-6 py-2.5 rounded-DEFAULT hover:bg-primary/90 transition-colors disabled:opacity-50 cursor-pointer border-none"
              >
                {assignmentLoading ? 'Assigning…' : 'Assign professional'}
              </button>
            </form>
            {!professionalsLoading && !professionals.lawyers.length && !professionals.advisors.length && (
              <p className="text-body-sm text-secondary italic">No verified professionals are currently available.</p>
            )}
          </section>

          <section className="bg-surface rounded-lg p-6 shadow-[0px_2px_4px_rgba(0,40,85,0.05)] border border-outline-variant/30 flex flex-col gap-4">
            <h2 className="text-headline-sm font-headline-sm text-on-surface font-semibold">Case status management</h2>
            <form className="flex flex-col sm:flex-row gap-3 items-stretch" onSubmit={updateStatus}>
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value)}
                className="border border-outline-variant/50 rounded-DEFAULT p-2.5 text-body-sm text-on-surface bg-surface"
              >
                {statuses.map((item) => <option key={item}>{item}</option>)}
              </select>
              <input
                value={adminRemarks}
                onChange={(event) => setAdminRemarks(event.target.value)}
                placeholder="Admin remarks (optional)"
                className="border border-outline-variant/50 rounded-DEFAULT p-2.5 text-body-sm text-on-surface flex-grow"
              />
              <button className="bg-primary text-on-primary text-label-md font-label-md px-6 py-2.5 rounded-DEFAULT hover:bg-primary/90 transition-colors cursor-pointer border-none">
                Update status
              </button>
            </form>
          </section>
        </>
      ) : (
        <ChatPanel caseId={caseItem.case_id} />
      )}
    </div>
  );
}
