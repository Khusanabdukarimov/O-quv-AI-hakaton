import type { UserBrief } from '../types'

export interface ChatMessage {
  id: string
  client_id?: string
  conversation_id: string
  sender_id: string
  text: string
  created_at: string
  read_at: string | null
  /** faqat mijozda: serverga hali yetmagan (soat belgisi) yoki xato */
  pending?: boolean
  failed?: boolean
}

export interface Conversation {
  id: string
  peer: UserBrief
  last_message: ChatMessage | null
  unread_count: number
  last_message_at: string
  created_at: string
}

export type ChatEvent =
  | { type: 'message'; conversation_id: string; message: ChatMessage }
  | { type: 'read'; conversation_id: string; reader_id: string; read_at: string }
  | { type: 'typing'; conversation_id: string; user_id: string }
  | { type: 'status'; up: boolean }
