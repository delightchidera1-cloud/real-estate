import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import api from '../api/axios';
import { Mail, Lock, User, Briefcase } from 'lucide-react';
import { GoogleAuthButton } from '../components/GoogleAuthButton';

const noAngleBrackets = (val: string) => !/[<>]/.test(val);
const noAngleBracketsMsg = "Cannot contain '<' or '>'";

const signUpSchema = z.object({
  firstName: z.string().min(1, 'First name is required').refine(noAngleBrackets, noAngleBracketsMsg),
  lastName: z.string().min(1, 'Last name is required').refine(noAngleBrackets, noAngleBracketsMsg),
  email: z.string().min(1, 'Email is required').email('Invalid email address').refine(noAngleBrackets, noAngleBracketsMsg),
  password: z.string().min(8, 'Password must be at least 8 characters').refine(noAngleBrackets, noAngleBracketsMsg),
  confirmPassword: z.string().min(1, 'Confirm password is required'),
  intendedRole: z.enum(['CLIENT', 'AGENT']),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type SignUpValues = z.infer<typeof signUpSchema>;

const SignUp = () => {
  const navigate = useNavigate();
  const [signupError, setSignupError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    mode: 'onChange',
    defaultValues: {
      intendedRole: 'CLIENT'
    }
  });

  const onSubmit = async (data: SignUpValues) => {
    setIsSubmitting(true);
    setSignupError(null);
    try {
      const response = await api.post('/auth/register', {
        email: data.email,
        password: data.password,
        firstName: data.firstName,
        lastName: data.lastName
      });
      
      if (response.data.token) {
        localStorage.setItem('token', response.data.token);
        localStorage.setItem('user', JSON.stringify(response.data.user));
      }

      if (data.intendedRole === 'AGENT') {
        navigate('/verify/personal');
      } else {
        navigate('/');
      }
    } catch (error: any) {
      setSignupError(error.response?.data?.error || 'Failed to sign up. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f7f5] flex items-center justify-center p-4 sm:p-6 py-12 font-sans relative">
      <div className="w-full max-w-[420px] bg-white rounded-[2.5rem] shadow-xl shadow-slate-200/50 p-8 sm:p-10 relative z-20">
        
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-slate-900 mb-2 font-heading tracking-tight">Create an account</h1>
          <p className="text-slate-500 text-sm">Join us to start exploring properties or posting listings</p>
        </div>

        {signupError && (
          <div className="bg-red-50 text-red-600 p-4 rounded-2xl text-sm border border-red-100 mb-6 text-center font-medium">
            {signupError}
          </div>
        )}

        <GoogleAuthButton />

        <div className="flex items-center justify-center space-x-4 mb-6 mt-6">
          <span className="h-px flex-1 bg-slate-100"></span>
          <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Or</span>
          <span className="h-px flex-1 bg-slate-100"></span>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="flex space-x-3">
            <div className="w-1/2 relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <User className="h-4 w-4 text-slate-400" />
              </div>
              <input 
                type="text" 
                placeholder="First name" 
                {...register('firstName')}
                className={`w-full pl-10 pr-3 py-3.5 bg-white rounded-2xl border ${errors.firstName ? 'border-red-400 focus:ring-red-100' : 'border-slate-200 focus:ring-slate-100'} focus:ring-4 focus:border-slate-400 outline-none placeholder-slate-400 transition text-slate-700 text-sm`}
              />
            </div>
            <div className="w-1/2 relative">
              <input 
                type="text" 
                placeholder="Last name" 
                {...register('lastName')}
                className={`w-full px-4 py-3.5 bg-white rounded-2xl border ${errors.lastName ? 'border-red-400 focus:ring-red-100' : 'border-slate-200 focus:ring-slate-100'} focus:ring-4 focus:border-slate-400 outline-none placeholder-slate-400 transition text-slate-700 text-sm`}
              />
            </div>
          </div>
          <div className="flex space-x-3 px-1 mt-1">
             {errors.firstName && <p className="text-red-500 text-xs w-1/2">{errors.firstName.message}</p>}
             {errors.lastName && <p className="text-red-500 text-xs w-1/2">{errors.lastName.message}</p>}
          </div>

          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Mail className="h-5 w-5 text-slate-400" />
            </div>
            <input 
              type="email" 
              placeholder="Email address" 
              {...register('email')}
              className={`w-full pl-11 pr-4 py-3.5 bg-white rounded-2xl border ${errors.email ? 'border-red-400 focus:ring-red-100' : 'border-slate-200 focus:ring-slate-100'} focus:ring-4 focus:border-slate-400 outline-none placeholder-slate-400 transition text-slate-700 text-sm`}
            />
          </div>
          {errors.email && <p className="text-red-500 text-xs px-2">{errors.email.message}</p>}

          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Lock className="h-5 w-5 text-slate-400" />
            </div>
            <input 
              type="password" 
              placeholder="Password (min 8 chars)" 
              {...register('password')}
              className={`w-full pl-11 pr-4 py-3.5 bg-white rounded-2xl border ${errors.password ? 'border-red-400 focus:ring-red-100' : 'border-slate-200 focus:ring-slate-100'} focus:ring-4 focus:border-slate-400 outline-none placeholder-slate-400 transition text-slate-700 text-sm`}
            />
          </div>
          {errors.password && <p className="text-red-500 text-xs px-2">{errors.password.message}</p>}

          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Lock className="h-5 w-5 text-slate-400" />
            </div>
            <input 
              type="password" 
              placeholder="Confirm password" 
              {...register('confirmPassword')}
              className={`w-full pl-11 pr-4 py-3.5 bg-white rounded-2xl border ${errors.confirmPassword ? 'border-red-400 focus:ring-red-100' : 'border-slate-200 focus:ring-slate-100'} focus:ring-4 focus:border-slate-400 outline-none placeholder-slate-400 transition text-slate-700 text-sm`}
            />
          </div>
          {errors.confirmPassword && <p className="text-red-500 text-xs px-2">{errors.confirmPassword.message}</p>}

          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Briefcase className="h-5 w-5 text-slate-400" />
            </div>
            <select
              {...register('intendedRole')}
              className={`w-full pl-11 pr-10 py-3.5 bg-white rounded-2xl border ${errors.intendedRole ? 'border-red-400 focus:ring-red-100' : 'border-slate-200 focus:ring-slate-100'} focus:ring-4 focus:border-slate-400 outline-none transition text-slate-700 text-sm appearance-none cursor-pointer`}
            >
              <option value="CLIENT">I am looking for properties (Client)</option>
              <option value="AGENT">I want to list properties (Agent)</option>
            </select>
            <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
              <svg className="h-4 w-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
              </svg>
            </div>
          </div>
          {errors.intendedRole && <p className="text-red-500 text-xs px-2">{errors.intendedRole.message}</p>}

          <div className="pt-4">
            <button 
              type="submit" 
              disabled={!isValid || isSubmitting}
              className={`w-full py-4 px-4 rounded-2xl font-bold text-sm transition shadow-sm ${
                (isValid && !isSubmitting) 
                  ? 'bg-[#a3be8c] hover:bg-[#92ad7b] text-slate-900' 
                  : 'bg-slate-100 text-slate-400 cursor-not-allowed'
              }`}
            >
              {isSubmitting ? 'Creating account...' : 'Create account'}
            </button>
          </div>
        </form>

        <div className="mt-8 text-center space-y-4">
          <p className="text-slate-500 text-sm">
            Already have an account? <Link to="/login" className="text-slate-800 font-bold hover:underline decoration-2 underline-offset-2">Log in</Link>
          </p>
          <p className="text-slate-400 text-xs px-4 leading-relaxed">
            By continuing, you agree to RealEstate's <Link to="#" className="underline">Terms of Service</Link> and <Link to="#" className="underline">Privacy Policy</Link>.
          </p>
        </div>
      </div>
    </div>
  );
};

export default SignUp;