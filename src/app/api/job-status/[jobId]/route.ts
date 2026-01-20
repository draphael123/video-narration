import { NextRequest, NextResponse } from 'next/server';
import { jobQueue } from '@/lib/queue';
import { JobStatusResponse } from '@/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  _request: NextRequest,
  { params }: { params: { jobId: string } }
): Promise<NextResponse<JobStatusResponse>> {
  try {
    const { jobId } = params;

    if (!jobId) {
      return NextResponse.json(
        { success: false, error: 'No job ID provided' },
        { status: 400 }
      );
    }

    const job = jobQueue.getJob(jobId);

    if (!job) {
      return NextResponse.json(
        { success: false, error: 'Job not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      job,
    });
  } catch (error) {
    console.error('Job status error:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to get job status' },
      { status: 500 }
    );
  }
}

// Cancel a job
export async function DELETE(
  _request: NextRequest,
  { params }: { params: { jobId: string } }
): Promise<NextResponse> {
  try {
    const { jobId } = params;

    if (!jobId) {
      return NextResponse.json(
        { success: false, error: 'No job ID provided' },
        { status: 400 }
      );
    }

    const cancelled = jobQueue.cancelJob(jobId);

    if (!cancelled) {
      return NextResponse.json(
        { success: false, error: 'Job cannot be cancelled' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Job cancelled',
    });
  } catch (error) {
    console.error('Job cancel error:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to cancel job' },
      { status: 500 }
    );
  }
}

