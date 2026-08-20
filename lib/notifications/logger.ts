import pool from "@/lib/mysql"

export interface NotificationLogEntry {
  order_id?: number
  recipient: string
  channel: "sms" | "whatsapp" | "email"
  event_trigger: string
  content: string
  status: "queued" | "sent" | "delivered" | "failed"
  provider_msg_id?: string
  error_message?: string
}

// In-memory logs store (fallback if MySQL is down)
export const inMemoryNotificationLogs: (NotificationLogEntry & { id: number; created_at: string })[] = []

export async function logNotification(entry: NotificationLogEntry): Promise<void> {
  const timestamp = new Date().toISOString()
  const logItem = {
    id: Date.now() + Math.floor(Math.random() * 1000),
    ...entry,
    created_at: timestamp,
  }

  // Stockage mémoire
  inMemoryNotificationLogs.unshift(logItem)
  if (inMemoryNotificationLogs.length > 500) {
    inMemoryNotificationLogs.pop()
  }

  // Persistance MySQL si disponible
  try {
    await pool.execute(
      `CREATE TABLE IF NOT EXISTS notifications_log (
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_id INT DEFAULT NULL,
        recipient VARCHAR(50) NOT NULL,
        channel ENUM('sms', 'whatsapp', 'email') NOT NULL,
        event_trigger VARCHAR(50) NOT NULL,
        content TEXT NOT NULL,
        status ENUM('queued', 'sent', 'delivered', 'failed') DEFAULT 'sent',
        provider_msg_id VARCHAR(100) DEFAULT NULL,
        error_message VARCHAR(255) DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )`
    )

    await pool.execute(
      `INSERT INTO notifications_log (order_id, recipient, channel, event_trigger, content, status, provider_msg_id, error_message, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [
        entry.order_id || null,
        entry.recipient,
        entry.channel,
        entry.event_trigger,
        entry.content,
        entry.status,
        entry.provider_msg_id || null,
        entry.error_message || null,
      ]
    )
  } catch (err) {
    console.warn("[Notification Logger] MySQL write skipped (using memory log):", (err as Error).message)
  }
}
