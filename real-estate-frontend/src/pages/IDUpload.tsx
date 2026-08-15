import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useVerification } from '../context/VerificationContext';
import { Card, CardContent, CardHeader } from '../components/Card';
import { Button } from '../components/Button';
import { Upload, FileType, CheckCircle2, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';

interface IDFile {
  file: File;
  preview: string;
}

export function IDUpload() {
  const navigate = useNavigate();
  const { updateVerificationData } = useVerification();
  const [frontImage, setFrontImage] = useState<IDFile | null>(null);
  const [backImage, setBackImage] = useState<IDFile | null>(null);
  const [idType, setIdType] = useState<string>('National ID');

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>, side: 'front' | 'back') => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    handleFileSelection(file, side);
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, side: 'front' | 'back') => {
    const file = e.target.files?.[0];
    handleFileSelection(file, side);
  };

  const handleFileSelection = (file: File | undefined, side: 'front' | 'back') => {
    if (!file) return;
    
    // Validate file
    if (!['image/jpeg', 'image/png', 'image/jpg'].includes(file.type)) {
      toast.error('Please upload a valid PNG or JPG image.');
      return;
    }
    
    if (file.size > 10 * 1024 * 1024) {
      toast.error('File size must be less than 10MB.');
      return;
    }

    const preview = URL.createObjectURL(file);
    if (side === 'front') {
      setFrontImage({ file, preview });
    } else {
      setBackImage({ file, preview });
    }
  };

  const removeImage = (side: 'front' | 'back') => {
    if (side === 'front') {
      URL.revokeObjectURL(frontImage!.preview);
      setFrontImage(null);
    } else {
      URL.revokeObjectURL(backImage!.preview);
      setBackImage(null);
    }
  };

  const isReady = frontImage && backImage;

  const onContinue = () => {
    if (isReady) {
      updateVerificationData({
        idType,
        frontId: frontImage!.preview,
        frontIdFile: frontImage!.file,
        backId: backImage!.preview,
        backIdFile: backImage!.file,
      });
      navigate('/verify/face');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold text-white flex items-center gap-2">
            <FileType className="text-primary" />
            Government ID Upload
          </h2>
          <p className="text-sm text-zinc-400 mt-1">
            Please upload clear photos of the front and back of your valid government ID.
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-zinc-300">Document Type</label>
            <select
              value={idType}
              onChange={(e) => setIdType(e.target.value)}
              className="h-11 w-full rounded-xl border border-zinc-700/50 bg-zinc-900/50 px-3 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-primary/50"
            >
              <option>National ID</option>
              <option>Driver's License</option>
              <option>Passport</option>
              <option>Voter's Card</option>
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Dropzone
              side="front"
              label="Front of ID"
              image={frontImage}
              onDrop={handleDrop}
              onChange={handleFileChange}
              onRemove={() => removeImage('front')}
            />
            <Dropzone
              side="back"
              label="Back of ID"
              image={backImage}
              onDrop={handleDrop}
              onChange={handleFileChange}
              onRemove={() => removeImage('back')}
            />
          </div>

          <div className="pt-4 flex justify-between items-center">
            <Button variant="ghost" onClick={() => navigate(-1)}>Back</Button>
            <Button onClick={onContinue} size="lg" disabled={!isReady} className="min-w-[150px]">
              Continue
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

interface DropzoneProps {
  side: 'front' | 'back';
  label: string;
  image: IDFile | null;
  onDrop: (e: React.DragEvent<HTMLDivElement>, side: 'front' | 'back') => void;
  onChange: (e: React.ChangeEvent<HTMLInputElement>, side: 'front' | 'back') => void;
  onRemove: () => void;
}

function Dropzone({ side, label, image, onDrop, onChange, onRemove }: DropzoneProps) {
  return (
    <div className="space-y-2">
      <span className="text-sm font-medium text-zinc-300">{label}</span>
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => onDrop(e, side)}
        className="relative group w-full h-48 rounded-2xl border-2 border-dashed border-zinc-700 bg-zinc-900/30 transition-all hover:bg-zinc-800/50 hover:border-primary/50 overflow-hidden flex flex-col items-center justify-center"
      >
        <AnimatePresence>
          {image ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 w-full h-full"
            >
              <img src={image.preview} alt={`${side} preview`} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4 backdrop-blur-sm">
                <Button variant="secondary" size="sm" onClick={onRemove}>
                  <X className="w-4 h-4 mr-2" />
                  Remove
                </Button>
              </div>
              <div className="absolute top-2 right-2 bg-emerald-500 text-white rounded-full p-1">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center text-zinc-500 pointer-events-none px-4 text-center"
            >
              <Upload className="w-8 h-8 mb-2 opacity-50" />
              <p className="text-sm font-medium text-zinc-300 mb-1">Click to upload or drag and drop</p>
              <p className="text-xs">PNG, JPG up to 10MB</p>
            </motion.div>
          )}
        </AnimatePresence>
        {!image && (
          <input
            type="file"
            accept="image/png, image/jpeg, image/jpg"
            onChange={(e) => onChange(e, side)}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
        )}
      </div>
    </div>
  );
}
