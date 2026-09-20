export default function ClientCaseForm({
  form,
  onChange,
  onSubmit,
  onCancel,
  submitting = false,
}) {
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-lg font-bold text-slate-800 tracking-tight">
            Submit New Legal Aid Case
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Provide details of your matter. Our administration will review and assign verified advocates.
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="text-xs font-semibold text-slate-500 hover:text-slate-800 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors bg-white cursor-pointer"
        >
          Cancel
        </button>
      </div>

      {/* Info Card on WhatsApp Document Sharing */}
      <div className="bg-blue-50/60 border border-blue-200 rounded-xl p-4 flex items-start gap-3 text-xs text-blue-900">
        <span className="material-symbols-outlined text-blue-600 text-[20px] flex-shrink-0 mt-0.5">info</span>
        <div>
          <strong className="font-semibold block mb-0.5">Document Sharing Information</strong>
          Case files and evidence documents are not uploaded through this form. After an advocate or advisor is assigned to your case, you will share documents directly and securely with them via WhatsApp.
        </div>
      </div>

      {/* Form Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6">
        <form onSubmit={onSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5" htmlFor="caseTitle">
              Case Title *
            </label>
            <input
              id="caseTitle"
              name="caseTitle"
              required
              value={form.caseTitle}
              onChange={onChange}
              placeholder="e.g. Land Boundary Dispute in Nashik"
              className="w-full border border-slate-300 rounded-lg p-3 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5" htmlFor="caseCategory">
                Category *
              </label>
              <input
                id="caseCategory"
                name="caseCategory"
                required
                value={form.caseCategory}
                onChange={onChange}
                placeholder="e.g. Property Dispute, Family Law, Labor"
                className="w-full border border-slate-300 rounded-lg p-3 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5" htmlFor="priority">
                Priority
              </label>
              <select
                id="priority"
                name="priority"
                value={form.priority}
                onChange={onChange}
                className="w-full border border-slate-300 rounded-lg p-3 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white cursor-pointer"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5" htmlFor="caseDescription">
              Case Description *
            </label>
            <textarea
              id="caseDescription"
              name="caseDescription"
              rows={4}
              required
              value={form.caseDescription}
              onChange={onChange}
              placeholder="Provide key facts, dates, parties involved, and the nature of legal relief sought..."
              className="w-full border border-slate-300 rounded-lg p-3 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5" htmlFor="district">
                District *
              </label>
              <input
                id="district"
                name="district"
                required
                value={form.district}
                onChange={onChange}
                placeholder="e.g. Pune"
                className="w-full border border-slate-300 rounded-lg p-3 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5" htmlFor="state">
                State *
              </label>
              <input
                id="state"
                name="state"
                required
                value={form.state}
                onChange={onChange}
                placeholder="e.g. Maharashtra"
                className="w-full border border-slate-300 rounded-lg p-3 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 py-2">
            <input
              type="checkbox"
              id="isConfidential"
              name="isConfidential"
              checked={form.isConfidential}
              onChange={onChange}
              className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer"
            />
            <label htmlFor="isConfidential" className="text-xs text-slate-700 select-none cursor-pointer">
              Mark this case as confidential (restricted exclusively to assigned legal professionals)
            </label>
          </div>

          <div className="flex items-center gap-3 pt-4 border-t border-slate-200">
            <button
              type="submit"
              disabled={submitting}
              className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-6 py-2.5 rounded-lg shadow-sm transition-colors flex items-center gap-2 cursor-pointer border-none disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[18px]">gavel</span>
              {submitting ? 'Submitting...' : 'Submit Case for Review'}
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="border border-slate-300 text-slate-700 text-xs font-semibold px-5 py-2.5 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer bg-white"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
