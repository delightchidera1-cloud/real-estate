import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setIsSubmitting(true);
    setMessage(null);
    setError(null);

    try {
      const response = await api.post('/auth/forgot-password', { email });
      setMessage(response.data.message || 'If that email exists, a reset link was sent.');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to send reset link. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 md:p-8 font-sans">
      <div className="w-full max-w-md bg-white p-8 rounded-3xl shadow-2xl text-center">
        <h1 className="font-serif text-3xl font-bold text-slate-800 mb-4">Reset Password</h1>
        <p className="text-slate-500 mb-8 text-sm">
          Enter your email address and we'll send you a link to reset your password.
        </p>

        <form onSubmit={handleSubmit} className="space-y-6 text-left">
          {message && (
            <div className="bg-emerald-50 text-emerald-600 p-3 rounded-xl text-sm border border-emerald-200">
              {message}
            </div>
          )}
          {error && (
            <div className="bg-red-50 text-red-600 p-3 rounded-xl text-sm border border-red-200">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-600 mb-2">Email address</label>
            <input 
              type="email" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. your@email.com"
              required
              className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-700 focus:border-emerald-700 outline-none transition bg-transparent"
            />
          </div>

          <button 
            type="submit" 
            disabled={!email || isSubmitting}
            className={`w-full ${email && !isSubmitting ? 'bg-[#3b5d50] hover:bg-[#2c473c]' : 'bg-slate-300 cursor-not-allowed'} text-white font-semibold py-3 px-4 rounded-xl transition shadow-md`}
          >
            {isSubmitting ? 'Sending...' : 'Send Reset Link'}
          </button>
        </form>

        <div className="mt-8 text-center">
          <Link to="/login" className="text-[#598b77] text-sm hover:underline font-bold">Back to Login</Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
