import type { Reference } from '@/features/references';

export type Conversation = {
  id: string;
  title: string;             
  createdAt: string;         
  updatedAt: string;
  lastMessagePreview: string; 
};

// États d'une réponse
export type MessageStatus =
  | 'sending'     
  | 'streaming'    
  | 'done'         
  | 'insufficient' 
  | 'error';      

export type Message = {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;          
  status: MessageStatus;
  references: Reference[];   
  createdAt: string;
};