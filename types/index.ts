// Database types
export type ProblemStatus = 'pending' | 'reviewed' | 'resolved' | 'dismissed';

export interface DbObject {
  id: string;
  name: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  created_at: string;
  updated_at: string;
}

export interface Problem {
  id: string;
  name: string;
  datetime: string;
  status: ProblemStatus;
  object_id: string;
  video_url?: string;
  description?: string;
  problem_percent?: number | null;
  created_at: string;
  updated_at: string;
}

// Extended type with object details
export interface ProblemWithObject extends Problem {
  object?: DbObject;
}
