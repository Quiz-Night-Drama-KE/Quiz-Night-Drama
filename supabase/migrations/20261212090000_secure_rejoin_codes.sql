-- Team rejoin codes now come from a cryptographically secure random source (gen_random_bytes)
-- instead of random(), whose output can be predicted. Same alphabet and length as before:
-- 5 characters from 31 (no 0/O, 1/I/L), about 28.6 million codes.
-- Bytes of 248 or more are skipped so every character is equally likely (248 = 8 × 31).
create or replace function private.new_rejoin_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  code text := '';
  random_byte int;
begin
  while length(code) < 5 loop
    random_byte := get_byte(extensions.gen_random_bytes(1), 0);
    if random_byte < 248 then
      code := code || substr(alphabet, 1 + random_byte % 31, 1);
    end if;
  end loop;
  return code;
end;
$$;
