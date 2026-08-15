import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import api from '../api/axios';
import { Mail, Lock } from 'lucide-react';
import { GoogleAuthButton } from '../components/GoogleAuthButton';

const noAngleBrackets = (val: string) => !/[<>]/.test(val);
const noAngleBracketsMsg = "Cannot contain '<' or '>'";

const loginSchema = z.object({
  identifier: z.string().min(1, 'Email is required').refine(noAngleBrackets, noAngleBracketsMsg),
  password: z.string().min(1, 'Password is required').refine(noAngleBrackets, noAngleBracketsMsg),
});

type LoginValues = z.infer<typeof loginSchema>;

const Login = () => {
  const navigate = useNavigate();
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    mode: 'onChange',
  });

  const onSubmit = async (data: LoginValues) => {
    setIsSubmitting(true);
    setLoginError(null);
    try {
      const response = await api.post('/auth/login', {
        email: data.identifier,
        password: data.password
      });

      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));

      navigate('/');
    } catch (error: any) {
      setLoginError(error.response?.data?.error || 'Failed to log in. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f7f5] flex items-center justify-center p-4 sm:p-6 font-sans">
      <div className="w-full max-w-[420px] bg-white rounded-[2.5rem] shadow-xl shadow-slate-200/50 p-8 sm:p-10 relative">
        
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-slate-900 mb-2 font-heading tracking-tight">Welcome back</h1>
          <p className="text-slate-500 text-sm">Sign in to start exploring properties or posting listings</p>
        </div>

        {loginError && (
          <div className="bg-red-50 text-red-600 p-4 rounded-2xl text-sm border border-red-100 mb-6 text-center font-medium">
            {loginError}
          </div>
        )}

        <GoogleAuthButton />

        <div className="flex items-center justify-center space-x-4 mb-6 mt-6">
          <span className="h-px flex-1 bg-slate-100"></span>
          <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Or</span>
          <span className="h-px flex-1 bg-slate-100"></span>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-4">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <Mail className="h-5 w-5 text-slate-400" />
              </div>
              <input 
                type="email" 
                placeholder="Enter your email" 
                {...register('identifier')}
                className={`w-full pl-11 pr-4 py-3.5 bg-white rounded-2xl border ${errors.identifier ? 'border-red-400 focus:ring-red-100' : 'border-slate-200 focus:ring-slate-100'} focus:ring-4 focus:border-slate-400 outline-none placeholder-slate-400 transition text-slate-700 text-sm`}
              />
            </div>
            {errors.identifier && <p className="text-red-500 text-xs px-2">{errors.identifier.message}</p>}

            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <Lock className="h-5 w-5 text-slate-400" />
              </div>
              <input 
                type="password" 
                placeholder="Enter your password" 
                {...register('password')}
                className={`w-full pl-11 pr-4 py-3.5 bg-white rounded-2xl border ${errors.password ? 'border-red-400 focus:ring-red-100' : 'border-slate-200 focus:ring-slate-100'} focus:ring-4 focus:border-slate-400 outline-none placeholder-slate-400 transition text-slate-700 text-sm`}
              />
            </div>
            {errors.password && <p className="text-red-500 text-xs px-2">{errors.password.message}</p>}
          </div>

          <div className="pt-2">
            <button 
              type="submit" 
              disabled={!isValid || isSubmitting}
              className={`w-full py-4 px-4 rounded-2xl font-bold text-sm transition shadow-sm ${
                (isValid && !isSubmitting) 
                  ? 'bg-[#a3be8c] hover:bg-[#92ad7b] text-slate-900' 
                  : 'bg-slate-100 text-slate-400 cursor-not-allowed'
              }`}
            >
              {isSubmitting ? 'Signing in...' : 'Sign in securely'}
            </button>
          </div>
        </form>

        <div className="mt-8 text-center space-y-4">
          <p className="text-slate-500 text-sm">
            Don't have an account? <Link to="/signup" className="text-slate-800 font-bold hover:underline decoration-2 underline-offset-2">Sign up</Link>
          </p>
          <p className="text-slate-400 text-xs px-4 leading-relaxed">
            By continuing, you agree to RealEstate's <Link to="#" className="underline">Terms of Service</Link> and <Link to="#" className="underline">Privacy Policy</Link>.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;