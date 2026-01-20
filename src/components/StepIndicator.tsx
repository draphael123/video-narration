'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Check, Upload, FileText, Mic, Cog, Download } from 'lucide-react';
import { cn } from '@/lib/utils';

export type Step = 1 | 2 | 3 | 4 | 5;

interface StepIndicatorProps {
  currentStep: Step;
  completedSteps: Step[];
}

const STEPS = [
  { step: 1 as Step, label: 'Upload', icon: Upload },
  { step: 2 as Step, label: 'Transcript', icon: FileText },
  { step: 3 as Step, label: 'Voice', icon: Mic },
  { step: 4 as Step, label: 'Process', icon: Cog },
  { step: 5 as Step, label: 'Download', icon: Download },
];

export function StepIndicator({ currentStep, completedSteps }: StepIndicatorProps) {
  return (
    <div className="w-full">
      {/* Desktop View */}
      <div className="hidden sm:flex items-center justify-between relative">
        {/* Progress Line */}
        <div className="absolute top-5 left-0 right-0 h-0.5 bg-midnight-700">
          <motion.div
            className="h-full bg-gradient-to-r from-accent-500 to-purple-500"
            initial={{ width: '0%' }}
            animate={{ width: `${((currentStep - 1) / (STEPS.length - 1)) * 100}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          />
        </div>

        {STEPS.map(({ step, label, icon: Icon }) => {
          const isCompleted = completedSteps.includes(step);
          const isCurrent = currentStep === step;
          const isPending = step > currentStep && !isCompleted;

          return (
            <div key={step} className="relative z-10 flex flex-col items-center">
              <motion.div
                initial={false}
                animate={{
                  scale: isCurrent ? 1.1 : 1,
                }}
                className={cn(
                  'step-indicator',
                  isCompleted && 'completed',
                  isCurrent && 'active',
                  isPending && 'pending'
                )}
              >
                {isCompleted ? (
                  <Check size={18} />
                ) : (
                  <Icon size={18} />
                )}
              </motion.div>
              <span className={cn(
                'mt-2 text-xs font-medium transition-colors',
                isCurrent ? 'text-white' : 'text-midnight-400'
              )}>
                {label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Mobile View */}
      <div className="sm:hidden">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-midnight-400">
            Step {currentStep} of {STEPS.length}
          </span>
          <span className="text-sm font-medium text-white">
            {STEPS[currentStep - 1].label}
          </span>
        </div>
        <div className="progress-bar">
          <motion.div
            className="progress-bar-fill"
            initial={{ width: '0%' }}
            animate={{ width: `${(currentStep / STEPS.length) * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
}

