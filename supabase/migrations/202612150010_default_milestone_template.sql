create or replace function public.seed_default_milestones(p_project_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if not public.is_manager(p_project_id) then
    raise exception 'Only the Manager can seed milestones';
  end if;

  select count(*)
  into v_count
  from public.milestones
  where project_id = p_project_id;

  if v_count > 0 then
    return v_count;
  end if;

  insert into public.milestones (
    project_id,
    title_en,
    title_bn,
    description_en,
    description_bn,
    weight,
    status,
    is_published,
    created_by
  )
  select
    p_project_id,
    template.title_en,
    template.title_bn,
    template.description_en,
    template.description_bn,
    template.weight,
    'not_started',
    false,
    auth.uid()
  from (
    values
      ('Land Search', 'জমি অনুসন্ধান', 'Search and shortlist suitable land.', 'উপযুক্ত জমি অনুসন্ধান ও যাচাই।', 2),
      ('Land Purchase', 'জমি ক্রয়', 'Purchase and transfer the selected land.', 'নির্বাচিত জমি ক্রয় ও হস্তান্তর।', 3),
      ('Land Registration', 'জমি নিবন্ধন', 'Complete land registration and legal documentation.', 'জমির নিবন্ধন ও আইনি প্রক্রিয়া সম্পন্ন।', 3),
      ('Architectural Design', 'স্থাপত্য নকশা', 'Prepare architectural plans and drawings.', 'স্থাপত্য পরিকল্পনা ও নকশা প্রস্তুত।', 3),
      ('Plan Approval', 'নকশা অনুমোদন', 'Submit and obtain required construction-plan approvals.', 'নির্মাণ নকশা জমা ও অনুমোদন গ্রহণ।', 3),
      ('Soil Testing', 'মাটি পরীক্ষা', 'Complete soil investigation and testing.', 'মাটি অনুসন্ধান ও পরীক্ষা সম্পন্ন।', 2),
      ('Foundation and Piling', 'ভিত্তি ও পাইলিং', 'Complete piling and foundation work.', 'পাইলিং ও ভিত্তি নির্মাণ সম্পন্ন।', 5),
      ('Structure Construction', 'স্ট্রাকচার নির্মাণ', 'Complete structural construction stages.', 'স্ট্রাকচার নির্মাণ ধাপ সম্পন্ন।', 8),
      ('Brickwork', 'ইটের কাজ', 'Complete masonry and brickwork.', 'মasonry ও ইটের কাজ সম্পন্ন।', 5),
      ('Roofing', 'রুফিং', 'Complete slab and roofing work.', 'স্ল্যাব ও ছাদের কাজ সম্পন্ন।', 4),
      ('Electrical Installation', 'বিদ্যুৎ সংস্থান', 'Complete electrical installation and inspection.', 'বিদ্যুৎ সংস্থান ও পরিদর্শন সম্পন্ন।', 3),
      ('Plumbing', 'প্লাম্বিং', 'Complete plumbing and drainage installation.', 'প্লাম্বিং ও ড্রেনেজ সংস্থান সম্পন্ন।', 3),
      ('Interior Finishing', 'ইনটেরিয়র ফিনিশিং', 'Complete internal finishing works.', 'ভেতরের ফিনিশিং কাজ সম্পন্ন।', 5),
      ('Exterior Finishing', 'বাহ্যিক ফিনিশিং', 'Complete external finishing and landscaping.', 'বাহ্যিক ফিনিশিং ও ল্যান্ডস্কেপিং সম্পন্ন।', 3),
      ('Handover', 'হস্তান্তর', 'Final inspection and project handover.', 'চূড়ান্ত পরিদর্শন ও প্রকল্প হস্তান্তর।', 2)
  ) as template(title_en, title_bn, description_en, description_bn, weight);

  return (
    select count(*)
    from public.milestones
    where project_id = p_project_id
  );
end;
$$;

revoke all on function public.seed_default_milestones(uuid) from public;
grant execute on function public.seed_default_milestones(uuid) to authenticated;
