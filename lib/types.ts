export type Role = 'agent' | 'team_lead' | 'admin';
export type ProfileStatus = 'unassigned' | 'active' | 'suspended';
export type Profile = {
  id: string;
  role: Role;
  name: string;
  email: string;
  phone: string | null;
  status: ProfileStatus;
};
