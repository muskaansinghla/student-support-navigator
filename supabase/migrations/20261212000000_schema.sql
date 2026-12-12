-- Student Support Navigator: database schema.
-- Applied automatically by `supabase start` (local) or pasted once into the Supabase SQL Editor (cloud).

create type user_role as enum ('student', 'staff', 'coordinator', 'admin');
create type support_category as enum ('academic', 'wellbeing', 'financial', 'personal_safety', 'technical', 'other');
create type urgency_level as enum ('routine', 'priority', 'urgent');
create type request_status as enum ('submitted', 'assigned', 'accepted', 'in_progress', 'awaiting_student', 'resolved', 'closed');
create type close_reason as enum ('confirmed', 'auto_closed', 'withdrawn');

-- Tables

create table departments (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category support_category not null unique,
  description text not null,
  location text not null,
  hours text not null
);

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text not null,
  email text not null,
  role user_role not null default 'student',
  department_id uuid references departments,
  course text,
  created_at timestamptz not null default now()
);

create table support_cases (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references profiles,
  original_text text not null check (char_length(original_text) between 20 and 2000),
  summary text not null,
  categories support_category[] not null,
  urgency urgency_level not null,
  safety_flag boolean not null default false,
  needs_review boolean not null default false,
  ai_source text not null check (ai_source in ('llm', 'fallback')),
  ai_model text,
  ai_confidence numeric(3, 2),
  student_override boolean not null default false,
  preferred_contact text not null default 'in_person',
  consent_given_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table support_requests (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references support_cases on delete cascade,
  department_id uuid not null references departments,
  category support_category not null,
  assigned_staff_id uuid references profiles,
  status request_status not null,
  urgency urgency_level not null,
  next_step_text text,
  next_step_at timestamptz,
  follow_up_at timestamptz,
  due_at timestamptz not null,
  accepted_at timestamptz,
  resolved_at timestamptz,
  closed_at timestamptz,
  closed_reason close_reason,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table request_messages (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references support_requests on delete cascade,
  author_id uuid not null references profiles,
  body text not null check (char_length(body) between 1 and 2000),
  is_internal boolean not null default false,
  created_at timestamptz not null default now()
);

create table request_activity (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references support_requests on delete cascade,
  actor_id uuid references profiles,
  action text not null,
  detail text,
  created_at timestamptz not null default now()
);

create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  request_id uuid references support_requests on delete cascade,
  message text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table request_feedback (
  request_id uuid primary key references support_requests on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);

create table resources (
  id uuid primary key default gen_random_uuid(),
  category support_category not null,
  title text not null,
  summary text not null
);

create index on support_requests (department_id, status);
create index on support_requests (case_id);
create index on request_messages (request_id, created_at);
create index on request_activity (request_id, created_at);
create index on notifications (user_id, created_at desc);

-- Access helpers

create function my_role() returns user_role
language sql stable security definer set search_path = public
as $$ select role from profiles where id = auth.uid() $$;

create function my_department() returns uuid
language sql stable security definer set search_path = public
as $$ select department_id from profiles where id = auth.uid() $$;

create function can_view_request(p_request uuid) returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1
    from support_requests r
    join support_cases c on c.id = r.case_id
    where r.id = p_request
      and (
        c.student_id = auth.uid()
        or r.department_id = my_department()
        or my_role() = 'admin'
        or (my_role() = 'coordinator' and (c.needs_review or c.safety_flag or r.urgency = 'urgent'))
      )
  )
$$;

create function is_staff() returns boolean
language sql stable
as $$ select coalesce(my_role() in ('staff', 'coordinator', 'admin'), false) $$;

-- Writes an activity row and notifies the other side of the conversation.
create function log_event(p_request uuid, p_action text, p_detail text default null)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_student uuid;
  v_staff uuid;
begin
  insert into request_activity (request_id, actor_id, action, detail)
  values (p_request, auth.uid(), p_action, p_detail);

  select c.student_id, r.assigned_staff_id into v_student, v_staff
  from support_requests r join support_cases c on c.id = r.case_id
  where r.id = p_request;

  insert into notifications (user_id, request_id, message)
  select target, p_request, p_action
  from (values (case when auth.uid() = v_student then v_staff else v_student end)) t(target)
  where target is not null;
end
$$;

-- Student actions

create function submit_case(
  p_text text,
  p_summary text,
  p_categories support_category[],
  p_urgency urgency_level,
  p_safety boolean,
  p_review boolean,
  p_ai_source text,
  p_ai_model text,
  p_confidence numeric,
  p_override boolean,
  p_contact text
) returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_case uuid;
  v_urgency urgency_level := case when p_safety then 'urgent' else p_urgency end;
  v_review boolean := p_review or p_safety;
begin
  if my_role() is distinct from 'student' then
    raise exception 'Only students can submit requests';
  end if;
  if coalesce(cardinality(p_categories), 0) = 0 then
    raise exception 'Choose at least one category';
  end if;

  insert into support_cases (
    student_id, original_text, summary, categories, urgency, safety_flag, needs_review,
    ai_source, ai_model, ai_confidence, student_override, preferred_contact
  ) values (
    auth.uid(), p_text, p_summary, p_categories, v_urgency, p_safety, v_review,
    p_ai_source, p_ai_model, p_confidence, p_override, p_contact
  ) returning id into v_case;

  insert into support_requests (case_id, department_id, category, status, urgency, due_at)
  select v_case, d.id, d.category,
         case when v_review then 'submitted' else 'assigned' end::request_status,
         v_urgency,
         now() + case v_urgency when 'urgent' then interval '1 hour'
                                when 'priority' then interval '24 hours'
                                else interval '72 hours' end
  from departments d
  where d.category = any (p_categories);

  insert into request_activity (request_id, actor_id, action)
  select id, auth.uid(), 'Request submitted' from support_requests where case_id = v_case;

  return v_case;
end
$$;

-- Moves a request to a new status if the move is allowed for the caller.
create function change_status(p_request uuid, p_status request_status)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  r support_requests;
  v_student boolean := my_role() = 'student';
  v_allowed boolean;
begin
  select * into r from support_requests where id = p_request for update;
  if not found or not can_view_request(p_request) then
    raise exception 'Request not found';
  end if;

  if v_student then
    v_allowed := (r.status in ('submitted', 'assigned') and p_status = 'closed')
              or (r.status = 'resolved' and p_status in ('closed', 'in_progress'));
  else
    v_allowed := (r.status = 'submitted' and p_status = 'assigned')
              or (r.status in ('submitted', 'assigned') and p_status = 'accepted')
              or (r.status in ('accepted', 'in_progress', 'awaiting_student')
                  and p_status in ('in_progress', 'awaiting_student', 'resolved')
                  and p_status <> r.status);
  end if;

  if not coalesce(v_allowed, false) then
    raise exception 'Cannot move a request from % to %', r.status, p_status;
  end if;

  update support_requests set
    status = p_status,
    assigned_staff_id = case when p_status = 'accepted' then auth.uid() else assigned_staff_id end,
    accepted_at = case when p_status = 'accepted' then now() else accepted_at end,
    resolved_at = case when p_status = 'resolved' then now() when p_status = 'in_progress' then null else resolved_at end,
    closed_at = case when p_status = 'closed' then now() else closed_at end,
    closed_reason = case when p_status <> 'closed' then null
                         when r.status = 'resolved' then 'confirmed'
                         else 'withdrawn' end::close_reason,
    updated_at = now()
  where id = p_request;

  perform log_event(p_request, 'Status changed to ' || replace(initcap(p_status::text), '_', ' '));
end
$$;

-- Staff actions

create function update_plan(
  p_request uuid,
  p_next_step text,
  p_next_step_at timestamptz,
  p_follow_up_at timestamptz
) returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not is_staff() or not can_view_request(p_request) then
    raise exception 'Request not found';
  end if;

  update support_requests set
    next_step_text = nullif(trim(p_next_step), ''),
    next_step_at = p_next_step_at,
    follow_up_at = p_follow_up_at,
    updated_at = now()
  where id = p_request;

  perform log_event(p_request, 'Next step updated', p_next_step);
end
$$;

create function set_urgency(p_request uuid, p_urgency urgency_level, p_reason text)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not is_staff() or not can_view_request(p_request) then
    raise exception 'Request not found';
  end if;
  if coalesce(trim(p_reason), '') = '' then
    raise exception 'A reason is required';
  end if;

  update support_requests set urgency = p_urgency, updated_at = now() where id = p_request;
  perform log_event(p_request, 'Urgency set to ' || initcap(p_urgency::text), p_reason);
end
$$;

create function reassign_request(p_request uuid, p_category support_category, p_reason text)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not is_staff() or not can_view_request(p_request) then
    raise exception 'Request not found';
  end if;
  if coalesce(trim(p_reason), '') = '' then
    raise exception 'A reason is required';
  end if;

  perform log_event(p_request, 'Reassigned', p_reason);

  update support_requests set
    category = p_category,
    department_id = (select id from departments where category = p_category),
    assigned_staff_id = null,
    accepted_at = null,
    status = 'assigned',
    updated_at = now()
  where id = p_request;
end
$$;

create function send_message(p_request uuid, p_body text, p_internal boolean default false)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not can_view_request(p_request) or (p_internal and not is_staff()) then
    raise exception 'Request not found';
  end if;

  insert into request_messages (request_id, author_id, body, is_internal)
  values (p_request, auth.uid(), trim(p_body), p_internal);

  if not p_internal then
    perform log_event(p_request, 'New message');
  end if;
end
$$;

-- Closes requests that stayed resolved for 7 days without a reply.
create function close_stale_requests() returns int
language plpgsql security definer set search_path = public
as $$
declare
  v_count int;
begin
  update support_requests
  set status = 'closed', closed_reason = 'auto_closed', closed_at = now(), updated_at = now()
  where status = 'resolved' and resolved_at < now() - interval '7 days';
  get diagnostics v_count = row_count;
  return v_count;
end
$$;

-- Numbers for the staff Overview. Staff see their department, coordinators see everything.
create function request_stats() returns json
language sql stable security definer set search_path = public
as $$
  with scoped as (
    select r.*, c.ai_source
    from support_requests r join support_cases c on c.id = r.case_id
    where is_staff()
      and (my_role() in ('coordinator', 'admin') or r.department_id = my_department())
  )
  select json_build_object(
    'open', count(*) filter (where status <> 'closed'),
    'urgent', count(*) filter (where urgency = 'urgent' and status not in ('resolved', 'closed')),
    'overdue', count(*) filter (where status in ('submitted', 'assigned') and due_at < now()),
    'resolved', count(*) filter (where status in ('resolved', 'closed')),
    'avg_accept_hours', round(avg(extract(epoch from accepted_at - created_at) / 3600)::numeric, 1),
    'reassigned', (select count(distinct a.request_id) from request_activity a
                   where a.action = 'Reassigned' and a.request_id in (select id from scoped)),
    'total', count(*),
    'by_category', (select coalesce(json_object_agg(category, n), '{}')
                    from (select category, count(*) n from scoped group by category) x)
  )
  from scoped
$$;

-- Staff read requests through this view. When a case includes well-being,
-- other departments see the approved summary but never the original text.
create view staff_request_view with (security_barrier) as
select
  r.*,
  c.summary,
  c.categories,
  c.safety_flag,
  c.needs_review,
  c.preferred_contact,
  c.ai_source,
  c.ai_confidence,
  c.student_override,
  case when 'wellbeing' = any (c.categories)
            and d.category <> 'wellbeing'
            and my_role() <> 'coordinator'
       then null else c.original_text end as original_text,
  s.full_name as student_name,
  s.email as student_email,
  s.course as student_course,
  d.name as department_name,
  st.full_name as staff_name
from support_requests r
join support_cases c on c.id = r.case_id
join departments d on d.id = r.department_id
join profiles s on s.id = c.student_id
left join profiles st on st.id = r.assigned_staff_id
where is_staff() and can_view_request(r.id);

-- Row Level Security

alter table departments enable row level security;
alter table profiles enable row level security;
alter table support_cases enable row level security;
alter table support_requests enable row level security;
alter table request_messages enable row level security;
alter table request_activity enable row level security;
alter table notifications enable row level security;
alter table request_feedback enable row level security;
alter table resources enable row level security;

create policy "Anyone signed in can read departments" on departments
  for select to authenticated using (true);

create policy "Anyone signed in can read resources" on resources
  for select to authenticated using (true);

create policy "Students see themselves, everyone sees staff" on profiles
  for select to authenticated using (id = auth.uid() or role <> 'student' or is_staff());

create policy "Students see their own cases" on support_cases
  for select to authenticated using (student_id = auth.uid());

create policy "Visible requests" on support_requests
  for select to authenticated using (can_view_request(id));

create policy "Visible messages" on request_messages
  for select to authenticated using (can_view_request(request_id) and (not is_internal or is_staff()));

create policy "Visible activity" on request_activity
  for select to authenticated using (can_view_request(request_id));

create policy "Own notifications" on notifications
  for select to authenticated using (user_id = auth.uid());

create policy "Mark own notifications read" on notifications
  for update to authenticated using (user_id = auth.uid());

create policy "Visible feedback" on request_feedback
  for select to authenticated using (can_view_request(request_id));

create policy "Students rate their closed requests" on request_feedback
  for insert to authenticated with check (
    exists (
      select 1 from support_requests r join support_cases c on c.id = r.case_id
      where r.id = request_id and r.status = 'closed' and c.student_id = auth.uid()
    )
  );

grant usage on schema public to authenticated, service_role;
grant all on all tables in schema public to service_role;
grant select on all tables in schema public to authenticated;
grant update (read_at) on notifications to authenticated;
grant insert on request_feedback to authenticated;
grant execute on all functions in schema public to authenticated;
revoke all on staff_request_view from anon;

alter publication supabase_realtime add table support_requests, request_messages, notifications;

-- Reference data

insert into departments (name, category, description, location, hours) values
  ('Academic Advisor', 'academic', 'Course load, grades, attendance and exam concerns.', 'Block A, Room 104', 'Mon to Fri, 9:00 to 17:00'),
  ('Counselling Team', 'wellbeing', 'Confidential support for stress, mood and personal difficulties.', 'Wellness Centre, Ground Floor', 'Mon to Sat, 9:00 to 18:00'),
  ('Financial Aid', 'financial', 'Fee plans, scholarships and emergency financial help.', 'Admin Block, Room 12', 'Mon to Fri, 10:00 to 16:00'),
  ('Student Support Team', 'personal_safety', 'Personal, hostel and safety concerns.', 'Student Centre, First Floor', 'Every day, 8:00 to 22:00'),
  ('IT Support', 'technical', 'Portal access, Wi-Fi, email and campus software.', 'Library, Ground Floor', 'Mon to Sat, 8:30 to 20:00'),
  ('Student Support Desk', 'other', 'Reviews requests that need a person to decide where they go.', 'Student Centre, Reception', 'Mon to Fri, 9:00 to 17:00');

insert into resources (category, title, summary) values
  ('academic', 'Planning for exam week', 'Break revision into short daily blocks and list topics by weight in the syllabus.'),
  ('academic', 'Attendance shortfall', 'Talk to your advisor early. Medical or family reasons can often be recorded.'),
  ('wellbeing', 'When stress builds up', 'Short walks, regular sleep and talking to someone you trust help more than you expect.'),
  ('wellbeing', 'What counselling is like', 'Sessions are private and there is no wrong reason to book one.'),
  ('financial', 'Fee instalment plans', 'Most fees can be split into parts. Ask before the due date to avoid late charges.'),
  ('financial', 'Scholarships open now', 'Merit and need-based scholarships open twice a year. Keep income papers ready.'),
  ('personal_safety', 'Hostel concerns', 'Room changes, roommate issues and maintenance go through the Student Support Team.'),
  ('personal_safety', 'Feeling unsafe on campus', 'Campus security is available all day. Save their number on your phone.'),
  ('technical', 'Cannot log in to the portal', 'Reset your password from the login page first. If it stays locked, raise a request.'),
  ('technical', 'Campus Wi-Fi setup', 'Use your university email and portal password. Forget and rejoin the network if it fails.');
