-- Public listing queries now filter on properties.status (0004: 'available' | 'reserved' |
-- 'sold') to stop sold/reserved properties from showing as available. anon's column grant
-- (0021) doesn't include it yet, so the filter itself would be unreadable to anon. Add it.
grant select (status) on properties to anon;
