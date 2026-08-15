import { Check } from 'lucide-react';
import { cn } from '../utils/cn';

export interface Step {
  id: string;
  label: string;
}

interface ProgressStepperProps {
  steps: Step[];
  currentStepIndex: number;
  className?: string;
}

export function ProgressStepper({ steps, currentStepIndex, className }: ProgressStepperProps) {
  return (
    <div className={cn('w-full py-4', className)}>
      <div className="flex items-center justify-between relative">
        {/* Connecting line */}
        <div className="absolute top-1/2 left-0 w-full h-0.5 bg-zinc-800 -z-10 -translate-y-1/2" />
        <div
          className="absolute top-1/2 left-0 h-0.5 bg-primary -z-10 -translate-y-1/2 transition-all duration-500 ease-in-out"
          style={{ width: `${(currentStepIndex / (steps.length - 1)) * 100}%` }}
        />

        {steps.map((step, index) => {
          const isCompleted = index < currentStepIndex;
          const isCurrent = index === currentStepIndex;

          return (
            <div key={step.id} className="flex flex-col items-center gap-2">
              <div
                className={cn(
                  'w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors duration-300',
                  isCompleted
                    ? 'bg-primary text-white ring-4 ring-zinc-950'
                    : isCurrent
                    ? 'bg-zinc-950 border-2 border-primary text-primary ring-4 ring-zinc-950'
                    : 'bg-zinc-900 border-2 border-zinc-700 text-zinc-500 ring-4 ring-zinc-950'
                )}
              >
                {isCompleted ? <Check className="w-4 h-4" /> : index + 1}
              </div>
              <span
                className={cn(
                  'text-xs font-medium absolute -bottom-6 w-24 text-center',
                  isCompleted || isCurrent ? 'text-zinc-100' : 'text-zinc-500'
                )}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
