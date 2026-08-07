create policy "invites_update_own_pending" on invites for update
using (auth.role() = 'authenticated' and email = (auth.jwt() ->> 'email') and status = 'pending')
with check (status = 'accepted');
