alter table transactions add column lead_quality text check (lead_quality in ('good', 'bad', 'unsure'));
