alter table agent_details add column photo_url text;
grant select (photo_url) on agent_details to anon;
