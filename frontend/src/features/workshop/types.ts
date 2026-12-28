export type Mechanic = {
  user_id: string;
  username: string | null;
  full_name: string;
  mobile: string;
  is_active: boolean;
  specialization: string;
  working: number;
  completed: number;
};

export type Machine = {
  machine_id: string;
  name: string;
  code: string;
  condition: 'AVAILABLE' | 'IN_USE' | 'MAINTENANCE';
  notes: string;
};

export type Job = {
  job_id: string;
  mechanic_id: string;
  full_name: string;
  machine_name: string | null;
  title: string;
  status: 'ASSIGNED' | 'WORKING' | 'COMPLETED';
  created_at: string;
};

export type DirectoryUser = {
  id: string;
  name: string;
  username: string | null;
  mobile: string;
  kind: 'MECHANIC' | 'CUSTOMER';
  active: boolean;
  specialization: string;
  address: string;
  assigned_mechanic_id?: string | null;
  mechanic_name?: string | null;
};
