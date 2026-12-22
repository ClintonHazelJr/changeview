-- Team Licence (small) up to 10 users, Business Licence (enterprise) up to 25. Decided 22 Dec 2026.
CREATE OR REPLACE FUNCTION public.plan_max_users(p_plan_tier text)
 RETURNS integer
 LANGUAGE plpgsql
 IMMUTABLE
AS $function$
begin
  return case p_plan_tier
    when 'solo' then 2
    when 'small' then 10
    when 'enterprise' then 25
    else null
  end;
end;
$function$;
