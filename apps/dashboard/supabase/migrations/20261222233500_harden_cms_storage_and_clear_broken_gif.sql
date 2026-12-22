-- Harden portfolio-media Storage bucket limits and allowed MIME types,
-- and clear the broken seeded preview_gif reference on the assetra project.

update storage.buckets
set
  file_size_limit = 52428800,
  allowed_mime_types = array[
    'image/webp',
    'image/png',
    'image/jpeg',
    'image/bmp',
    'image/gif',
    'image/svg+xml',
    'video/mp4',
    'video/webm',
    'application/pdf'
  ]
where id = 'portfolio-media';

update public.projects
set preview_gif = null
where id = 'assetra'
  and preview_gif = '/assets/images/threat-hunt-dashboard-preview.gif';
