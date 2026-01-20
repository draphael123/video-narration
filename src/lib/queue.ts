import { ProcessingJob, JobStatus, ProcessingStage } from '@/types';
import { generateId } from './utils';

/**
 * In-memory job queue for handling long-running dubbing jobs
 * 
 * For production, consider using:
 * - Bull with Redis for distributed job queue
 * - AWS SQS for serverless environments
 * - BullMQ for more advanced features
 * 
 * This implementation provides a simple in-memory queue
 * suitable for development and single-instance deployments.
 */

interface JobData {
  videoId: string;
  voiceId: string;
  videoPath: string;
  audioPath?: string;
  transcriptSegments?: any[];
}

type JobProcessor = (job: ProcessingJob, data: JobData) => Promise<string>;

class JobQueue {
  private jobs: Map<string, ProcessingJob> = new Map();
  private jobData: Map<string, JobData> = new Map();
  private processor: JobProcessor | null = null;
  private processing: Set<string> = new Set();
  private maxConcurrent: number = 2;

  setProcessor(processor: JobProcessor): void {
    this.processor = processor;
  }

  createJob(videoId: string, voiceId: string, videoPath: string): ProcessingJob {
    const job: ProcessingJob = {
      id: generateId(),
      status: 'queued',
      progress: 0,
      stage: 'uploading',
      videoId,
      voiceId,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.jobs.set(job.id, job);
    this.jobData.set(job.id, { videoId, voiceId, videoPath });
    
    // Process queue
    this.processQueue();
    
    return job;
  }

  getJob(jobId: string): ProcessingJob | undefined {
    return this.jobs.get(jobId);
  }

  updateJob(jobId: string, updates: Partial<ProcessingJob>): ProcessingJob | undefined {
    const job = this.jobs.get(jobId);
    if (!job) return undefined;

    const updatedJob = {
      ...job,
      ...updates,
      updatedAt: new Date(),
    };
    
    this.jobs.set(jobId, updatedJob);
    return updatedJob;
  }

  updateJobData(jobId: string, data: Partial<JobData>): void {
    const existingData = this.jobData.get(jobId);
    if (existingData) {
      this.jobData.set(jobId, { ...existingData, ...data });
    }
  }

  cancelJob(jobId: string): boolean {
    const job = this.jobs.get(jobId);
    if (!job || job.status === 'completed' || job.status === 'failed') {
      return false;
    }

    this.updateJob(jobId, { status: 'cancelled' });
    this.processing.delete(jobId);
    return true;
  }

  private async processQueue(): Promise<void> {
    if (!this.processor) return;

    // Find queued jobs
    const queuedJobs = Array.from(this.jobs.values())
      .filter(job => job.status === 'queued' && !this.processing.has(job.id));

    // Process up to maxConcurrent jobs
    for (const job of queuedJobs) {
      if (this.processing.size >= this.maxConcurrent) break;

      this.processing.add(job.id);
      this.processJob(job);
    }
  }

  private async processJob(job: ProcessingJob): Promise<void> {
    if (!this.processor) return;

    const data = this.jobData.get(job.id);
    if (!data) {
      this.updateJob(job.id, { status: 'failed', error: 'Job data not found' });
      this.processing.delete(job.id);
      return;
    }

    try {
      this.updateJob(job.id, { status: 'processing' });
      
      const outputPath = await this.processor(job, data);
      
      this.updateJob(job.id, {
        status: 'completed',
        progress: 100,
        stage: 'complete',
        outputPath,
      });
    } catch (error) {
      this.updateJob(job.id, {
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    } finally {
      this.processing.delete(job.id);
      // Continue processing queue
      this.processQueue();
    }
  }

  getQueueStats(): { pending: number; processing: number; completed: number; failed: number } {
    let pending = 0, processing = 0, completed = 0, failed = 0;
    
    Array.from(this.jobs.values()).forEach(job => {
      switch (job.status) {
        case 'queued': pending++; break;
        case 'processing': processing++; break;
        case 'completed': completed++; break;
        case 'failed': failed++; break;
      }
    });
    
    return { pending, processing, completed, failed };
  }

  // Cleanup old jobs (call periodically)
  cleanup(maxAgeMs: number = 3600000): void {
    const now = Date.now();
    const idsToDelete: string[] = [];
    
    Array.from(this.jobs.entries()).forEach(([id, job]) => {
      if (
        (job.status === 'completed' || job.status === 'failed' || job.status === 'cancelled') &&
        now - job.updatedAt.getTime() > maxAgeMs
      ) {
        idsToDelete.push(id);
      }
    });
    
    idsToDelete.forEach(id => {
      this.jobs.delete(id);
      this.jobData.delete(id);
    });
  }
}

// Singleton instance
export const jobQueue = new JobQueue();

// Export types
export type { JobData, JobProcessor };

