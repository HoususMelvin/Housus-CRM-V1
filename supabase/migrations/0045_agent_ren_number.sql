-- Add REN (Real Estate Negotiator) registration number to agent_details
alter table agent_details
  add column ren_number text;
