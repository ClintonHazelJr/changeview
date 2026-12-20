-- Team Licence (small) up to 25 users, Corporate Licence (enterprise) up to 100.
CREATE OR REPLACE FUNCTION public.plan_max_users(p_plan_tier text)
 RETURNS integer
 LANGUAGE plpgsql
 IMMUTABLE
AS $function$
begin
  return case p_plan_tier
    when 'solo' then 2
    when 'small' then 25
    when 'enterprise' then 100
    else null
  end;
end;
$function$;
