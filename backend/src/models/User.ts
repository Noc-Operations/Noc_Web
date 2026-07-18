export interface User {
  id: number;
  username: string;
  password_hash: string;
  role: 'admin' | 'manager' | 'viewer';
  created_at: Date;
  updated_at: Date;
}

export interface UserCreate {
  username: string;
  password: string;
  role: string;
}

export interface UserLogin {
  username: string;
  password: string;
}
