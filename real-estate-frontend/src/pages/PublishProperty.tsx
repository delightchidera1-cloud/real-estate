import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import api from '../api/axios';

const noAngleBrackets = (val: string) => !/[<>]/.test(val);
const noAngleBracketsMsg = "Cannot contain '<' or '>'";

const MAX_FILE_SIZE = 5000000;
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

const publishSchema = z.object({
  title: z.string().min(1, 'Title is required').refine(noAngleBrackets, noAngleBracketsMsg),
  description: z.string().min(1, 'Description is required').refine(noAngleBrackets, noAngleBracketsMsg),
  price: z.number().min(1, 'Price must be greater than 0'),
  location: z.string().min(1, 'Location is required').refine(noAngleBrackets, noAngleBracketsMsg),
  bedrooms: z.number().min(0, 'Must be at least 0'),
  bathrooms: z.number().min(0, 'Must be at least 0'),
  sqft: z.number().min(0, 'Must be at least 0'),
  status: z.enum(['FOR_SALE', 'FOR_RENT']),
  images: z.any()
    .refine((files) => files && files.length >= 1, "At least one image is required.")
    .refine((files) => files && files.length <= 5, "You can only upload up to 5 images.")
    .refine((files) => Array.from(files || []).every((file: any) => file.size <= MAX_FILE_SIZE), `Max file size is 5MB.`)
    .refine(
      (files) => Array.from(files || []).every((file: any) => ACCEPTED_IMAGE_TYPES.includes(file.type)),
      "Only .jpg, .jpeg, .png and .webp formats are supported."
    ),
});

type PublishValues = z.infer<typeof publishSchema>;

export default function PublishProperty() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<PublishValues>({
    resolver: zodResolver(publishSchema),
    mode: 'onChange',
    defaultValues: {
      status: 'FOR_SALE'
    }
  });

  const onSubmit = async (data: PublishValues) => {
    setIsSubmitting(true);
    setSubmitError(null);
    setSubmitSuccess(false);

    try {
      // Get token for auth middleware
      const token = localStorage.getItem('token');
      
      if (!token || token === 'null' || token === 'undefined') {
        setSubmitError("You must be logged in to publish a property. Please go to the Login page and sign in first.");
        setIsSubmitting(false);
        return;
      }

      const formData = new FormData();
      formData.append('title', data.title);
      formData.append('description', data.description);
      formData.append('price', data.price.toString());
      formData.append('location', data.location);
      formData.append('bedrooms', data.bedrooms.toString());
      formData.append('bathrooms', data.bathrooms.toString());
      formData.append('sqft', data.sqft.toString());
      formData.append('status', data.status);
      
      // Append files
      Array.from(data.images).forEach((file: any) => {
        formData.append('images', file);
      });
      
      await api.post('/properties', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'Authorization': `Bearer ${token}` // Protect middleware requires Bearer token
        }
      });

      setSubmitSuccess(true);
      setTimeout(() => {
        navigate('/');
      }, 2000);
    } catch (error: any) {
      console.error('Publish error:', error);
      setSubmitError(
        error.response?.data?.error || 
        'Failed to publish property. Please ensure you are logged in.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-3xl mx-auto">
        <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-100">
          <div className="bg-[#0B1121] px-8 py-10 relative overflow-hidden">
            <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(#334155 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
            <h1 className="relative z-10 text-3xl font-extrabold text-white mb-2">Publish New Property</h1>
            <p className="relative z-10 text-slate-300 text-sm">Fill in the details below to list your property on our premium habitat marketplace.</p>
          </div>

          <div className="px-8 py-10">
            {submitSuccess ? (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-6 rounded-2xl flex flex-col items-center justify-center text-center">
                <svg className="w-16 h-16 text-emerald-50 mb-4 bg-emerald-500 rounded-full p-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path></svg>
                <h3 className="text-xl font-bold mb-2">Property Published!</h3>
                <p className="text-emerald-600 text-sm">Your property has been successfully listed. Redirecting to homepage...</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                
                {submitError && (
                  <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
                    {submitError}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Title */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Property Title</label>
                    <input 
                      type="text" 
                      placeholder="e.g. Luxury Oceanfront Villa"
                      {...register('title')}
                      className={`w-full px-4 py-3 rounded-xl border ${errors.title ? 'border-red-500 bg-red-50' : 'border-slate-300 bg-slate-50'} focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition`}
                    />
                    {errors.title && <p className="text-red-500 text-xs mt-1 font-medium">{errors.title.message}</p>}
                  </div>

                  {/* Location */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Location Address</label>
                    <input 
                      type="text" 
                      placeholder="e.g. 123 Banana Island, Lagos"
                      {...register('location')}
                      className={`w-full px-4 py-3 rounded-xl border ${errors.location ? 'border-red-500 bg-red-50' : 'border-slate-300 bg-slate-50'} focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition`}
                    />
                    {errors.location && <p className="text-red-500 text-xs mt-1 font-medium">{errors.location.message}</p>}
                  </div>

                  {/* Transaction Type (Rent or Sale) */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Transaction Type</label>
                    <select
                      {...register('status')}
                      className={`w-full px-4 py-3 rounded-xl border ${errors.status ? 'border-red-500 bg-red-50' : 'border-slate-300 bg-slate-50'} focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition appearance-none`}
                    >
                      <option value="FOR_SALE">For Sale</option>
                      <option value="FOR_RENT">For Rent</option>
                    </select>
                    {errors.status && <p className="text-red-500 text-xs mt-1 font-medium">{errors.status.message}</p>}
                  </div>

                  {/* Price */}
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Price (₦)</label>
                    <input 
                      type="number" 
                      placeholder="0.00"
                      {...register('price', { valueAsNumber: true })}
                      className={`w-full px-4 py-3 rounded-xl border ${errors.price ? 'border-red-500 bg-red-50' : 'border-slate-300 bg-slate-50'} focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition`}
                    />
                    {errors.price && <p className="text-red-500 text-xs mt-1 font-medium">{errors.price.message}</p>}
                  </div>

                  {/* Bedrooms */}
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Bedrooms</label>
                    <input 
                      type="number" 
                      placeholder="e.g. 3"
                      {...register('bedrooms', { valueAsNumber: true })}
                      className={`w-full px-4 py-3 rounded-xl border ${errors.bedrooms ? 'border-red-500 bg-red-50' : 'border-slate-300 bg-slate-50'} focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition`}
                    />
                    {errors.bedrooms && <p className="text-red-500 text-xs mt-1 font-medium">{errors.bedrooms.message}</p>}
                  </div>

                  {/* Bathrooms */}
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Bathrooms</label>
                    <input 
                      type="number" 
                      placeholder="e.g. 2"
                      {...register('bathrooms', { valueAsNumber: true })}
                      className={`w-full px-4 py-3 rounded-xl border ${errors.bathrooms ? 'border-red-500 bg-red-50' : 'border-slate-300 bg-slate-50'} focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition`}
                    />
                    {errors.bathrooms && <p className="text-red-500 text-xs mt-1 font-medium">{errors.bathrooms.message}</p>}
                  </div>

                  {/* Total Area */}
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Total Area (sqft)</label>
                    <input 
                      type="number" 
                      placeholder="e.g. 2500"
                      {...register('sqft', { valueAsNumber: true })}
                      className={`w-full px-4 py-3 rounded-xl border ${errors.sqft ? 'border-red-500 bg-red-50' : 'border-slate-300 bg-slate-50'} focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition`}
                    />
                    {errors.sqft && <p className="text-red-500 text-xs mt-1 font-medium">{errors.sqft.message}</p>}
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Description</label>
                  <textarea 
                    rows={4}
                    placeholder="Describe the property features, neighborhood, etc..."
                    {...register('description')}
                    className={`w-full px-4 py-3 rounded-xl border ${errors.description ? 'border-red-500 bg-red-50' : 'border-slate-300 bg-slate-50'} focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition resize-none`}
                  ></textarea>
                  {errors.description && <p className="text-red-500 text-xs mt-1 font-medium">{errors.description.message}</p>}
                </div>

                {/* Images */}
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Property Images (Max 5)</label>
                  <div className="flex items-center justify-center w-full">
                    <label className={`flex flex-col items-center justify-center w-full h-40 border-2 border-dashed rounded-2xl cursor-pointer ${errors.images ? 'border-red-400 bg-red-50 hover:bg-red-100' : 'border-indigo-300 bg-indigo-50 hover:bg-indigo-100'} transition-all`}>
                      <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        <svg className={`w-10 h-10 mb-3 ${errors.images ? 'text-red-500' : 'text-indigo-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                        <p className="mb-2 text-sm text-slate-600"><span className="font-bold text-indigo-600">Click to select images</span> or drag and drop</p>
                        <p className="text-xs text-slate-500">SVG, PNG, JPG or WEBP (Max 5MB per file)</p>
                      </div>
                      <input 
                        type="file" 
                        className="hidden" 
                        multiple 
                        accept="image/jpeg, image/jpg, image/png, image/webp"
                        {...register('images')}
                      />
                    </label>
                  </div>
                  {errors.images && <p className="text-red-500 text-xs mt-2 font-medium">{errors.images?.message?.toString()}</p>}
                </div>

                <div className="pt-4 border-t border-slate-100">
                  <button 
                    type="submit" 
                    disabled={!isValid || isSubmitting}
                    className={`w-full py-4 px-6 rounded-xl text-white font-bold text-lg shadow-lg transition-all ${
                      isValid && !isSubmitting 
                        ? 'bg-indigo-600 hover:bg-indigo-700 hover:shadow-indigo-500/30' 
                        : 'bg-slate-300 cursor-not-allowed'
                    }`}
                  >
                    {isSubmitting ? 'Publishing Property...' : 'Publish Property Listing'}
                  </button>
                  <p className="text-center text-xs text-slate-400 mt-4">
                    By publishing, you agree to our Terms of Service and Real Estate publishing guidelines.
                  </p>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
