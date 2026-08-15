import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import api from '../api/axios';
import toast from 'react-hot-toast';

const noAngleBrackets = (val: string) => !/[<>]/.test(val);
const noAngleBracketsMsg = "Cannot contain '<' or '>'";

const MAX_FILE_SIZE = 5000000;
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

const editSchema = z.object({
  title: z.string().min(1, 'Title is required').refine(noAngleBrackets, noAngleBracketsMsg),
  description: z.string().min(1, 'Description is required').refine(noAngleBrackets, noAngleBracketsMsg),
  price: z.number().min(1, 'Price must be greater than 0'),
  location: z.string().min(1, 'Location is required').refine(noAngleBrackets, noAngleBracketsMsg),
  bedrooms: z.number().min(0, 'Must be at least 0'),
  bathrooms: z.number().min(0, 'Must be at least 0'),
  sqft: z.number().min(0, 'Must be at least 0'),
  status: z.enum(['FOR_SALE', 'FOR_RENT']),
  images: z.any().optional()
});

type EditValues = z.infer<typeof editSchema>;

export default function EditProperty() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EditValues>({
    resolver: zodResolver(editSchema),
    mode: 'onChange',
  });

  useEffect(() => {
    const fetchProperty = async () => {
      try {
        const res = await api.get(`/properties/${id}`);
        const data = res.data;
        reset({
          title: data.title,
          description: data.description,
          price: data.price,
          location: data.location,
          bedrooms: data.bedrooms,
          bathrooms: data.bathrooms,
          sqft: data.sqft,
          status: data.status,
        });
        setExistingImages(data.images || []);
      } catch (error) {
        toast.error("Failed to load property details");
        navigate('/agent/properties');
      } finally {
        setLoading(false);
      }
    };
    fetchProperty();
  }, [id, reset, navigate]);

  const handleRemoveExistingImage = (imgUrl: string) => {
    setExistingImages(prev => prev.filter(img => img !== imgUrl));
  };

  const onSubmit = async (data: EditValues) => {
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const token = localStorage.getItem('token');
      
      if (!token) {
        setSubmitError("You must be logged in to edit a property.");
        setIsSubmitting(false);
        return;
      }

      // Check total images constraint
      const newFilesCount = data.images ? data.images.length : 0;
      if (existingImages.length + newFilesCount === 0) {
        setSubmitError("At least one image is required.");
        setIsSubmitting(false);
        return;
      }
      if (existingImages.length + newFilesCount > 5) {
        setSubmitError("You can only have up to 5 images in total.");
        setIsSubmitting(false);
        return;
      }

      // Check file types and sizes for new images
      if (data.images && data.images.length > 0) {
        for (const file of Array.from(data.images) as File[]) {
          if (file.size > MAX_FILE_SIZE) {
            setSubmitError(`File ${file.name} is too large. Max size is 5MB.`);
            setIsSubmitting(false);
            return;
          }
          if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
            setSubmitError(`File ${file.name} is not a valid image type.`);
            setIsSubmitting(false);
            return;
          }
        }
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
      
      existingImages.forEach(imgUrl => {
        formData.append('existingImages', imgUrl);
      });

      if (data.images) {
        Array.from(data.images).forEach((file: any) => {
          formData.append('images', file);
        });
      }
      
      await api.put(`/properties/${id}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'Authorization': `Bearer ${token}`
        }
      });

      toast.success("Property updated successfully!");
      navigate('/agent/properties');
    } catch (error: any) {
      console.error('Update error:', error);
      setSubmitError(
        error.response?.data?.error || 
        'Failed to update property.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return <div className="min-h-screen flex justify-center items-center font-sans text-slate-500">Loading property...</div>;
  }

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-3xl mx-auto">
        <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-100">
          <div className="bg-[#0B1121] px-8 py-10 relative overflow-hidden">
            <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(#334155 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
            <h1 className="relative z-10 text-3xl font-extrabold text-white mb-2">Edit Property</h1>
            <p className="relative z-10 text-slate-300 text-sm">Update the details of your property below.</p>
          </div>

          <div className="px-8 py-10">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              {submitError && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
                  {submitError}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Property Title</label>
                  <input 
                    type="text" 
                    {...register('title')}
                    className={`w-full px-4 py-3 rounded-xl border ${errors.title ? 'border-red-500 bg-red-50' : 'border-slate-300 bg-slate-50'} focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition`}
                  />
                  {errors.title && <p className="text-red-500 text-xs mt-1 font-medium">{errors.title.message}</p>}
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Location Address</label>
                  <input 
                    type="text" 
                    {...register('location')}
                    className={`w-full px-4 py-3 rounded-xl border ${errors.location ? 'border-red-500 bg-red-50' : 'border-slate-300 bg-slate-50'} focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition`}
                  />
                  {errors.location && <p className="text-red-500 text-xs mt-1 font-medium">{errors.location.message}</p>}
                </div>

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

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Price (₦)</label>
                  <input 
                    type="number" 
                    {...register('price', { valueAsNumber: true })}
                    className={`w-full px-4 py-3 rounded-xl border ${errors.price ? 'border-red-500 bg-red-50' : 'border-slate-300 bg-slate-50'} focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition`}
                  />
                  {errors.price && <p className="text-red-500 text-xs mt-1 font-medium">{errors.price.message}</p>}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Bedrooms</label>
                  <input 
                    type="number" 
                    {...register('bedrooms', { valueAsNumber: true })}
                    className={`w-full px-4 py-3 rounded-xl border ${errors.bedrooms ? 'border-red-500 bg-red-50' : 'border-slate-300 bg-slate-50'} focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition`}
                  />
                  {errors.bedrooms && <p className="text-red-500 text-xs mt-1 font-medium">{errors.bedrooms.message}</p>}
                </div>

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

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Description</label>
                <textarea 
                  rows={4}
                  {...register('description')}
                  className={`w-full px-4 py-3 rounded-xl border ${errors.description ? 'border-red-500 bg-red-50' : 'border-slate-300 bg-slate-50'} focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition resize-none`}
                ></textarea>
                {errors.description && <p className="text-red-500 text-xs mt-1 font-medium">{errors.description.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Manage Existing Images</label>
                {existingImages.length > 0 ? (
                  <div className="flex flex-wrap gap-4 mb-4">
                    {existingImages.map((img, idx) => (
                      <div key={idx} className="relative">
                        <img src={img} alt={`Existing ${idx}`} className="w-24 h-24 object-cover rounded-xl border border-slate-200" />
                        <button 
                          type="button" 
                          onClick={() => handleRemoveExistingImage(img)}
                          className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold hover:bg-red-600 shadow"
                        >
                          X
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 mb-4">No existing images.</p>
                )}
                
                <label className="block text-sm font-semibold text-slate-700 mb-2">Add New Images (Up to 5 total)</label>
                <div className="flex items-center justify-center w-full">
                  <label className={`flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-2xl cursor-pointer ${errors.images ? 'border-red-400 bg-red-50 hover:bg-red-100' : 'border-indigo-300 bg-indigo-50 hover:bg-indigo-100'} transition-all`}>
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      <svg className={`w-8 h-8 mb-2 ${errors.images ? 'text-red-500' : 'text-indigo-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                      <p className="mb-1 text-sm text-slate-600"><span className="font-bold text-indigo-600">Click to select new images</span></p>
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

              <div className="pt-4 border-t border-slate-100 flex gap-4">
                <button 
                  type="button" 
                  onClick={() => navigate('/agent/properties')}
                  className="flex-1 py-4 px-6 rounded-xl text-slate-700 font-bold text-lg bg-slate-100 hover:bg-slate-200 transition-all"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={isSubmitting}
                  className={`flex-1 py-4 px-6 rounded-xl text-white font-bold text-lg shadow-lg transition-all ${
                     !isSubmitting 
                      ? 'bg-indigo-600 hover:bg-indigo-700 hover:shadow-indigo-500/30' 
                      : 'bg-slate-300 cursor-not-allowed'
                  }`}
                >
                  {isSubmitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
