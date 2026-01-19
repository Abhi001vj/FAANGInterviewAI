export type InterviewType = 'coding' | 'system-design';

export interface Question {
  id: string;
  title: string;
  description: string;
  type: InterviewType;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  companyStyle?: 'Google' | 'Meta' | 'Amazon' | 'Generic';
}

export interface Message {
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

export interface AppConfig {
  targetRole: string;
  targetCompany: string;
  topic: string;
  roundType: 'dsa' | 'system-design';
  customQuestions?: Question[];
}

export type ShapeType = 'rect' | 'database' | 'arrow' | 'actor';

export interface Shape {
  id: string;
  type: ShapeType;
  x: number;
  y: number;
  width: number;
  height: number;
  label?: string;
}