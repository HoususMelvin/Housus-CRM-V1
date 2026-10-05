-- The public lead form already collects a free-text message, but submitLead()
-- discarded it (`void message;`) since requests had no column to store it in.
alter table requests add column message text;
