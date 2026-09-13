import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

const ADVISOR_TYPES = ['Senior Advocate', 'Retired Police Officer', 'Legal Consultant'];

const blankLawyerForm = {
  barRegistrationNo: '',
  specialization: '',
  yearsOfExperience: '',
  courtOfPractice: '',
  city: '',
  state: '',
  documentName: '',
  documentType: '',
};

const blankAdvisorForm = {
  advisorType: ADVISOR_TYPES[0],
  specialization: '',
  yearsOfExperience: '',
  city: '',
  state: '',
  documentName: '',
  documentType: '',
};

export default function VerificationPanel() {
  const { user } = useAuth();
  const isLawyer = user.role === 'Lawyer';

  const [verification, setVerification] = useState(undefined); // undefined = not yet loaded
  const [form, setForm] = useState(isLawyer ? blankLawyerForm : blankAdvisorForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = async () => {
    try {
      const data = await api.myVerificationStatus();
      setVerification(data.verification); // null if no record yet
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => { load(); }, []);

  const update = (event) =>
    setForm({ ...form, [event.target.name]: event.target.value });

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      const payload = isLawyer
        ? {
            barRegistrationNo: form.barRegistrationNo,
            specialization: form.specialization,
            yearsOfExperience: Number(form.yearsOfExperience) || 0,
            courtOfPractice: form.courtOfPractice || undefined,
            city: form.city || undefined,
            state: form.state || undefined,
            documentName: form.documentName,
            documentType: form.documentType,
          }
        : {
            advisorType: form.advisorType,
            specialization: form.specialization || undefined,
            yearsOfExperience: Number(form.yearsOfExperience) || 0,
            city: form.city || undefined,
            state: form.state || undefined,
            documentName: form.documentName,
            documentType: form.documentType,
          };

      const data = await api.submitVerification(payload);
      setSuccess(data.message);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const statusClass = verification
    ? { Pending: 'under-review', Verified: 'accepted', Rejected: 'rejected' }[verification.status] || ''
    : '';

  return (
    <section className="panel">
      <h2>Professional Verification</h2>

      {verification === undefined && <p className="muted">Loading…</p>}

      {verification !== undefined && (
        <>
          {/* Current status banner */}
          {verification && (
            <div className="verification-status-block">
              <div className="section-heading">
                <div>
                  <p className="muted">Current verification status</p>
                  <p>
                    <span className={`badge ${statusClass}`}>{verification.status}</span>
                    {' '}
                    <span className="muted">
                      · {verification.document_name} ({verification.document_type})
                    </span>
                  </p>
                  <p className="muted" style={{ fontSize: '13px' }}>
                    Submitted: {new Date(verification.submitted_at).toLocaleString()}
                  </p>
                </div>
              </div>

              {verification.status === 'Verified' && verification.remarks && (
                <p className="success">Admin note: {verification.remarks}</p>
              )}

              {verification.status === 'Rejected' && (
                <>
                  {verification.rejection_reason && (
                    <p className="error">
                      <strong>Rejection reason:</strong> {verification.rejection_reason}
                    </p>
                  )}
                  {verification.remarks && (
                    <p className="muted">Admin note: {verification.remarks}</p>
                  )}
                  <p className="notice">
                    Your request was rejected. You may submit a new request with corrected information.
                  </p>
                </>
              )}

              {verification.status === 'Pending' && (
                <p className="notice">
                  Your verification request is pending Admin review. No further action is needed.
                </p>
              )}
            </div>
          )}

          {/* Show form only when no record yet, or when previous was Rejected */}
          {(!verification || verification.status === 'Rejected') && (
            <form className="form-grid" onSubmit={submit} style={{ marginTop: '16px' }}>
              <h3 style={{ margin: '0 0 8px', gridColumn: '1 / -1' }}>
                {verification ? 'Resubmit verification request' : 'Submit verification request'}
              </h3>

              {/* Lawyer-specific fields */}
              {isLawyer && (
                <>
                  <label>
                    Bar Registration Number *
                    <input
                      name="barRegistrationNo"
                      value={form.barRegistrationNo}
                      onChange={update}
                      placeholder="e.g. MH/2020/12345"
                      required
                    />
                  </label>
                  <label>
                    Specialization *
                    <input
                      name="specialization"
                      value={form.specialization}
                      onChange={update}
                      placeholder="e.g. Criminal Law"
                      required
                    />
                  </label>
                  <label>
                    Court of Practice
                    <input
                      name="courtOfPractice"
                      value={form.courtOfPractice}
                      onChange={update}
                      placeholder="e.g. Bombay High Court"
                    />
                  </label>
                </>
              )}

              {/* Advisor-specific fields */}
              {!isLawyer && (
                <>
                  <label>
                    Advisor Type *
                    <select name="advisorType" value={form.advisorType} onChange={update} required>
                      {ADVISOR_TYPES.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Specialization
                    <input
                      name="specialization"
                      value={form.specialization}
                      onChange={update}
                      placeholder="e.g. Property Disputes"
                    />
                  </label>
                </>
              )}

              {/* Shared profile fields */}
              <label>
                Years of Experience
                <input
                  type="number"
                  name="yearsOfExperience"
                  value={form.yearsOfExperience}
                  onChange={update}
                  min="0"
                  max="60"
                  placeholder="0"
                />
              </label>
              <label>
                City
                <input name="city" value={form.city} onChange={update} placeholder="e.g. Mumbai" />
              </label>
              <label>
                State
                <input name="state" value={form.state} onChange={update} placeholder="e.g. Maharashtra" />
              </label>

              {/* Document description (no file upload) */}
              <label>
                Credential Document Name *
                <input
                  name="documentName"
                  value={form.documentName}
                  onChange={update}
                  placeholder={isLawyer ? 'e.g. Bar Council Certificate' : 'e.g. Retirement Certificate'}
                  required
                />
              </label>
              <label>
                Document Type *
                <input
                  name="documentType"
                  value={form.documentType}
                  onChange={update}
                  placeholder="e.g. PDF, Certificate, Degree"
                  required
                />
              </label>

              <p className="notice" style={{ gridColumn: '1 / -1', margin: '4px 0' }}>
                Document sharing is done externally (e.g. WhatsApp) after assignment. Only describe your credential here.
              </p>

              {error && <p className="error" style={{ gridColumn: '1 / -1' }}>{error}</p>}
              {success && <p className="success" style={{ gridColumn: '1 / -1' }}>{success}</p>}

              <div className="actions" style={{ gridColumn: '1 / -1' }}>
                <button disabled={submitting}>
                  {submitting ? 'Submitting…' : 'Submit for verification'}
                </button>
              </div>
            </form>
          )}

          {!verification && error && <p className="error">{error}</p>}
        </>
      )}
    </section>
  );
}
