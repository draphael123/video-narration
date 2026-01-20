import React from 'react';
import { render, screen } from '@testing-library/react';
import { StepIndicator, Step } from '@/components/StepIndicator';

// Mock framer-motion
jest.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
  },
}));

describe('StepIndicator', () => {
  const defaultProps = {
    currentStep: 1 as Step,
    completedSteps: [] as Step[],
  };

  it('renders all steps', () => {
    render(<StepIndicator {...defaultProps} />);
    
    expect(screen.getByText('Upload')).toBeInTheDocument();
    expect(screen.getByText('Transcript')).toBeInTheDocument();
    expect(screen.getByText('Voice')).toBeInTheDocument();
    expect(screen.getByText('Process')).toBeInTheDocument();
    expect(screen.getByText('Download')).toBeInTheDocument();
  });

  it('shows current step as active', () => {
    const { container } = render(
      <StepIndicator currentStep={2} completedSteps={[1]} />
    );
    
    // Step 2 should have the active class
    const steps = container.querySelectorAll('.step-indicator');
    expect(steps[1]).toHaveClass('active');
  });

  it('shows completed steps with check icon', () => {
    const { container } = render(
      <StepIndicator currentStep={3} completedSteps={[1, 2]} />
    );
    
    // Steps 1 and 2 should have completed class
    const steps = container.querySelectorAll('.step-indicator');
    expect(steps[0]).toHaveClass('completed');
    expect(steps[1]).toHaveClass('completed');
    expect(steps[2]).toHaveClass('active');
  });

  it('shows pending steps correctly', () => {
    const { container } = render(
      <StepIndicator currentStep={1} completedSteps={[]} />
    );
    
    // Steps 2-5 should be pending
    const steps = container.querySelectorAll('.step-indicator');
    for (let i = 1; i < 5; i++) {
      expect(steps[i]).toHaveClass('pending');
    }
  });

  it('shows mobile view with step count', () => {
    render(<StepIndicator currentStep={3} completedSteps={[1, 2]} />);
    
    expect(screen.getByText('Step 3 of 5')).toBeInTheDocument();
    expect(screen.getByText('Voice')).toBeInTheDocument();
  });
});

