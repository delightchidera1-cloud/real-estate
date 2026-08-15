import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface PromptModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  defaultValue?: string;
  placeholder?: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: (value: string) => void;
  onCancel: () => void;
}

export function PromptModal({
  isOpen,
  title,
  message,
  defaultValue = '',
  placeholder = '',
  confirmText = 'Submit',
  cancelText = 'Cancel',
  onConfirm,
  onCancel,
}: PromptModalProps) {
  const [value, setValue] = useState(defaultValue);

  // Reset value when modal opens
  useEffect(() => {
    if (isOpen) {
      setValue(defaultValue);
    }
  }, [isOpen, defaultValue]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 font-sans">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={onCancel}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="bg-white border border-slate-200 rounded-3xl w-full max-w-sm overflow-hidden relative z-10 shadow-2xl"
          >
            <div className="p-6 md:p-8 text-center">
              <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-4">
                <img src="https://www.svgrepo.com/show/475656/google-color.svg" alt="Google" className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold text-slate-800 mb-2">{title}</h2>
              <p className="text-sm text-slate-500 mb-6">
                {message}
              </p>

              <input
                type="email"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={placeholder}
                autoFocus
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-slate-300 focus:bg-white transition text-slate-800 text-sm mb-6"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && value.trim()) {
                    onConfirm(value.trim());
                  }
                }}
              />
              
              <div className="flex flex-col gap-3">
                <button
                  onClick={() => {
                    if (value.trim()) {
                      onConfirm(value.trim());
                    }
                  }}
                  disabled={!value.trim()}
                  className="w-full px-6 py-3 rounded-xl text-sm font-bold text-white bg-slate-800 hover:bg-slate-900 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {confirmText}
                </button>
                <button
                  onClick={onCancel}
                  className="w-full px-6 py-3 rounded-xl text-sm font-bold text-slate-600 bg-transparent hover:bg-slate-100 transition"
                >
                  {cancelText}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
