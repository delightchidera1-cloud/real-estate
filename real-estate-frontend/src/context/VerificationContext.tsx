import { createContext, useContext, useState, type ReactNode } from 'react';

interface VerificationData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  address: string;
  nin: string;
  idType: string;
  frontId: string; // Object URL for preview
  frontIdFile: File | null;
  backId: string; // Object URL for preview
  backIdFile: File | null;
  videoUrl: string;
}

interface VerificationContextType {
  verificationData: VerificationData;
  updateVerificationData: (data: Partial<VerificationData>) => void;
  resetVerificationData: () => void;
}

const defaultData: VerificationData = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  dateOfBirth: '',
  address: '',
  nin: '',
  idType: 'National ID',
  frontId: '',
  frontIdFile: null,
  backId: '',
  backIdFile: null,
  videoUrl: ''
};

const VerificationContext = createContext<VerificationContextType | undefined>(undefined);

export function VerificationProvider({ children }: { children: ReactNode }) {
  const [verificationData, setVerificationData] = useState<VerificationData>(defaultData);

  const updateVerificationData = (data: Partial<VerificationData>) => {
    setVerificationData((prev) => ({ ...prev, ...data }));
  };

  const resetVerificationData = () => {
    setVerificationData(defaultData);
  };

  return (
    <VerificationContext.Provider value={{ verificationData, updateVerificationData, resetVerificationData }}>
      {children}
    </VerificationContext.Provider>
  );
}

export function useVerification() {
  const context = useContext(VerificationContext);
  if (context === undefined) {
    throw new Error('useVerification must be used within a VerificationProvider');
  }
  return context;
}
