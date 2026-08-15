import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Card, CardContent, CardHeader } from '../components/Card';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { User } from 'lucide-react';
import { motion } from 'framer-motion';
import { useVerification } from '../context/VerificationContext';

const noAngleBrackets = (val: string) => !/[<>]/.test(val);
const noAngleBracketsMsg = "Cannot contain '<' or '>'";

const personalDetailsSchema = z.object({
  firstName: z.string().min(1, 'First name is required').refine(noAngleBrackets, noAngleBracketsMsg),
  lastName: z.string().min(1, 'Last name is required').refine(noAngleBrackets, noAngleBracketsMsg),
  email: z.string().min(1, 'Email is required').email('Invalid email address').refine(noAngleBrackets, noAngleBracketsMsg),
  phone: z.string().min(1, 'Phone number is required').min(10, 'Must be at least 10 characters').refine(noAngleBrackets, noAngleBracketsMsg),
  dateOfBirth: z.string().min(1, 'Date of birth is required').refine((val) => {
    const dob = new Date(val);
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const m = today.getMonth() - dob.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
      age--;
    }
    return age >= 18;
  }, 'You must be at least 18 years old'),
  address: z.string().min(1, 'Address is required').refine(noAngleBrackets, noAngleBracketsMsg),
  nin: z.string().min(11, 'NIN must be exactly 11 digits').max(11, 'NIN must be exactly 11 digits').regex(/^\d+$/, 'NIN must contain only numbers').refine(noAngleBrackets, noAngleBracketsMsg),
});

type PersonalDetailsValues = z.infer<typeof personalDetailsSchema>;

export function PersonalDetails() {
  const navigate = useNavigate();
  const { updateVerificationData } = useVerification();
  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<PersonalDetailsValues>({
    resolver: zodResolver(personalDetailsSchema),
    mode: 'onChange',
  });

  const onSubmit = (data: PersonalDetailsValues) => {
    updateVerificationData({ 
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      phone: data.phone,
      dateOfBirth: data.dateOfBirth,
      address: data.address, 
      nin: data.nin 
    });
    navigate('/verify/id');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
    >
      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold text-white flex items-center gap-2">
            <User className="text-primary" />
            Personal Details
          </h2>
          <p className="text-sm text-zinc-400 mt-1">
            Please provide your legal name as it appears on your government ID.
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="First Name"
                placeholder="John"
                {...register('firstName')}
                error={errors.firstName?.message}
              />
              <Input
                label="Last Name"
                placeholder="Doe"
                {...register('lastName')}
                error={errors.lastName?.message}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Email Address"
                type="email"
                placeholder="john@example.com"
                {...register('email')}
                error={errors.email?.message}
              />
              <Input
                label="Phone Number"
                type="tel"
                placeholder="+1 234 567 890"
                {...register('phone')}
                error={errors.phone?.message}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Date of Birth"
                type="date"
                {...register('dateOfBirth')}
                error={errors.dateOfBirth?.message}
              />
              <Input
                label="National Identification Number (NIN)"
                placeholder="11-digit NIN"
                {...register('nin')}
                error={errors.nin?.message}
              />
            </div>

            <div className="grid grid-cols-1 gap-4">
              <Input
                label="Residential Address"
                placeholder="123 Main St, City, Country"
                {...register('address')}
                error={errors.address?.message}
              />
            </div>

            <div className="pt-4 flex justify-end">
              <Button type="submit" size="lg" disabled={!isValid} className="w-full md:w-auto min-w-[150px]">
                Continue
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </motion.div>
  );
}
