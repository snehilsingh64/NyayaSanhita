import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

export default function AuthPage() {
  const { login } = useAuth();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    role: 'Client'
  });
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      if (mode === 'login') {
        await login({ email: form.email, password: form.password });
      } else {
        const data = await api.register(form);
        setMessage(`${data.message}. Please log in to continue.`);
        setMode('login');
      }
    } catch (err) {
      setError(err.message || 'An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (newMode) => {
    setMode(newMode);
    setError('');
    setMessage('');
  };

  return (
    <div className="min-h-screen w-full flex bg-brand-50 text-left font-sans">
      {/* BEGIN: LeftBrandingSection */}
      <div className="hidden lg:flex w-1/2 bg-brand-900 flex-col relative overflow-hidden">
        {/* Background Overlay Image */}
        <div
          className="absolute inset-0 z-0 bg-cover bg-center opacity-20"
          style={{
            backgroundImage:
              "url('https://lh3.googleusercontent.com/aida-public/AB6AXuAZaS4j34oHHreWI6sRRA6r4-oV0iHcuxiP6PI-hGiCfaLkAgHYDIOtN15xZXzukCM5kltkVHmuzSU0oIOycPh3AzjOk3BO59ly8mwY3e25RNwwfnbBahnjyXskxCjL_xNhFdnFBi9RPomvHZA_I9o6FgW2EEpZBCv2uqpNi6CWa1khKiyTPnous0PMMvTk-qtvK5kIVFnSMEc0VHW8Mw1A6-jEzKYOrK4CIikDMRC0NrHuEd6UEC7yuA')"
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-900 via-transparent to-brand-900 z-0" />

        <div className="relative z-10 flex flex-col h-full p-16 justify-center">
          {/* Logo Container */}
          <div className="mb-12 flex items-center">
            <svg
              className="mr-4 text-white flex-shrink-0"
              fill="none"
              height="40"
              viewBox="0 0 40 40"
              width="40"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M5 20L20 5L35 20"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="3"
              />
              <path
                d="M5 30L20 15L35 30"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="3"
              />
              <path
                d="M12 35H28"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="3"
              />
            </svg>
            <span className="text-white text-2xl font-semibold tracking-wide">NyayaSanhita</span>
          </div>

          <p className="text-brand-50 text-opacity-80 text-lg -mt-8 mb-12">
            Legal Aid &amp; Pro Bono Case Management System
          </p>

          {/* Main Copy */}
          <h1 className="text-4xl text-white font-medium mb-6 leading-tight max-w-md">
            Securing Justice through
            <br />
            Transparent Legal Access.
          </h1>

          <p className="text-brand-50 text-opacity-80 text-lg mb-16 max-w-md leading-relaxed">
            Join the digital revolution in legal aid management. Our platform ensures every citizen has
            the power to navigate the justice system with confidence and clarity.
          </p>

          {/* Trust Indicator */}
          <div className="mt-auto">
            <div className="flex items-center gap-6">
              <div className="flex -space-x-3">
                <img
                  alt="User"
                  className="h-10 w-10 rounded-full border-2 border-brand-900 object-cover"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuDRl1nLYEEhsN2y3kZrCUanA8eueyQ2b5UvCLEjvtOR_o-MO5ZeQtNJ_0Cv2eYToZQFtBBZK-yT991eUe2OsYpbCuHMEhFeRIVTNH0NfoZqvMQlRXrD-PKz_k6WMfA12fjhFA61gYDdyClcBm8JRSgpWpbBo0rJJtUnEyoJrlLkgkXAId3lYpjk8ZSEAFaFPZIjfpDiEI506AWtXiGtgzypjijfvErDtgsBKmNQ2he3uUngRJe3lKDhwA"
                />
                <img
                  alt="User"
                  className="h-10 w-10 rounded-full border-2 border-brand-900 object-cover"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuBbI06jZbzRSSvj7-uODz7kukCRH02blW5w4APIQLZeQmEvdtJfO_waqf2qbCC1x9ww-hGh9YJrfLpUH98C6SiG7IZoaF1Fud-5mwZbCPZifck7Ob_9gKg82424glxLFPyKvy1hVoCm-VhpEar6dKlbWxy6zBR4fIv2_G2bu2JRXhoGc_DyCrl680kYhoEGD9k8xcUnGtXlzHIbmn5x372sid1Ti73uqdbthHMlPLhHy1bBwNVLCUOaKA"
                />
                <img
                  alt="User"
                  className="h-10 w-10 rounded-full border-2 border-brand-900 object-cover"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuA-DeNJ5sHUEuPVYCEh41HBhq2YDCFPNOF2bBCvl9pY-kXOFktBZtMrNU0Vyiyxcp5zR4qbEeVVwsPLfR7nmqOwxau3p859oX_iI_aCGxeYJ6JtxNxjvm96kXjAp-tJ0O3eUJB2QJmZ_azoMS3Qd28GxivJjGMmzCyE6wABLjT0-haNDVmWurPflYs90yhR_NN0Mq2ZYZoon1QNQdmt-TYT1VxDYKMbAOyXF9WrfqtGNfkmyaXG2s33mA"
                />
                <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-brand-900 bg-white text-xs font-bold text-brand-900">
                  +2k
                </div>
              </div>
              <p className="text-white font-medium text-lg">Trusted by 2,000+ Legal Professionals</p>
            </div>
          </div>
        </div>
      </div>
      {/* END: LeftBrandingSection */}

      {/* BEGIN: RightLoginSection */}
      <div className="w-full lg:w-1/2 flex flex-col relative min-h-screen overflow-y-auto">
        {/* Back to Home / Reset Link */}
        <div className="absolute top-6 right-8 lg:top-8 lg:right-12 z-20">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className="flex items-center text-blue-600 hover:text-blue-800 font-medium transition-colors text-sm bg-transparent border-none cursor-pointer p-0"
          >
            <svg
              className="h-5 w-5 mr-2"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M10 19l-7-7m0 0l7-7m-7 7h18"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
              />
            </svg>
            Back to Home
          </button>
        </div>

        {/* Form Container */}
        <div className="flex-grow flex items-center justify-center p-6 sm:p-8 lg:p-12 my-auto">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-8 sm:p-10 flex flex-col my-8">
            {/* Mobile Branding Header (visible only on small screens) */}
            <div className="flex lg:hidden items-center mb-6 pb-4 border-b border-gray-100">
              <svg
                className="mr-3 text-brand-900 flex-shrink-0"
                fill="none"
                height="32"
                viewBox="0 0 40 40"
                width="32"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M5 20L20 5L35 20"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="3"
                />
                <path
                  d="M5 30L20 15L35 30"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="3"
                />
                <path
                  d="M12 35H28"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="3"
                />
              </svg>
              <div>
                <span className="text-brand-900 text-lg font-bold tracking-wide block">
                  NyayaSanhita
                </span>
                <span className="text-gray-500 text-xs block">Legal Aid &amp; Pro Bono</span>
              </div>
            </div>

            {/* Header */}
            <div className="mb-6">
              <h2 className="text-2xl text-gray-800 font-medium mb-2">
                {mode === 'login' ? 'Welcome Back' : 'Create Account'}
              </h2>
              <p className="text-gray-500 text-sm">
                {mode === 'login'
                  ? 'Please enter your credentials to access your case portal.'
                  : 'Join NyayaSanhita to access transparent legal aid and case management.'}
              </p>
            </div>

            {/* Error Message Alert */}
            {error && (
              <div className="mb-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700 flex items-start gap-2.5">
                <svg
                  className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <span className="leading-snug">{error}</span>
              </div>
            )}

            {/* Success Message Alert */}
            {message && (
              <div className="mb-5 p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-start gap-2.5">
                <svg
                  className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <span className="leading-snug">{message}</span>
              </div>
            )}

            <form onSubmit={submit} className="flex flex-col gap-5">
              {mode === 'register' && (
                <>
                  {/* Full Name Input */}
                  <div>
                    <label
                      className="block text-sm font-medium text-gray-700 mb-1.5"
                      htmlFor="full_name"
                    >
                      Full Name
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                        <svg
                          className="h-5 w-5"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="1.5"
                            d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                          />
                        </svg>
                      </div>
                      <input
                        className="pl-10 block w-full border-gray-300 rounded-lg shadow-sm focus:ring-brand-800 focus:border-brand-800 sm:text-sm py-3 text-gray-700"
                        id="full_name"
                        name="full_name"
                        placeholder="e.g. Adv. Priya Sharma"
                        required
                        type="text"
                        value={form.full_name}
                        onChange={update}
                      />
                    </div>
                  </div>

                  {/* Phone Number Input */}
                  <div>
                    <label
                      className="block text-sm font-medium text-gray-700 mb-1.5"
                      htmlFor="phone"
                    >
                      Phone Number
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                        <svg
                          className="h-5 w-5"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="1.5"
                            d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                          />
                        </svg>
                      </div>
                      <input
                        className="pl-10 block w-full border-gray-300 rounded-lg shadow-sm focus:ring-brand-800 focus:border-brand-800 sm:text-sm py-3 text-gray-700"
                        id="phone"
                        name="phone"
                        placeholder="+91 98765 43210"
                        required
                        type="tel"
                        value={form.phone}
                        onChange={update}
                      />
                    </div>
                  </div>

                  {/* Role Selector */}
                  <div>
                    <label
                      className="block text-sm font-medium text-gray-700 mb-1.5"
                      htmlFor="role"
                    >
                      Role / Account Type
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                        <svg
                          className="h-5 w-5"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="1.5"
                            d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                          />
                        </svg>
                      </div>
                      <select
                        className="pl-10 pr-10 block w-full border-gray-300 rounded-lg shadow-sm focus:ring-brand-800 focus:border-brand-800 sm:text-sm py-3 text-gray-700 bg-white cursor-pointer"
                        id="role"
                        name="role"
                        value={form.role}
                        onChange={update}
                      >
                        <option value="Client">Client (Seeking Legal Aid)</option>
                        <option value="Lawyer">Lawyer (Advocate)</option>
                        <option value="Advisor">Legal Advisor</option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              {/* Email Input */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5" htmlFor="email">
                  Email Address
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                    <svg
                      className="h-5 w-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="1.5"
                      />
                    </svg>
                  </div>
                  <input
                    className="pl-10 block w-full border-gray-300 rounded-lg shadow-sm focus:ring-brand-800 focus:border-brand-800 sm:text-sm py-3 text-gray-700"
                    id="email"
                    name="email"
                    placeholder="name@example.com"
                    required
                    type="email"
                    value={form.email}
                    onChange={update}
                  />
                </div>
              </div>

              {/* Password Input */}
              <div>
                <label
                  className="block text-sm font-medium text-gray-700 mb-1.5"
                  htmlFor="password"
                >
                  Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                    <svg
                      className="h-5 w-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="1.5"
                      />
                    </svg>
                  </div>
                  <input
                    className="pl-10 pr-10 block w-full border-gray-300 rounded-lg shadow-sm focus:ring-brand-800 focus:border-brand-800 sm:text-sm py-3 text-gray-700"
                    id="password"
                    name="password"
                    placeholder={mode === 'login' ? '••••••••' : 'Minimum 6 characters'}
                    required
                    minLength={6}
                    type={showPassword ? 'text' : 'password'}
                    value={form.password}
                    onChange={update}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center cursor-pointer text-gray-400 hover:text-gray-600 bg-transparent border-none"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <svg
                        className="h-5 w-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.5"
                          d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18"
                        />
                      </svg>
                    ) : (
                      <svg
                        className="h-5 w-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.5"
                        />
                        <path
                          d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.5"
                        />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              {/* Notice for Lawyer and Advisor Registration */}
              {mode === 'register' && form.role !== 'Client' && (
                <div className="p-3.5 rounded-lg bg-blue-50 border border-blue-200 text-xs text-brand-900 leading-relaxed flex items-start gap-2.5">
                  <svg
                    className="w-4 h-4 text-brand-800 flex-shrink-0 mt-0.5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  <span>
                    After registering and logging in, you can submit your professional verification
                    details from the Verification section of your dashboard.
                  </span>
                </div>
              )}

              {/* Submit Button */}
              <button
                className="w-full flex justify-center items-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-brand-900 hover:bg-brand-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-900 transition-colors mt-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                type="submit"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <svg
                      className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8v8H4z"
                      />
                    </svg>
                    {mode === 'login' ? 'Logging in...' : 'Creating account...'}
                  </>
                ) : mode === 'login' ? (
                  <>
                    Login to Account
                    <svg
                      className="h-4 w-4 ml-2"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                      />
                    </svg>
                  </>
                ) : (
                  <>
                    Create Account
                    <svg
                      className="h-4 w-4 ml-2"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"
                      />
                    </svg>
                  </>
                )}
              </button>
            </form>

            {/* Divider */}
            <div className="relative my-8">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200" />
              </div>
            </div>

            {/* Mode Switcher */}
            <div className="text-center pb-2">
              <p className="text-sm text-gray-600">
                {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
                <button
                  type="button"
                  onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}
                  className="font-bold text-blue-700 hover:text-blue-900 transition-colors bg-transparent border-none p-0 cursor-pointer text-sm underline-offset-2 hover:underline"
                >
                  {mode === 'login' ? 'Register Now' : 'Login Now'}
                </button>
              </p>
            </div>
          </div>
        </div>

        {/* Footer Terms */}
        <div className="py-4 text-center px-4 mt-auto">
          <p className="text-xs text-gray-500">
            {mode === 'login' ? 'By logging in' : 'By creating an account'}, you agree to NyayaSanhita&apos;s
            <br />
            <a className="underline hover:text-gray-700" href="#terms">
              Terms of Service
            </a>{' '}
            and{' '}
            <a className="underline hover:text-gray-700" href="#privacy">
              Privacy Policy
            </a>
            .
          </p>
        </div>
      </div>
      {/* END: RightLoginSection */}
    </div>
  );
}
