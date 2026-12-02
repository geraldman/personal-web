-- Point all seeded CMS image/logo references to the portfolio-media Supabase Storage bucket.

update public.site_profile
set portrait_url = 'https://nislwsftpilrqilcvcie.supabase.co/storage/v1/object/public/portfolio-media/profile/portrait-gerald.webp'
where id = 'main';

update public.skills
set icon_ref = 'https://nislwsftpilrqilcvcie.supabase.co/storage/v1/object/public/portfolio-media/skills/midtrans.webp'
where key = 'midtrans';

update public.skills
set icon_ref = 'https://nislwsftpilrqilcvcie.supabase.co/storage/v1/object/public/portfolio-media/skills/psycopg.webp'
where key = 'psycopg';

update public.skills
set icon_ref = 'https://nislwsftpilrqilcvcie.supabase.co/storage/v1/object/public/portfolio-media/skills/python-telegram-bot.svg'
where key = 'python-telegram-bot';

update public.skills
set icon_ref = 'https://nislwsftpilrqilcvcie.supabase.co/storage/v1/object/public/portfolio-media/skills/redpanda.svg'
where key = 'redpanda';

update public.certificates
set preview_image = 'https://nislwsftpilrqilcvcie.supabase.co/storage/v1/object/public/portfolio-media/certificates/cert-slot-1.webp'
where id = 'cert-slot-1';

update public.certificates
set preview_image = 'https://nislwsftpilrqilcvcie.supabase.co/storage/v1/object/public/portfolio-media/certificates/cert-slot-2.webp'
where id = 'cert-slot-2';

update public.projects
set preview_image = 'https://nislwsftpilrqilcvcie.supabase.co/storage/v1/object/public/portfolio-media/projects/ctf-lab-notes/cover.webp'
where id = 'ctf-lab-notes';

update public.projects
set preview_images = array[
  'https://nislwsftpilrqilcvcie.supabase.co/storage/v1/object/public/portfolio-media/projects/whispxr/whispxr1.webp',
  'https://nislwsftpilrqilcvcie.supabase.co/storage/v1/object/public/portfolio-media/projects/whispxr/whispxr2.webp',
  'https://nislwsftpilrqilcvcie.supabase.co/storage/v1/object/public/portfolio-media/projects/whispxr/whispxr3.webp',
  'https://nislwsftpilrqilcvcie.supabase.co/storage/v1/object/public/portfolio-media/projects/whispxr/whispxr4.webp'
]
where id = 'whispxr';

update public.projects
set preview_images = array[
  'https://nislwsftpilrqilcvcie.supabase.co/storage/v1/object/public/portfolio-media/projects/assetra/assetra1.webp',
  'https://nislwsftpilrqilcvcie.supabase.co/storage/v1/object/public/portfolio-media/projects/assetra/assetra2.webp',
  'https://nislwsftpilrqilcvcie.supabase.co/storage/v1/object/public/portfolio-media/projects/assetra/assetra3.webp'
]
where id = 'assetra';

update public.projects
set preview_images = array[
  'https://nislwsftpilrqilcvcie.supabase.co/storage/v1/object/public/portfolio-media/projects/panen-pas/panen-pas-cover.webp',
  'https://nislwsftpilrqilcvcie.supabase.co/storage/v1/object/public/portfolio-media/projects/panen-pas/panen-pas-web.webp'
]
where id = 'panen-pas';

update public.projects
set preview_images = array[
  'https://nislwsftpilrqilcvcie.supabase.co/storage/v1/object/public/portfolio-media/projects/bebas-qc/bebasqc1.webp',
  'https://nislwsftpilrqilcvcie.supabase.co/storage/v1/object/public/portfolio-media/projects/bebas-qc/bebasqc2.webp',
  'https://nislwsftpilrqilcvcie.supabase.co/storage/v1/object/public/portfolio-media/projects/bebas-qc/bebasqc3.webp',
  'https://nislwsftpilrqilcvcie.supabase.co/storage/v1/object/public/portfolio-media/projects/bebas-qc/bebasqc4.webp'
]
where id = 'bebas-qc';
