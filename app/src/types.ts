export type MessageStatus = 'pending' | 'sending' | 'sent' | 'delivered'

export interface MessageRecord {
  id: string
  conversationId: string
  senderId: string
  body: string
  timestamp: number
  status: MessageStatus
}
