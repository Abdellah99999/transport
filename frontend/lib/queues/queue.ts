/**
 * File de traitement asynchrone (BullMQ / In-Memory Worker)
 * Traite les tâches longues hors du cycle requête/réponse HTTP (SMS, Email, Génération PDF).
 */

export interface QueueJob<T = any> {
  id: string
  name: string
  data: T
  attempts: number
  maxAttempts: number
  createdAt: number
}

type JobHandler<T = any> = (job: QueueJob<T>) => Promise<void>

class AsyncJobQueue {
  private handlers = new Map<string, JobHandler>()
  private queue: QueueJob[] = []
  private isProcessing = false

  public registerWorker<T>(jobName: string, handler: JobHandler<T>) {
    this.handlers.set(jobName, handler)
  }

  public async add<T>(jobName: string, data: T, maxAttempts: number = 3): Promise<string> {
    const job: QueueJob<T> = {
      id: `job_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      name: jobName,
      data,
      attempts: 0,
      maxAttempts,
      createdAt: Date.now(),
    }

    this.queue.push(job)
    this.processNext()
    return job.id
  }

  private async processNext() {
    if (this.isProcessing || this.queue.length === 0) return

    this.isProcessing = true
    const job = this.queue.shift()

    if (job) {
      const handler = this.handlers.get(job.name)
      if (handler) {
        try {
          job.attempts += 1
          await handler(job)
          console.log(`[Queue Worker] Job ${job.name} (#${job.id}) completed successfully`)
        } catch (error) {
          console.error(`[Queue Worker] Error executing job ${job.name} (#${job.id}):`, error)
          if (job.attempts < job.maxAttempts) {
            this.queue.push(job) // Retry
          }
        }
      }
    }

    this.isProcessing = false
    if (this.queue.length > 0) {
      setTimeout(() => this.processNext(), 100)
    }
  }
}

export const AppQueue = new AsyncJobQueue()

// Enregistrement par défaut des workers standards
AppQueue.registerWorker<import("../notifications/sms").SmsPayload>("send-sms", async (job) => {
  const { sendSms } = await import("../notifications/sms")
  await sendSms(job.data)
})

AppQueue.registerWorker<import("../notifications/email").EmailPayload>("send-email", async (job) => {
  const { sendEmail } = await import("../notifications/email")
  await sendEmail(job.data)
})
