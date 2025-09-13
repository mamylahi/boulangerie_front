// chat.model.ts
export interface ChatMessage {
  id?: number;
  conversation_id: number;
  role: 'user' | 'assistant' | 'system';
  content: string;
  metadata?: any;
  actions_executed?: any[];
  created_at?: Date;
  updated_at?: Date;
}

export interface ChatConversation {
  id?: number;
  user_id: number;
  title: string;
  status: 'active' | 'archived' | 'ended';
  context?: any;
  messages?: ChatMessage[];
  created_at?: Date;
  updated_at?: Date;
}

export interface ChatAutomation {
  id?: number;
  name: string;
  trigger: string;
  action_type: 'query' | 'create' | 'stats' | 'search' | 'command';
  target_model?: string;
  action_config: any;
  is_active: boolean;
  description?: string;
  created_at?: Date;
  updated_at?: Date;
}

export interface ChatResponse {
  success: boolean;
  conversation_id?: number;
  message?: ChatMessage;
  actions_executed?: any[];
  error?: string;
}

export interface ChatHelp {
  commands: Array<{
    command: string;
    description: string;
  }>;
  examples: string[];
  tips: string[];
}

// chat-intent.model.ts
export interface ChatIntent {
  type: string;
  entities: {
    numbers?: string[];
    products?: string[];
    [key: string]: any;
  };
  confidence: number;
}

// chat-action.model.ts
export interface ChatAction {
  automation: string;
  action: string;
  result?: any;
  error?: string;
}
