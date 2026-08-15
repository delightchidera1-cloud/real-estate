import { Outlet, useLocation } from 'react-router-dom';
import { ProgressStepper, type Step } from '../components/ProgressStepper';
import { VerificationProvider } from '../context/VerificationContext';

const steps: Step[] = [
  { id: 'personal', label: 'Personal' },
  { id: 'id', label: 'ID Upload' },
  { id: 'face', label: 'Face Verification' },
  { id: 'review', label: 'Review' },
];

export function VerificationLayout() {
  const location = useLocation();
  const currentStepId = location.pathname.split('/').pop() || 'personal';
  let currentStepIndex = steps.findIndex(s => s.id === currentStepId);
  if (currentStepIndex === -1) currentStepIndex = steps.length;
  return (
    <VerificationProvider>
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center py-10 px-4 relative overflow-hidden">
        {/* Background glowing effects */}
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-[128px] -z-10 pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-[128px] -z-10 pointer-events-none" />

        <div className="w-full max-w-2xl mb-12 mt-4">
          <ProgressStepper steps={steps} currentStepIndex={currentStepIndex} />
        </div>
        
        <main className="w-full max-w-2xl flex-1 flex flex-col relative z-0">
          <Outlet />
        </main>
      </div>
    </VerificationProvider>
  );
}
