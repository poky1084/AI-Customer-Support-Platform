export type TeamRole = 'ADMIN' | 'AGENT';
export type DocumentStatus = 'PENDING' | 'PROCESSING' | 'READY' | 'FAILED';
export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';

export interface User {
  id: string;
  email: string;
  name: string;
  teamId: string;
  teamRole: TeamRole;
}

export interface AuthResponse {
  accessToken: string;
  user: User;
}

export interface Conversation {
  id: string;
  title: string;
  updatedAt: string;
  _count?: { messages: number };
  messages?: Message[];
}

export interface Message {
  id: string;
  role: 'USER' | 'ASSISTANT' | 'SYSTEM';
  content: string;
  createdAt: string;
}

export interface Document {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
  status: DocumentStatus;
  errorMessage?: string | null;
  createdAt: string;
  uploadedBy: { id: string; name: string; email: string };
  _count?: { chunks: number };
}

export interface Ticket {
  id: string;
  title: string;
  description: string;
  status: TicketStatus;
  createdAt: string;
  updatedAt: string;
  createdBy: { id: string; name: string; email: string };
  assignee?: { id: string; name: string; email: string } | null;
  conversation?: { id: string; title: string } | null;
}

export interface TeamMember {
  id: string;
  role: TeamRole;
  user: { id: string; email: string; name: string };
}

export interface Team {
  id: string;
  name: string;
  members: TeamMember[];
  _count: { members: number; documents: number; tickets: number };
}

export interface DashboardAnalytics {
  summary: {
    conversations: number;
    tickets: number;
    documents: number;
    members: number;
  };
  ticketsByStatus: Record<TicketStatus, number>;
  messagesLast7Days: Array<{ date: string; count: number }>;
  recentTickets: Ticket[];
}
