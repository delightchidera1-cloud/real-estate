import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, Trash2, X, Info } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
  type?: 'danger' | 'warning' | 'info';
}

export function ConfirmModal({
  isOpen,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  onConfirm,
  onCancel,
  type = 'danger',
}: ConfirmModalProps) {
  const getColors = () => {
    switch (type) {
      case 'danger':
        return {
          bg: 'bg-red-500',
          hoverBg: 'hover:bg-red-600',
          lightBg: 'bg-red-500/10',
          iconColor: 'text-red-500',
          border: 'border-red-500/20',
          ring: 'focus:ring-red-500/50',
          Icon: Trash2,
        };
      case 'warning':
        return {
          bg: 'bg-amber-500',
          hoverBg: 'hover:bg-amber-600',
          lightBg: 'bg-amber-500/10',
          iconColor: 'text-amber-500',
          border: 'border-amber-500/20',
          ring: 'focus:ring-amber-500/50',
          Icon: AlertTriangle,
        };
      case 'info':
      default:
        return {
          bg: 'bg-blue-500',
          hoverBg: 'hover:bg-blue-600',
          lightBg: 'bg-blue-500/10',
          iconColor: 'text-blue-500',
          border: 'border-blue-500/20',
          ring: 'focus:ring-blue-500/50',
          Icon: Info,
        };
    }
  };

  const colors = getColors();
  const Icon = colors.Icon;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 font-sans">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onCancel}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="bg-zinc-950 border border-zinc-800 rounded-3xl w-full max-w-md overflow-hidden relative z-10 shadow-2xl"
          >
            <div className="p-6 md:p-8">
              <div className="flex gap-4">
                <div className={`shrink-0 w-12 h-12 rounded-2xl flex items-center justify-center border ${colors.lightBg} ${colors.border}`}>
                  <Icon className={`w-6 h-6 ${colors.iconColor}`} />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white mb-2">{title}</h2>
                  <p className="text-sm text-zinc-400 leading-relaxed">
                    {message}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 md:px-8 border-t border-zinc-800 bg-zinc-900/50 flex flex-col-reverse sm:flex-row gap-3 sm:justify-end">
              <button
                onClick={onCancel}
                className="px-6 py-2.5 rounded-xl text-sm font-bold text-zinc-300 bg-transparent hover:text-white hover:bg-zinc-800 transition-colors focus:outline-none focus:ring-2 focus:ring-zinc-700"
              >
                {cancelText}
              </button>
              <button
                onClick={() => {
                  onConfirm();
                  onCancel(); 
                }}
                className={`px-6 py-2.5 rounded-xl text-sm font-bold text-white ${colors.bg} ${colors.hoverBg} transition-colors shadow-lg shadow-black/20 focus:outline-none focus:ring-2 ${colors.ring}`}
              >
                {confirmText}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
