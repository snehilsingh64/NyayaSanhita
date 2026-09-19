import { useState, useEffect, useCallback, useMemo } from 'react';
import { api } from '../../services/api';
import AdvisorCaseCommunication from './AdvisorCaseCommunication';

// Status constants and definitions matching the 5 existing case statuses
const STATUS_STEPS = [
  { key: 'under-review', label: 'Under Review' },
  { key: 'lawyer-selected', label: 'Lawyer Selected' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'in-progress', label: 'In Progress' },
  { key: 'closed', label: 'Closed' },
];

const STATUS_KEYS = ['all', 'under-review', 'lawyer-selected', 'accepted', 'in-progress', 'closed'];

const normalizeStatus = (status) => {
  if (!status) return '';
  const s = String(status).toLowerCase().trim();
  if (s.includes('under') && s.includes('review')) return 'under-review';
  if (s.includes('lawyer') && s.includes('select')) return 'lawyer-selected';
  if (s.includes('accept')) return 'accepted';
  if (s.includes('progress')) return 'in-progress';
  if (s.includes('close')) return 'closed';
  return s.replace(/\s+/g, '-');
};

const formatStatusLabel = (status) => {
  const norm = normalizeStatus(status);
  const found = STATUS_STEPS.find((s) => s.key === norm);
  return found ? found.label : (status || 'Under Review');
};

const getStatusPillClass = (status) => {
  const norm = normalizeStatus(status);
  switch (norm) {
    case 'under-review':
      return 's-under-review';
    case 'lawyer-selected':
      return 's-lawyer-selected';
    case 'accepted':
      return 's-accepted';
    case 'in-progress':
      return 's-in-progress';
    case 'closed':
      return 's-closed';
    default:
      return 's-under-review';
  }
};

const formatLastActivity = (dateStr) => {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return String(dateStr);
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const isYesterday = d.toDateString() === yesterday.toDateString();

    const timeStr = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
    if (isToday) return `Today, ${timeStr}`;
    if (isYesterday) return `Yesterday`;

    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  } catch {
    return String(dateStr);
  }
};

const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return String(dateStr);
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return String(dateStr);
  }
};

const formatDateTime = (dateStr) => {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return String(dateStr);
    const datePart = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    const timePart = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
    return `${datePart}, ${timePart}`;
  } catch {
    return String(dateStr);
  }
};

const getInitials = (name) => {
  if (!name) return '?';
  const clean = name.replace(/^Adv\.\s+/i, '').trim();
  const parts = clean.split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
};

export default function AdvisorCasesScreen({
  user,
  unreadCount = 0,
  onNavigate,
  initialCaseId = null,
}) {
  const [view, setView] = useState(initialCaseId ? 'detail' : 'list'); // 'list' | 'detail'
  const [selectedCaseId, setSelectedCaseId] = useState(initialCaseId);
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filtering & search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Detail view state
  const [detailCase, setDetailCase] = useState(null);
  const [history, setHistory] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [messages, setMessages] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [detailTab, setDetailTab] = useState('overview'); // 'overview' | 'messages' | 'history'

  // Toast feedback state
  const [toastMessage, setToastMessage] = useState('');

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((current) => (current === msg ? '' : current));
    }, 2800);
  }, []);

  // Fetch assigned cases list
  const fetchAssignedCases = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.assignedCases();
      setCases(res.cases || []);
    } catch (err) {
      if (err.status === 404 || err.message?.includes('not found')) {
        setCases([]);
      } else {
        setError(err.message || 'We couldn’t load your cases. Check your connection and try again.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAssignedCases();
  }, [fetchAssignedCases]);

  // Load detailed case data when a case is selected
  const loadCaseDetail = useCallback(async (caseId) => {
    if (!caseId) return;
    setDetailLoading(true);
    setDetailError('');
    try {
      const [caseRes, historyRes, contactsRes, messagesRes] = await Promise.allSettled([
        api.getCase(caseId),
        api.caseStatusHistory(caseId),
        api.whatsappContacts(caseId),
        api.messages(caseId),
      ]);

      if (caseRes.status === 'fulfilled' && caseRes.value?.case) {
        setDetailCase(caseRes.value.case);
      } else {
        setDetailError(caseRes.reason?.message || "This case record isn't available");
      }

      if (historyRes.status === 'fulfilled') {
        setHistory(historyRes.value?.history || []);
      }

      if (contactsRes.status === 'fulfilled') {
        setContacts(contactsRes.value?.contacts || []);
      }

      if (messagesRes.status === 'fulfilled') {
        setMessages(messagesRes.value?.messages || []);
      }
    } catch (err) {
      setDetailError(err.message || 'Failed to load case detail.');
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedCaseId) {
      loadCaseDetail(selectedCaseId);
    }
  }, [selectedCaseId, loadCaseDetail]);

  // Open a case detail view
  const handleOpenCase = (caseItem) => {
    setSelectedCaseId(caseItem.case_id);
    setDetailCase(caseItem); // Optimistic prefill while full getCase loads
    setDetailTab('overview');
    setView('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Back to list view
  const handleBackToList = () => {
    setView('list');
    setSelectedCaseId(null);
    setDetailCase(null);
    setDetailTab('overview');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Filtered cases list calculation
  const filteredCases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cases.filter((c) => {
      const cStatusNorm = normalizeStatus(c.status);
      const matchesFilter = statusFilter === 'all' || cStatusNorm === statusFilter;
      if (!matchesFilter) return false;

      if (!q) return true;
      const haystack = [
        c.case_number,
        c.case_title,
        c.client_name,
        c.lawyer_name,
        c.district,
        c.state,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [cases, statusFilter, searchQuery]);

  // Status counts for filter chips
  const statusCounts = useMemo(() => {
    const counts = { all: cases.length };
    STATUS_STEPS.forEach((s) => {
      counts[s.key] = cases.filter((c) => normalizeStatus(c.status) === s.key).length;
    });
    return counts;
  }, [cases]);

  // Client & Lawyer contacts for detail view
  const clientContact = useMemo(() => {
    return (
      contacts.find((c) => c.role === 'Client') ||
      (detailCase?.client_name
        ? {
            user_id: detailCase.client_id,
            full_name: detailCase.client_name,
            role: 'Client',
          }
        : null)
    );
  }, [contacts, detailCase]);

  const lawyerContact = useMemo(() => {
    return (
      contacts.find((c) => c.role === 'Lawyer') ||
      (detailCase?.lawyer_name
        ? {
            user_id: detailCase.lawyer_id,
            full_name: detailCase.lawyer_name,
            role: 'Lawyer',
          }
        : null)
    );
  }, [contacts, detailCase]);

  // Open WhatsApp link safely
  const handleOpenWhatsApp = (contact, whoLabel) => {
    if (contact?.whatsapp_url) {
      window.open(contact.whatsapp_url, '_blank', 'noopener,noreferrer');
      showToast(`Opening WhatsApp chat for ${whoLabel || contact.full_name || 'contact'}...`);
    } else {
      showToast(`No verified WhatsApp contact on record for ${whoLabel || 'this person'}.`);
    }
  };

  // Advisor's last message on this case (for Overview tab)
  const myLastGuidance = useMemo(() => {
    const myId = user?.user_id;
    const sent = messages.filter((m) => m.sender_id === myId);
    return sent.length > 0 ? sent[sent.length - 1] : null;
  }, [messages, user?.user_id]);

  // Unread messages from other participants on this case
  const unreadMessagesCount = useMemo(() => {
    const myId = user?.user_id;
    return messages.filter((m) => m.receiver_id === myId && !m.is_read).length;
  }, [messages, user?.user_id]);

  const advisorName = user?.full_name || 'Adv. Meenal Joshi';
  const advisorInitials = getInitials(advisorName);

  return (
    <div className="advisor-screen4-root font-sans antialiased text-[#1A2332]">
      {/* Scoped CSS styling matching stitch-advisor-screen4/legal_advisor_screen4.html */}
      <style>{`
        .advisor-screen4-root {
          --navy: #19385C;
          --navy-900: #10243E;
          --navy-700: #142D4B;
          --navy-tint: #E8EEF5;
          --brass: #8A6414;
          --brass-tint: #FDF6E8;
          --brass-line: #E8D3A3;
          --gold: #F5A623;
          --bg: #F4F6FA;
          --surface: #FFFFFF;
          --text: #1A2332;
          --muted: #5C687D;
          --faint: #8E99AB;
          --line: #DCE2EC;
          --line-soft: #EDF1F7;
          --ok: #0D7A5F;
          --danger: #B42318;
          --danger-tint: #FEE4E2;
          --radius: 12px;
          --serif: "Montserrat", "Source Serif 4", Georgia, serif;
          font-family: "Public Sans", "Inter", system-ui, -apple-system, sans-serif;
          background: transparent;
          color: var(--text);
          line-height: 1.5;
        }

        /* SVG Icons */
        .advisor-screen4-root .ic {
          width: 18px;
          height: 18px;
          stroke: currentColor;
          fill: none;
          stroke-width: 2;
          stroke-linecap: round;
          stroke-linejoin: round;
          flex-shrink: 0;
          display: inline-block;
          vertical-align: middle;
        }
        .advisor-screen4-root .ic.sm {
          width: 15px;
          height: 15px;
        }
        .advisor-screen4-root .ic.lg {
          width: 24px;
          height: 24px;
        }

        /* Shared Components */
        .advisor-screen4-root .card {
          background: var(--surface);
          border: 1px solid var(--line);
          border-radius: var(--radius);
        }
        .advisor-screen4-root .pill {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          border-radius: 999px;
          padding: 3px 11px 3px 9px;
          font-size: 13px;
          font-weight: 600;
          white-space: nowrap;
          line-height: 1.5;
        }
        .advisor-screen4-root .pill i {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: currentColor;
          flex: none;
        }
        .advisor-screen4-root .s-under-review { background: #FDF1D8; color: #7A4F00; }
        .advisor-screen4-root .s-lawyer-selected { background: #ECE7FA; color: #4D3299; }
        .advisor-screen4-root .s-accepted { background: #DDF2EF; color: #0B5F57; }
        .advisor-screen4-root .s-in-progress { background: #E1ECFB; color: #174A94; }
        .advisor-screen4-root .s-closed { background: #EBEEF3; color: #414C61; }

        .advisor-screen4-root .conf {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: var(--brass-tint);
          color: var(--brass);
          border: 1px solid var(--brass-line);
          border-radius: 999px;
          padding: 3px 12px 3px 9px;
          font-size: 13px;
          font-weight: 600;
          white-space: nowrap;
        }
        .advisor-screen4-root .btn {
          height: 42px;
          border-radius: 8px;
          border: 1px solid var(--line);
          background: #fff;
          padding: 0 16px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          font-weight: 600;
          white-space: nowrap;
          cursor: pointer;
          transition: background-color 0.15s ease, border-color 0.15s ease;
          color: var(--text);
          font-size: 14px;
        }
        .advisor-screen4-root .btn:hover:not(:disabled) {
          background: #F4F6FA;
        }
        .advisor-screen4-root .btn.primary {
          background: var(--navy);
          color: #fff;
          border-color: var(--navy);
        }
        .advisor-screen4-root .btn.primary:hover:not(:disabled) {
          background: var(--navy-700);
        }
        .advisor-screen4-root .btn.wa {
          color: var(--ok);
          border-color: #A3D9C9;
          background: #F0FAF7;
        }
        .advisor-screen4-root .btn.wa:hover:not(:disabled) {
          background: #E2F5EF;
        }
        .advisor-screen4-root .btn.sm {
          height: 34px;
          padding: 0 12px;
          font-size: 13px;
        }
        .advisor-screen4-root .btn.ico {
          width: 38px;
          height: 38px;
          padding: 0;
          flex: none;
        }
        .advisor-screen4-root .btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        .advisor-screen4-root .link-btn {
          background: none;
          border: 0;
          padding: 0;
          color: var(--navy);
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          gap: 4px;
          cursor: pointer;
          font-size: 13.5px;
        }
        .advisor-screen4-root .link-btn:hover {
          text-decoration: underline;
        }
        .advisor-screen4-root h1 {
          font-family: var(--serif);
          font-weight: 600;
          font-size: 28px;
          line-height: 1.2;
          letter-spacing: -0.01em;
          color: var(--text);
        }
        .advisor-screen4-root h2 {
          font-size: 16px;
          font-weight: 600;
          line-height: 1.3;
          color: var(--text);
        }
        .advisor-screen4-root .sub {
          margin-top: 4px;
          color: var(--muted);
          font-size: 14px;
        }
        .advisor-screen4-root .hint {
          margin-top: 2px;
          color: var(--muted);
          font-size: 13.5px;
        }

        /* Top Bar Navigation / Breadcrumbs */
        .advisor-screen4-root .screen-topbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 0 0 16px 0;
          margin-bottom: 8px;
          border-bottom: 1px solid var(--line-soft);
        }
        .advisor-screen4-root .crumbs {
          display: flex;
          align-items: center;
          gap: 8px;
          color: var(--muted);
          font-size: 14px;
        }
        .advisor-screen4-root .crumbs button {
          background: none;
          border: none;
          padding: 0;
          color: var(--muted);
          font: inherit;
          cursor: pointer;
        }
        .advisor-screen4-root .crumbs button:hover {
          color: var(--text);
          text-decoration: underline;
        }
        .advisor-screen4-root .crumbs [aria-current] {
          color: var(--text);
          font-weight: 600;
        }

        /* List View */
        .advisor-screen4-root .page-head {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 16px;
          margin-bottom: 20px;
        }
        .advisor-screen4-root .toolbar {
          display: flex;
          gap: 12px 16px;
          align-items: center;
          margin-bottom: 16px;
          flex-wrap: wrap;
        }
        .advisor-screen4-root .search {
          position: relative;
          flex: 0 1 340px;
          min-width: 220px;
        }
        .advisor-screen4-root .search input {
          width: 100%;
          height: 42px;
          border: 1px solid var(--line);
          border-radius: 8px;
          background: #fff;
          padding: 0 12px 0 40px;
          font: inherit;
          color: var(--text);
          font-size: 14px;
        }
        .advisor-screen4-root .search input:focus {
          outline: none;
          border-color: var(--navy);
          box-shadow: 0 0 0 3px rgba(25, 56, 92, 0.12);
        }
        .advisor-screen4-root .search .ic {
          position: absolute;
          left: 12px;
          top: 12px;
          color: var(--muted);
          pointer-events: none;
        }
        .advisor-screen4-root .chips {
          display: flex;
          gap: 8px;
          overflow-x: auto;
          padding: 2px;
          scrollbar-width: none;
          min-width: 0;
        }
        .advisor-screen4-root .chips::-webkit-scrollbar {
          display: none;
        }
        .advisor-screen4-root .chip {
          height: 38px;
          border: 1px solid var(--line);
          background: #fff;
          border-radius: 999px;
          padding: 0 14px;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          font-weight: 500;
          color: var(--muted);
          white-space: nowrap;
          cursor: pointer;
          font-size: 13.5px;
          transition: all 0.15s ease;
        }
        .advisor-screen4-root .chip b {
          font-weight: 700;
          color: var(--text);
          font-variant-numeric: tabular-nums;
        }
        .advisor-screen4-root .chip:hover:not(:disabled) {
          background: #F4F6FA;
        }
        .advisor-screen4-root .chip[aria-pressed=true] {
          background: var(--navy);
          border-color: var(--navy);
          color: #fff;
        }
        .advisor-screen4-root .chip[aria-pressed=true] b {
          color: #fff;
        }
        .advisor-screen4-root .chip:disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }

        /* Cases Table & Rows */
        .advisor-screen4-root .list {
          overflow: hidden;
        }
        .advisor-screen4-root .thead,
        .advisor-screen4-root .row {
          display: grid;
          grid-template-columns: minmax(260px, 2.6fr) minmax(130px, 1.2fr) minmax(140px, 1.4fr) 140px 120px 88px 24px;
          gap: 16px;
          align-items: center;
          padding: 0 20px;
        }
        .advisor-screen4-root .thead {
          height: 44px;
          color: var(--muted);
          font-size: 13px;
          font-weight: 600;
          border-bottom: 1px solid var(--line);
          background: #F8F9FB;
        }
        .advisor-screen4-root .row {
          min-height: 78px;
          padding-top: 13px;
          padding-bottom: 13px;
          border-bottom: 1px solid var(--line-soft);
          position: relative;
          text-decoration: none;
          color: inherit;
          cursor: pointer;
          transition: background-color 0.12s ease;
        }
        .advisor-screen4-root .row:last-of-type {
          border-bottom: 0;
        }
        .advisor-screen4-root .row:hover {
          background: #F7F9FC;
        }
        .advisor-screen4-root .cid {
          display: block;
          font-size: 12.5px;
          color: var(--muted);
          font-variant-numeric: tabular-nums;
          font-weight: 600;
          letter-spacing: 0.01em;
        }
        .advisor-screen4-root .ctitle {
          display: block;
          font-weight: 600;
          line-height: 1.35;
          margin-top: 1px;
          color: var(--text);
        }
        .advisor-screen4-root .cell {
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          font-size: 14px;
        }
        .advisor-screen4-root .cell.wrap {
          white-space: normal;
        }
        .advisor-screen4-root .muted {
          color: var(--muted);
        }
        .advisor-screen4-root .lbl-m {
          display: none;
          font-size: 12px;
          font-weight: 600;
          color: var(--muted);
          text-transform: uppercase;
          letter-spacing: 0.03em;
          margin-bottom: 2px;
        }
        .advisor-screen4-root .new-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: var(--navy);
          color: #fff;
          border-radius: 999px;
          padding: 2px 10px;
          font-size: 12px;
          font-weight: 700;
          white-space: nowrap;
        }
        .advisor-screen4-root .tfoot {
          padding: 12px 20px;
          border-top: 1px solid var(--line-soft);
          color: var(--muted);
          font-size: 13.5px;
          background: #F8F9FB;
        }
        .advisor-screen4-root .c-chev {
          color: var(--faint);
          display: flex;
          justify-content: flex-end;
        }

        /* Skeletons */
        .advisor-screen4-root .sk {
          display: block;
          border-radius: 6px;
          height: 14px;
          background: linear-gradient(90deg, #E9EDF3 25%, #F5F7FA 37%, #E9EDF3 63%);
          background-size: 400% 100%;
          animation: advisor-sh 1.5s ease infinite;
        }
        .advisor-screen4-root .sk.pill-sk {
          height: 26px;
          border-radius: 999px;
          width: 110px;
        }
        .advisor-screen4-root .sk.chip-sk {
          height: 38px;
          width: 104px;
          border-radius: 999px;
          flex: none;
        }
        @keyframes advisor-sh {
          0% { background-position: 100% 50%; }
          100% { background-position: 0 50%; }
        }
        .advisor-screen4-root .loading-line {
          display: flex;
          align-items: center;
          gap: 8px;
          color: var(--muted);
          font-size: 14px;
          margin: 0 0 12px;
        }
        .advisor-screen4-root .spin {
          animation: advisor-spin 1.1s linear infinite;
        }
        @keyframes advisor-spin {
          to { transform: rotate(360deg); }
        }

        /* States: Empty, Error */
        .advisor-screen4-root .state {
          padding: 60px 24px 64px;
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
        }
        .advisor-screen4-root .state .ill {
          width: 64px;
          height: 64px;
          border-radius: 50%;
          background: var(--navy-tint);
          color: var(--navy);
          display: grid;
          place-items: center;
          margin-bottom: 6px;
        }
        .advisor-screen4-root .state .ill .ic {
          width: 28px;
          height: 28px;
        }
        .advisor-screen4-root .state h2 {
          font-family: var(--serif);
          font-size: 22px;
          font-weight: 600;
        }
        .advisor-screen4-root .state p {
          max-width: 48ch;
          color: var(--muted);
          font-size: 14.5px;
        }
        .advisor-screen4-root .state .btns {
          display: flex;
          gap: 10px;
          margin-top: 14px;
          flex-wrap: wrap;
          justify-content: center;
        }
        .advisor-screen4-root .state.err .ill {
          background: var(--danger-tint);
          color: var(--danger);
        }
        .advisor-screen4-root .err-code {
          font-size: 13px;
          color: var(--muted);
          margin-top: 8px !important;
          font-variant-numeric: tabular-nums;
        }

        /* Detail View: Docket & Layout */
        .advisor-screen4-root .docket {
          overflow: hidden;
          margin-bottom: 16px;
        }
        .advisor-screen4-root .docket-tab {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px 12px;
          flex-wrap: wrap;
          background: var(--navy-tint);
          border-bottom: 1px solid #D3DDED;
          padding: 10px 24px;
        }
        .advisor-screen4-root .docket-id {
          font-weight: 700;
          color: var(--navy);
          font-variant-numeric: tabular-nums;
          display: flex;
          gap: 8px;
          align-items: center;
          font-size: 14px;
        }
        .advisor-screen4-root .docket-id span {
          font-weight: 500;
          color: var(--muted);
        }
        .advisor-screen4-root .docket-body {
          padding: 20px 24px 22px;
          display: flex;
          justify-content: space-between;
          gap: 24px;
          align-items: flex-start;
        }
        .advisor-screen4-root .docket-title {
          font-family: var(--serif);
          font-size: 26px;
          line-height: 1.2;
          font-weight: 600;
          letter-spacing: -0.01em;
          margin: 0 0 12px;
          color: var(--text);
        }
        .advisor-screen4-root .meta {
          display: flex;
          flex-wrap: wrap;
          gap: 8px 20px;
          align-items: center;
          color: var(--muted);
          font-size: 13.5px;
        }
        .advisor-screen4-root .actions {
          display: flex;
          gap: 10px;
          flex: none;
        }

        /* Detail Tabs */
        .advisor-screen4-root .tabs {
          display: flex;
          gap: 4px;
          border-bottom: 1px solid var(--line);
          margin-bottom: 20px;
          overflow-x: auto;
          scrollbar-width: none;
        }
        .advisor-screen4-root .tabs::-webkit-scrollbar {
          display: none;
        }
        .advisor-screen4-root .tab {
          background: none;
          border: 0;
          padding: 12px 16px;
          font-weight: 600;
          color: var(--muted);
          position: relative;
          white-space: nowrap;
          display: flex;
          gap: 8px;
          align-items: center;
          min-height: 46px;
          cursor: pointer;
          font-size: 14px;
          font-family: inherit;
        }
        .advisor-screen4-root .tab:hover {
          color: var(--text);
        }
        .advisor-screen4-root .tab[aria-selected=true] {
          color: var(--navy);
        }
        .advisor-screen4-root .tab[aria-selected=true]::after {
          content: '';
          position: absolute;
          left: 8px;
          right: 8px;
          bottom: -1px;
          height: 3px;
          background: var(--navy);
          border-radius: 3px 3px 0 0;
        }
        .advisor-screen4-root .tab .count {
          background: var(--gold);
          color: #2A1D00;
          border-radius: 999px;
          font-size: 12px;
          font-weight: 700;
          min-width: 20px;
          height: 20px;
          padding: 0 6px;
          display: grid;
          place-items: center;
        }
        .advisor-screen4-root .short {
          display: none;
        }

        /* Detail Grid: Left col + Right rail */
        .advisor-screen4-root .detail-grid {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 340px;
          gap: 24px;
          align-items: start;
        }
        .advisor-screen4-root .col,
        .advisor-screen4-root .rail {
          display: flex;
          flex-direction: column;
          gap: 16px;
          min-width: 0;
        }
        .advisor-screen4-root .pad {
          padding: 20px 24px;
        }
        .advisor-screen4-root .summary-text {
          margin-top: 14px;
          font-size: 15.5px;
          line-height: 1.65;
          max-width: 66ch;
          color: var(--text);
          white-space: pre-wrap;
        }
        .advisor-screen4-root .notice {
          display: flex;
          gap: 12px;
          align-items: center;
          flex-wrap: wrap;
          background: #EAF1FC;
          border: 1px solid #C9DAF5;
          border-radius: 10px;
          padding: 12px 14px;
          color: #173E7A;
          margin-top: 14px;
        }
        .advisor-screen4-root .notice .grow {
          flex: 1;
          font-weight: 600;
          min-width: 180px;
          font-size: 13.5px;
        }
        .advisor-screen4-root .last-msg {
          margin-top: 16px;
          border-left: 3px solid var(--navy);
          padding: 2px 0 2px 14px;
        }
        .advisor-screen4-root .last-msg small {
          display: block;
          color: var(--muted);
          margin-bottom: 4px;
          font-size: 12.5px;
        }
        .advisor-screen4-root .clamp {
          display: -webkit-box;
          -webkit-line-clamp: 3;
          -webkit-box-orient: vertical;
          overflow: hidden;
          font-size: 14px;
          line-height: 1.5;
        }
        .advisor-screen4-root .card-head {
          display: flex;
          justify-content: space-between;
          align-items: baseline;
          gap: 12px;
        }

        /* Timeline in Detail View */
        .advisor-screen4-root .tl {
          list-style: none;
          margin: 16px 0 0;
          padding: 0;
        }
        .advisor-screen4-root .tl li {
          position: relative;
          padding: 0 0 18px 28px;
        }
        .advisor-screen4-root .tl li:last-child {
          padding-bottom: 0;
        }
        .advisor-screen4-root .tl li::before {
          content: '';
          position: absolute;
          left: 4px;
          top: 6px;
          width: 12px;
          height: 12px;
          border-radius: 50%;
          background: #fff;
          border: 2px solid var(--navy);
        }
        .advisor-screen4-root .tl li.adv::before {
          border-color: var(--gold);
          background: var(--gold);
        }
        .advisor-screen4-root .tl li::after {
          content: '';
          position: absolute;
          left: 9.5px;
          top: 20px;
          bottom: -4px;
          width: 1px;
          background: var(--line);
        }
        .advisor-screen4-root .tl li:last-child::after {
          display: none;
        }
        .advisor-screen4-root .tl-h {
          display: flex;
          justify-content: space-between;
          gap: 12px;
        }
        .advisor-screen4-root .tl-h b {
          font-weight: 600;
          font-size: 14px;
        }
        .advisor-screen4-root .tl time {
          color: var(--muted);
          font-size: 12.5px;
          white-space: nowrap;
          font-variant-numeric: tabular-nums;
        }
        .advisor-screen4-root .tl p {
          margin-top: 2px;
          color: var(--muted);
          font-size: 13.5px;
          line-height: 1.45;
        }

        /* Status Steps Card */
        .advisor-screen4-root .steps {
          list-style: none;
          margin: 16px 0 0;
          padding: 0;
        }
        .advisor-screen4-root .steps li {
          display: flex;
          gap: 12px;
          position: relative;
          padding-bottom: 16px;
          align-items: flex-start;
        }
        .advisor-screen4-root .steps li:last-child {
          padding-bottom: 0;
        }
        .advisor-screen4-root .steps li::after {
          content: '';
          position: absolute;
          left: 11px;
          top: 26px;
          bottom: 2px;
          width: 2px;
          background: var(--line);
        }
        .advisor-screen4-root .steps li.done::after {
          background: var(--navy);
        }
        .advisor-screen4-root .steps li:last-child::after {
          display: none;
        }
        .advisor-screen4-root .mk {
          width: 24px;
          height: 24px;
          border-radius: 50%;
          flex: none;
          display: grid;
          place-items: center;
          border: 2px solid var(--line);
          background: #fff;
          color: #fff;
        }
        .advisor-screen4-root .mk .ic {
          width: 13px;
          height: 13px;
          stroke-width: 3;
        }
        .advisor-screen4-root .done .mk {
          background: var(--navy);
          border-color: var(--navy);
        }
        .advisor-screen4-root .cur .mk {
          border-color: var(--navy);
          box-shadow: 0 0 0 4px var(--navy-tint);
        }
        .advisor-screen4-root .cur .mk i {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: var(--navy);
          display: block;
        }
        .advisor-screen4-root .step-t {
          font-weight: 500;
          color: var(--muted);
          line-height: 24px;
          font-size: 13.5px;
        }
        .advisor-screen4-root .done .step-t {
          color: var(--text);
        }
        .advisor-screen4-root .cur .step-t {
          color: var(--text);
          font-weight: 700;
        }
        .advisor-screen4-root .step-d {
          display: block;
          font-size: 12.5px;
          color: var(--muted);
          line-height: 1.3;
          margin-top: -1px;
        }

        /* People Card */
        .advisor-screen4-root .person {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 0;
          border-top: 1px solid var(--line-soft);
        }
        .advisor-screen4-root .people-list .person:first-child {
          border-top: 0;
          padding-top: 0;
        }
        .advisor-screen4-root .people-list .person:last-child {
          padding-bottom: 0;
        }
        .advisor-screen4-root .person .who {
          flex: 1;
          min-width: 0;
        }
        .advisor-screen4-root .person b {
          display: block;
          font-weight: 600;
          line-height: 1.3;
          font-size: 14px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .advisor-screen4-root .person .role {
          font-size: 12.5px;
          color: var(--muted);
          display: flex;
          align-items: center;
          gap: 4px;
        }
        .advisor-screen4-root .person .role .ic {
          color: var(--ok);
          width: 14px;
          height: 14px;
        }
        .advisor-screen4-root .avatar {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          background: var(--navy-tint);
          color: var(--navy);
          font-weight: 600;
          font-size: 13px;
          display: grid;
          place-items: center;
          flex: none;
        }
        .advisor-screen4-root .note {
          display: flex;
          gap: 10px;
          color: var(--muted);
          font-size: 13px;
          padding: 0 4px;
          line-height: 1.4;
        }
        .advisor-screen4-root .note .ic {
          color: var(--brass);
          width: 16px;
          height: 16px;
          margin-top: 2px;
        }

        /* Toast Feedback Notification */
        .advisor-screen4-root .toast {
          position: fixed;
          left: 50%;
          bottom: 28px;
          transform: translate(-50%, 16px);
          background: var(--navy-900);
          color: #fff;
          padding: 10px 18px;
          border-radius: 10px;
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.2s, transform 0.2s;
          z-index: 200;
          max-width: 90vw;
          text-align: center;
          font-size: 13.5px;
          box-shadow: 0 4px 14px rgba(0, 0, 0, 0.2);
        }
        .advisor-screen4-root .toast.show {
          opacity: 1;
          transform: translate(-50%, 0);
          pointer-events: auto;
        }

        /* Responsive Media Queries */
        @media (max-width: 1188px) {
          .advisor-screen4-root .thead {
            display: none;
          }
          .advisor-screen4-root .row {
            grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
            grid-template-areas:
              "case case"
              "client lawyer"
              "status last";
            gap: 10px 16px;
            padding: 16px;
          }
          .advisor-screen4-root .c-case {
            grid-area: case;
            padding-right: 72px;
          }
          .advisor-screen4-root .c-client { grid-area: client; }
          .advisor-screen4-root .c-lawyer { grid-area: lawyer; }
          .advisor-screen4-root .c-status { grid-area: status; }
          .advisor-screen4-root .c-last {
            grid-area: last;
            text-align: right;
          }
          .advisor-screen4-root .c-unread {
            position: absolute;
            top: 14px;
            right: 16px;
          }
          .advisor-screen4-root .c-chev,
          .advisor-screen4-root .c-unread .muted {
            display: none;
          }
          .advisor-screen4-root .lbl-m {
            display: block;
          }
          .advisor-screen4-root .cell {
            white-space: normal;
          }
        }

        @media (max-width: 1100px) {
          .advisor-screen4-root .detail-grid {
            display: flex;
            flex-direction: column;
            align-items: stretch;
            gap: 16px;
          }
          .advisor-screen4-root .col,
          .advisor-screen4-root .rail {
            display: contents;
          }
          .advisor-screen4-root .o1 { order: 1; }
          .advisor-screen4-root .o2 { order: 2; }
          .advisor-screen4-root .o3 { order: 3; }
          .advisor-screen4-root .o4 { order: 4; }
          .advisor-screen4-root .o5 { order: 5; }
          .advisor-screen4-root .o6 { order: 6; }
        }

        @media (max-width: 900px) {
          .advisor-screen4-root h1 {
            font-size: 24px;
          }
          .advisor-screen4-root .page-head {
            flex-direction: column;
            align-items: flex-start;
            gap: 12px;
          }
          .advisor-screen4-root .toolbar {
            flex-direction: column;
            align-items: stretch;
          }
          .advisor-screen4-root .search {
            flex: none;
            min-width: 0;
            width: 100%;
          }
          .advisor-screen4-root .docket-tab {
            padding: 10px 16px;
          }
          .advisor-screen4-root .docket-body {
            flex-direction: column;
            padding: 16px 16px 18px;
            gap: 16px;
          }
          .advisor-screen4-root .docket-title {
            font-size: 22px;
          }
          .advisor-screen4-root .actions {
            width: 100%;
          }
          .advisor-screen4-root .actions .btn {
            flex: 1;
            min-width: 0;
            height: 44px;
            padding: 0 10px;
          }
          .advisor-screen4-root .tabs {
            margin: 0 -4px 16px;
            padding: 0 4px;
          }
          .advisor-screen4-root .long {
            display: none;
          }
          .advisor-screen4-root .short {
            display: inline;
          }
          .advisor-screen4-root .pad {
            padding: 16px;
          }
          .advisor-screen4-root .summary-text {
            font-size: 14.5px;
          }
          .advisor-screen4-root .toast {
            bottom: 74px;
          }
        }
      `}</style>

      {/* Breadcrumb Topbar when inside Detail view or Top Header */}
      {view === 'detail' && detailCase && (
        <div className="screen-topbar" id="screen4-detail-topbar">
          <div className="crumbs">
            <button type="button" onClick={handleBackToList} aria-label="Go back to assigned cases list">
              Assigned cases
            </button>
            <svg className="ic sm" aria-hidden="true" viewBox="0 0 24 24">
              <path d="m9 18 6-6-6-6" />
            </svg>
            <span aria-current="page">{detailCase.case_number}</span>
          </div>
          <button
            type="button"
            className="btn sm"
            onClick={handleBackToList}
            aria-label="Back to assigned cases"
          >
            <svg className="ic sm" aria-hidden="true" viewBox="0 0 24 24">
              <path d="m12 19-7-7 7-7" />
              <path d="M19 12H5" />
            </svg>
            <span>All cases</span>
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 1. LIST VIEW */}
      {/* ========================================================================= */}
      {view === 'list' && (
        <div id="advisor-cases-list-view">
          {/* Page Head */}
          <div className="page-head">
            <div>
              <h1 id="cases-heading">Assigned cases</h1>
              <p className="sub">Cases where you are the legal advisor.</p>
            </div>
            <span className="conf">
              <svg className="ic sm" aria-hidden="true" viewBox="0 0 24 24">
                <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              <span>Confidential case information</span>
            </span>
          </div>

          {/* Search & Filter Toolbar */}
          <div className="toolbar">
            <div className="search">
              <label className="sr-only" htmlFor="screen4-search-input">
                Search cases
              </label>
              <svg className="ic" aria-hidden="true" viewBox="0 0 24 24">
                <path d="m21 21-4.34-4.34" />
                <circle cx="11" cy="11" r="8" />
              </svg>
              <input
                id="screen4-search-input"
                type="search"
                placeholder="Search by case ID, title or client"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                disabled={loading}
              />
            </div>

            {/* Status Filter Chips */}
            <div className="chips" role="group" aria-label="Filter by status" id="status-chips">
              {STATUS_KEYS.map((k) => {
                const count = statusCounts[k] || 0;
                const isSelected = statusFilter === k;
                const label = k === 'all' ? 'All' : formatStatusLabel(k);
                return (
                  <button
                    key={k}
                    type="button"
                    className="chip"
                    aria-pressed={isSelected}
                    disabled={loading}
                    onClick={() => setStatusFilter(k)}
                  >
                    <span>{label}</span>
                    <b>{count}</b>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Loading line indicator if re-fetching */}
          {loading && (
            <p className="loading-line" role="status">
              <svg className="ic sm spin" aria-hidden="true" viewBox="0 0 24 24">
                <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
                <path d="M21 3v5h-5" />
                <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
                <path d="M8 16H3v5" />
              </svg>
              <span>Loading your assigned cases…</span>
            </p>
          )}

          {/* Card Container for Table / States */}
          <section
            className="card list"
            id="assigned-cases-table-card"
            aria-busy={loading}
            aria-labelledby="cases-heading"
          >
            {/* STATE 2: LOADING */}
            {loading && cases.length === 0 ? (
              <div>
                <div className="thead" aria-hidden="true">
                  <div>Case</div>
                  <div>Client</div>
                  <div>Case lawyer</div>
                  <div>Status</div>
                  <div>Last activity</div>
                  <div>Messages</div>
                  <div></div>
                </div>
                {Array.from({ length: 5 }).map((_, i) => (
                  <div className="row" key={i} aria-hidden="true">
                    <div className="c-case">
                      <span className="sk" style={{ width: '96px', height: '11px', marginBottom: '8px' }} />
                      <span className="sk" style={{ width: '82%' }} />
                    </div>
                    <div className="c-client">
                      <span className="sk" style={{ width: '80%' }} />
                    </div>
                    <div className="c-lawyer">
                      <span className="sk" style={{ width: '86%' }} />
                    </div>
                    <div className="c-status">
                      <span className="sk pill-sk" />
                    </div>
                    <div className="c-last">
                      <span className="sk" style={{ width: '70px', marginLeft: 'auto' }} />
                    </div>
                    <div className="c-unread"></div>
                    <div className="c-chev"></div>
                  </div>
                ))}
              </div>
            ) : error ? (
              /* STATE 4: ERROR */
              <div className="state err" role="alert" id="screen4-error-state">
                <div className="ill">
                  <svg className="ic lg" aria-hidden="true" viewBox="0 0 24 24">
                    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
                    <path d="M12 9v4" />
                    <path d="M12 17h.01" />
                  </svg>
                </div>
                <h2>We couldn’t load your cases</h2>
                <p>{error}</p>
                <div className="btns">
                  <button type="button" className="btn primary" onClick={fetchAssignedCases}>
                    <svg className="ic sm" aria-hidden="true" viewBox="0 0 24 24">
                      <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
                      <path d="M21 3v5h-5" />
                      <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
                      <path d="M8 16H3v5" />
                    </svg>
                    <span>Try again</span>
                  </button>
                  {onNavigate && (
                    <button type="button" className="btn" onClick={() => onNavigate('dashboard')}>
                      Go to dashboard
                    </button>
                  )}
                </div>
                <p className="err-code">Status: Network / Server Response</p>
              </div>
            ) : cases.length === 0 ? (
              /* STATE 3: EMPTY */
              <div className="state" id="screen4-empty-state">
                <div className="ill">
                  <svg className="ic lg" aria-hidden="true" viewBox="0 0 24 24">
                    <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
                    <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
                  </svg>
                </div>
                <h2>No cases assigned yet</h2>
                <p>
                  When you’re assigned to a case, it appears here and you get a notification. Case details
                  stay confidential to the people on the case.
                </p>
                <div className="btns">
                  {onNavigate && (
                    <button
                      type="button"
                      className="btn primary"
                      onClick={() => onNavigate('verification')}
                    >
                      <svg className="ic sm" aria-hidden="true" viewBox="0 0 24 24">
                        <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
                        <path d="m9 12 2 2 4-4" />
                      </svg>
                      <span>Check your verification</span>
                    </button>
                  )}
                  {onNavigate && (
                    <button type="button" className="btn" onClick={() => onNavigate('dashboard')}>
                      Go to dashboard
                    </button>
                  )}
                </div>
              </div>
            ) : filteredCases.length === 0 ? (
              /* SEARCH / FILTER EMPTY */
              <div className="state" id="screen4-no-matches-state">
                <div className="ill">
                  <svg className="ic lg" aria-hidden="true" viewBox="0 0 24 24">
                    <path d="m21 21-4.34-4.34" />
                    <circle cx="11" cy="11" r="8" />
                  </svg>
                </div>
                <h2>No matching cases</h2>
                <p>
                  Nothing matches “{searchQuery}”
                  {statusFilter !== 'all' ? ` in ${formatStatusLabel(statusFilter)}` : ''}. Try a
                  different search or status filter.
                </p>
                <div className="btns">
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      setSearchQuery('');
                      setStatusFilter('all');
                    }}
                  >
                    Clear search and filters
                  </button>
                </div>
              </div>
            ) : (
              /* STATE 1: POPULATED CASES LIST & STATE 7: MOBILE CARDS */
              <div>
                <div className="thead" aria-hidden="true">
                  <div>Case</div>
                  <div>Client</div>
                  <div>Case lawyer</div>
                  <div>Status</div>
                  <div>Last activity</div>
                  <div>Messages</div>
                  <div></div>
                </div>

                {filteredCases.map((c) => {
                  const clientName = c.client_name || c.client || 'Client';
                  const lawyerName =
                    c.lawyer_name ||
                    c.lawyer ||
                    (normalizeStatus(c.status) === 'under-review' ? 'Not selected yet' : 'Case lawyer');
                  const unread = c.unread_count || c.unread || 0;

                  return (
                    <div
                      key={c.case_id}
                      role="button"
                      tabIndex={0}
                      className="row"
                      onClick={() => handleOpenCase(c)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleOpenCase(c);
                        }
                      }}
                      aria-label={`Open case ${c.case_number}, ${c.case_title}`}
                    >
                      <div className="cell c-case wrap">
                        <span className="cid">{c.case_number}</span>
                        <span className="ctitle">{c.case_title}</span>
                      </div>
                      <div className="cell c-client">
                        <span className="lbl-m">Client</span>
                        <span>{clientName}</span>
                      </div>
                      <div
                        className={`cell c-lawyer ${
                          lawyerName === 'Not selected yet' ? 'muted' : ''
                        }`}
                      >
                        <span className="lbl-m">Case lawyer</span>
                        <span>{lawyerName}</span>
                      </div>
                      <div className="c-status">
                        <span className={`pill ${getStatusPillClass(c.status)}`}>
                          <i></i>
                          <span>{formatStatusLabel(c.status)}</span>
                        </span>
                      </div>
                      <div className="cell c-last muted">
                        <span className="lbl-m">Last activity</span>
                        <span>{formatLastActivity(c.last_updated || c.updated_at || c.submission_date || c.created_at)}</span>
                      </div>
                      <div className="c-unread">
                        {unread > 0 ? (
                          <span className="new-badge">{unread} new</span>
                        ) : (
                          <span className="muted" aria-label="No new messages">
                            —
                          </span>
                        )}
                      </div>
                      <div className="c-chev" aria-hidden="true">
                        <svg className="ic sm" viewBox="0 0 24 24">
                          <path d="m9 18 6-6-6-6" />
                        </svg>
                      </div>
                    </div>
                  );
                })}

                <div className="tfoot">
                  Showing {filteredCases.length} of {cases.length} cases
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. CASE DETAIL WORKSPACE & 8. MOBILE CASE DETAIL */}
      {/* ========================================================================= */}
      {view === 'detail' && (
        <div id="advisor-cases-detail-view">
          {detailLoading && !detailCase ? (
            <div className="state">
              <div className="ill">
                <svg className="ic lg spin" viewBox="0 0 24 24">
                  <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
                  <path d="M21 3v5h-5" />
                  <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
                  <path d="M8 16H3v5" />
                </svg>
              </div>
              <h2>Loading case record…</h2>
              <p>Fetching participants, case history, and communications.</p>
            </div>
          ) : detailError && !detailCase ? (
            <div className="state err">
              <div className="ill">
                <svg className="ic lg" viewBox="0 0 24 24">
                  <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
                  <path d="M12 9v4" />
                  <path d="M12 17h.01" />
                </svg>
              </div>
              <h2>Couldn’t load case details</h2>
              <p>{detailError}</p>
              <div className="btns">
                <button
                  type="button"
                  className="btn primary"
                  onClick={() => loadCaseDetail(selectedCaseId)}
                >
                  Try again
                </button>
                <button type="button" className="btn" onClick={handleBackToList}>
                  Back to cases
                </button>
              </div>
            </div>
          ) : detailCase ? (
            <>
              {/* Docket Top Banner Card */}
              <section className="card docket" aria-label={`Case ${detailCase.case_number}`}>
                <div className="docket-tab">
                  <div className="docket-id">
                    <span>Case</span>
                    <strong>{detailCase.case_number}</strong>
                  </div>
                  <span className="conf">
                    <svg className="ic sm" aria-hidden="true" viewBox="0 0 24 24">
                      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                    <span>Confidential case information</span>
                  </span>
                </div>
                <div className="docket-body">
                  <div>
                    <h1 className="docket-title">{detailCase.case_title}</h1>
                    <div className="meta">
                      <span className={`pill ${getStatusPillClass(detailCase.status)}`}>
                        <i></i>
                        <span>{formatStatusLabel(detailCase.status)}</span>
                      </span>
                      <span>Submitted {formatDate(detailCase.submission_date || detailCase.created_at)}</span>
                      <span>Last activity {formatLastActivity(detailCase.last_updated || detailCase.updated_at || detailCase.submission_date || detailCase.created_at)}</span>
                    </div>
                  </div>

                  <div className="actions">
                    {detailCase.lawyer_name && (
                      <button
                        type="button"
                        className="btn primary"
                        onClick={() => {
                          setDetailTab('messages');
                        }}
                      >
                        <svg className="ic sm" aria-hidden="true" viewBox="0 0 24 24">
                          <path d="M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                          <path d="M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1" />
                        </svg>
                        <span>Message lawyer</span>
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn wa"
                      onClick={() => handleOpenWhatsApp(clientContact, 'Client')}
                    >
                      <svg className="ic sm" aria-hidden="true" viewBox="0 0 24 24">
                        <path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719" />
                      </svg>
                      <span className="long">WhatsApp client</span>
                      <span className="short">WhatsApp</span>
                    </button>
                  </div>
                </div>
              </section>

              {/* Sub-navigation Tabs */}
              <div className="tabs" role="tablist" aria-label="Case sections">
                <button
                  type="button"
                  role="tab"
                  className="tab"
                  aria-selected={detailTab === 'overview'}
                  onClick={() => setDetailTab('overview')}
                >
                  <span className="long">Overview</span>
                  <span className="short">Overview</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  className="tab"
                  aria-selected={detailTab === 'messages'}
                  onClick={() => setDetailTab('messages')}
                >
                  <span className="long">Guidance &amp; messages</span>
                  <span className="short">Messages</span>
                  {unreadMessagesCount > 0 && (
                    <span className="count">{unreadMessagesCount}</span>
                  )}
                </button>
                <button
                  type="button"
                  role="tab"
                  className="tab"
                  aria-selected={detailTab === 'history'}
                  onClick={() => setDetailTab('history')}
                >
                  <span className="long">Case history</span>
                  <span className="short">History</span>
                </button>
              </div>

              {/* TAB CONTENT: Overview / Messages / History */}
              <div role="tabpanel">
                {/* ------------------------------------------------------------- */}
                {/* TAB 1: OVERVIEW */}
                {/* ------------------------------------------------------------- */}
                {detailTab === 'overview' && (
                  <div className="detail-grid">
                    {/* Left Column */}
                    <div className="col">
                      {/* Case Summary */}
                      <section className="card pad o1" aria-labelledby="h-summary">
                        <h2 id="h-summary">Case summary</h2>
                        <p className="hint">As written by the client</p>
                        <p className="summary-text">
                          {detailCase.case_description || detailCase.summary || detailCase.facts || 'No summary provided.'}
                        </p>
                      </section>

                      {/* Your Guidance Preview Card */}
                      <section className="card pad o2" aria-labelledby="h-guidance">
                        <div className="card-head">
                          <h2 id="h-guidance">Your guidance</h2>
                          {myLastGuidance && (
                            <button
                              type="button"
                              className="link-btn"
                              onClick={() => setDetailTab('messages')}
                            >
                              <span>Open conversation</span>
                              <svg className="ic sm" viewBox="0 0 24 24">
                                <path d="m9 18 6-6-6-6" />
                              </svg>
                            </button>
                          )}
                        </div>

                        {unreadMessagesCount > 0 && (
                          <div className="notice">
                            <svg className="ic sm" viewBox="0 0 24 24">
                              <path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z" />
                              <path d="M7 11h10" />
                              <path d="M7 15h6" />
                              <path d="M7 7h8" />
                            </svg>
                            <span className="grow">
                              {unreadMessagesCount} new message{unreadMessagesCount > 1 ? 's' : ''} on this case thread
                            </span>
                            <button
                              type="button"
                              className="btn primary sm"
                              onClick={() => setDetailTab('messages')}
                            >
                              Read and reply
                            </button>
                          </div>
                        )}

                        {myLastGuidance ? (
                          <div className="last-msg">
                            <small>You wrote on {formatDateTime(myLastGuidance.sent_at || myLastGuidance.created_at)}</small>
                            <p className="clamp">{myLastGuidance.message_text}</p>
                          </div>
                        ) : (
                          <div style={{ marginTop: '10px' }}>
                            <p className="hint">You haven’t sent any guidance on this case yet.</p>
                            <div style={{ marginTop: '12px' }}>
                              <button
                                type="button"
                                className="btn primary sm"
                                onClick={() => setDetailTab('messages')}
                              >
                                Write guidance
                              </button>
                            </div>
                          </div>
                        )}
                      </section>

                      {/* Recent Activity Card */}
                      <section className="card pad o5" aria-labelledby="h-activity">
                        <div className="card-head">
                          <h2 id="h-activity">Recent activity</h2>
                          <button
                            type="button"
                            className="link-btn"
                            onClick={() => setDetailTab('history')}
                          >
                            <span>View full history</span>
                            <svg className="ic sm" viewBox="0 0 24 24">
                              <path d="m9 18 6-6-6-6" />
                            </svg>
                          </button>
                        </div>
                        {history.length === 0 ? (
                          <p className="hint" style={{ marginTop: '12px' }}>No recorded activity yet.</p>
                        ) : (
                          <ol className="tl">
                            {history.slice(0, 4).map((h, i) => (
                              <li key={h.history_id || i} className={h.status_changed_by_role === 'Advisor' ? 'adv' : ''}>
                                <div className="tl-h">
                                  <b>
                                    {h.old_status
                                      ? `${h.old_status} → ${h.new_status}`
                                      : h.new_status || 'Status update'}
                                  </b>
                                  <time>{formatDate(h.updated_at)}</time>
                                </div>
                                <p>
                                  {h.remarks ||
                                    `Updated by ${h.updated_by_name || 'System'}${
                                      h.status_changed_by_role ? ` (${h.status_changed_by_role})` : ''
                                    }.`}
                                </p>
                              </li>
                            ))}
                          </ol>
                        )}
                      </section>
                    </div>

                    {/* Right Rail */}
                    <div className="rail">
                      {/* Status Card */}
                      <section className="card pad o3" aria-labelledby="h-status-rail">
                        <h2 id="h-status-rail">Case status</h2>
                        <ol className="steps">
                          {STATUS_STEPS.map((s, i) => {
                            const curIdx = STATUS_STEPS.findIndex(
                              (item) => item.key === normalizeStatus(detailCase.status)
                            );
                            const isClosedCase = normalizeStatus(detailCase.status) === 'closed';
                            const isDone = i < curIdx || (isClosedCase && i === curIdx);
                            const isCurrent = i === curIdx && !isClosedCase;

                            // Look for date in history
                            const histMatch = history.find(
                              (h) => normalizeStatus(h.new_status) === s.key
                            );
                            const dateLabel = histMatch ? formatDate(histMatch.updated_at) : null;

                            return (
                              <li
                                key={s.key}
                                className={isDone ? 'done' : isCurrent ? 'cur' : ''}
                                aria-current={isCurrent ? 'step' : undefined}
                              >
                                <span className="mk">
                                  {isDone ? (
                                    <svg className="ic" viewBox="0 0 24 24">
                                      <path d="M20 6 9 17l-5-5" />
                                    </svg>
                                  ) : isCurrent ? (
                                    <i></i>
                                  ) : null}
                                </span>
                                <div>
                                  <span className="step-t">{s.label}</span>
                                  {dateLabel && <span className="step-d">{dateLabel}</span>}
                                </div>
                              </li>
                            );
                          })}
                        </ol>
                      </section>

                      {/* People on this case */}
                      <section className="card pad o4" aria-labelledby="h-people-rail">
                        <h2 id="h-people-rail" style={{ marginBottom: '14px' }}>
                          People on this case
                        </h2>
                        <div className="people-list">
                          {/* Client */}
                          <div className="person">
                            <div className="avatar">
                              {getInitials(detailCase.client_name || 'Client')}
                            </div>
                            <div className="who">
                              <b>{detailCase.client_name || 'Client'}</b>
                              <span className="role">Client</span>
                            </div>
                            <button
                              type="button"
                              className="btn wa ico"
                              onClick={() => handleOpenWhatsApp(clientContact, 'Client')}
                              aria-label={`Contact ${detailCase.client_name || 'client'} on WhatsApp`}
                              title="Contact on WhatsApp"
                            >
                              <svg className="ic" viewBox="0 0 24 24">
                                <path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719" />
                              </svg>
                            </button>
                          </div>

                          {/* Case lawyer */}
                          <div className="person">
                            <div className="avatar">
                              {detailCase.lawyer_name ? getInitials(detailCase.lawyer_name) : '?'}
                            </div>
                            <div className="who">
                              <b>{detailCase.lawyer_name || 'Not selected yet'}</b>
                              <span className="role">
                                Case lawyer
                                {detailCase.lawyer_name && (
                                  <svg className="ic" viewBox="0 0 24 24">
                                    <path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z" />
                                    <path d="m16 9-5.5 5.5L8 12" />
                                  </svg>
                                )}
                              </span>
                            </div>
                            {detailCase.lawyer_name && (
                              <button
                                type="button"
                                className="btn wa ico"
                                onClick={() => handleOpenWhatsApp(lawyerContact, 'Case lawyer')}
                                aria-label={`Contact ${detailCase.lawyer_name} on WhatsApp`}
                                title="Contact on WhatsApp"
                              >
                                <svg className="ic" viewBox="0 0 24 24">
                                  <path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719" />
                                </svg>
                              </button>
                            )}
                          </div>

                          {/* Legal Advisor (You) */}
                          <div className="person">
                            <div className="avatar" style={{ background: 'var(--navy)', color: '#fff' }}>
                              {advisorInitials}
                            </div>
                            <div className="who">
                              <b>{advisorName}</b>
                              <span className="role">Legal advisor (you)</span>
                            </div>
                          </div>
                        </div>
                      </section>

                      {/* Confidential Note */}
                      <p className="note o6">
                        <svg className="ic" viewBox="0 0 24 24">
                          <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                        </svg>
                        <span>Confidential. Use this case information only to advise on this case.</span>
                      </p>
                    </div>
                  </div>
                )}

                {/* ------------------------------------------------------------- */}
                {/* TAB 2: GUIDANCE & MESSAGES (Screen 4 Communication & Mobile 9) */}
                {/* ------------------------------------------------------------- */}
                {detailTab === 'messages' && (
                  <div className="detail-grid">
                    <div className="col">
                      <AdvisorCaseCommunication
                        caseId={detailCase.case_id}
                        caseNumber={detailCase.case_number}
                        currentUser={user}
                        participants={{
                          client_user_id: detailCase.client_id,
                          client_name: detailCase.client_name,
                          lawyer_user_id: detailCase.lawyer_id,
                          lawyer_name: detailCase.lawyer_name,
                        }}
                        contacts={contacts}
                        isCaseClosed={normalizeStatus(detailCase.status) === 'closed'}
                      />
                    </div>
                    <div className="rail">
                      {/* People on this case */}
                      <section className="card pad o4" aria-labelledby="h-people-comms">
                        <h2 id="h-people-comms" style={{ marginBottom: '14px' }}>
                          People on this case
                        </h2>
                        <div className="people-list">
                          <div className="person">
                            <div className="avatar">
                              {getInitials(detailCase.client_name || 'Client')}
                            </div>
                            <div className="who">
                              <b>{detailCase.client_name || 'Client'}</b>
                              <span className="role">Client</span>
                            </div>
                            <button
                              type="button"
                              className="btn wa ico"
                              onClick={() => handleOpenWhatsApp(clientContact, 'Client')}
                              aria-label="Contact on WhatsApp"
                              title="Contact on WhatsApp"
                            >
                              <svg className="ic" viewBox="0 0 24 24">
                                <path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719" />
                              </svg>
                            </button>
                          </div>
                          <div className="person">
                            <div className="avatar">
                              {detailCase.lawyer_name ? getInitials(detailCase.lawyer_name) : '?'}
                            </div>
                            <div className="who">
                              <b>{detailCase.lawyer_name || 'Not selected yet'}</b>
                              <span className="role">Case lawyer</span>
                            </div>
                            {detailCase.lawyer_name && (
                              <button
                                type="button"
                                className="btn wa ico"
                                onClick={() => handleOpenWhatsApp(lawyerContact, 'Case lawyer')}
                                aria-label="Contact on WhatsApp"
                                title="Contact on WhatsApp"
                              >
                                <svg className="ic" viewBox="0 0 24 24">
                                  <path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719" />
                                </svg>
                              </button>
                            )}
                          </div>
                        </div>
                      </section>

                      {/* WhatsApp Actions Rail Card */}
                      <section className="card pad" aria-labelledby="h-wa-actions">
                        <h2 id="h-wa-actions">WhatsApp actions</h2>
                        <p className="hint" style={{ marginTop: '4px' }}>
                          Quickly reach out on WhatsApp outside the portal.
                        </p>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '12px' }}>
                          <button
                            type="button"
                            className="btn wa"
                            onClick={() => handleOpenWhatsApp(clientContact, 'Client')}
                          >
                            <svg className="ic sm" viewBox="0 0 24 24">
                              <path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719" />
                            </svg>
                            <span>WhatsApp Client</span>
                          </button>
                          {detailCase.lawyer_name && (
                            <button
                              type="button"
                              className="btn wa"
                              onClick={() => handleOpenWhatsApp(lawyerContact, 'Case lawyer')}
                            >
                              <svg className="ic sm" viewBox="0 0 24 24">
                                <path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719" />
                              </svg>
                              <span>WhatsApp Case Lawyer</span>
                            </button>
                          )}
                        </div>
                      </section>

                      <p className="note o6">
                        <svg className="ic" viewBox="0 0 24 24">
                          <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                        </svg>
                        <span>Only you and the selected participant can view this thread.</span>
                      </p>
                    </div>
                  </div>
                )}

                {/* ------------------------------------------------------------- */}
                {/* TAB 3: CASE HISTORY */}
                {/* ------------------------------------------------------------- */}
                {detailTab === 'history' && (
                  <div className="detail-grid">
                    <div className="col">
                      <section className="card pad o1" aria-labelledby="h-history-full">
                        <h2 id="h-history-full">Case history</h2>
                        <p className="hint">Status changes and assignments, newest first</p>

                        {history.length === 0 ? (
                          <p className="hint" style={{ marginTop: '16px' }}>
                            No recorded status history events for this case.
                          </p>
                        ) : (
                          <ol className="tl" style={{ marginTop: '20px' }}>
                            {history.map((h, i) => (
                              <li key={h.history_id || i} className={h.status_changed_by_role === 'Advisor' ? 'adv' : ''}>
                                <div className="tl-h">
                                  <b>
                                    {h.old_status ? `${h.old_status} → ` : ''}
                                    {h.new_status || 'Status update'}
                                  </b>
                                  <time>{formatDateTime(h.updated_at)}</time>
                                </div>
                                <p>
                                  Updated by <strong>{h.updated_by_name || 'System'}</strong>
                                  {h.status_changed_by_role ? ` (${h.status_changed_by_role})` : ''}
                                </p>
                                {h.remarks && (
                                  <p style={{ marginTop: '4px', color: 'var(--text)' }}>{h.remarks}</p>
                                )}
                              </li>
                            ))}
                          </ol>
                        )}
                      </section>
                    </div>

                    <div className="rail">
                      {/* Case Status steps */}
                      <section className="card pad o3" aria-labelledby="h-status-hist-rail">
                        <h2 id="h-status-hist-rail">Current status</h2>
                        <div style={{ marginTop: '12px' }}>
                          <span className={`pill ${getStatusPillClass(detailCase.status)}`}>
                            <i></i>
                            <span>{formatStatusLabel(detailCase.status)}</span>
                          </span>
                        </div>
                        <p className="hint" style={{ marginTop: '8px' }}>
                          {detailCase.status === 'Closed'
                            ? 'This matter has concluded.'
                            : 'This case is active and monitored by the legal advisory team.'}
                        </p>
                      </section>

                      <p className="note o6">
                        <svg className="ic" viewBox="0 0 24 24">
                          <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                        </svg>
                        <span>Official audit record of all case status transitions.</span>
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : null}
        </div>
      )}

      {/* Floating Toast Notification */}
      <div className={`toast ${toastMessage ? 'show' : ''}`} role="status" aria-live="polite">
        {toastMessage}
      </div>
    </div>
  );
}
