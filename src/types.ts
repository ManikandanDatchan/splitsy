export type AppUser = {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
};

export type Group = {
  id: string;
  name: string;
  description?: string;
  createdBy: string;
  members: string[];
  createdAt: number;
};

export type SplitType = 'equal' | 'unequal' | 'percentage';

export type ParticipantShare = {
  uid: string;
  amount: number;
};

export type Expense = {
  id: string;
  groupId: string;
  description: string;
  amount: number;
  paidBy: string;
  participants: ParticipantShare[];
  splitType: SplitType;
  involvedUids: string[];
  date: number;
  createdAt: number;
  notes?: string;
  category?: string;
};

export type Settlement = {
  id: string;
  groupId: string;
  from: string;
  to: string;
  amount: number;
  date: number;
};

export type Balance = {
  uid: string;
  amount: number;
};
