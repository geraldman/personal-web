-- Task 1: Seed live portfolio content from apps/web with is_published = true.

insert into public.site_profile (
  id,
  owner_name,
  hero_headline,
  hero_subtitle,
  hero_bio,
  hero_status_messages,
  cv_url,
  home_about_title,
  home_about_paragraphs,
  detailed_about_title,
  detailed_about_paragraphs,
  portrait_url,
  static_stats,
  security_values,
  contact_availability_text,
  contact_focus_text
)
values (
  'main',
  'Gerald',
  'Hi, I''m Gerald',
  'Security-focused Informatics Student & Full-Stack Engineer.',
  'Full-stack engineer and Google Student Ambassador focused on defensive security. I design resilient, high-performance systems while specializing in AI-driven compliance tool and secure messaging protocols.',
  array[
    'Available for new opportunities',
    'Currently building Assetra'
  ],
  '/assets/cv/GeraldManurung.pdf',
  'Engineer first. Security always.',
  array[
    'My approach is simple: ship value quickly, but never at the expense of trust. I like hard problems where architecture, usability, and security all compete for space.',
    'I combine product-minded development with defensive security engineering to design systems that are fast, maintainable, and hard to exploit.'
  ],
  'About Gerald',
  array[
    'Hi, I am Gerald. I am an Informatics student at President University and a Google Student Ambassador dedicated to engineering full-stack applications that are resilient by design. I approach system architecture through the lens of adversarial thinking, ensuring that every feature I ship is not just functional, but hardened against exploitation.',
    'Whether I am building AI-driven compliance platforms or secure messaging protocols, my focus remains on bridging the gap between rapid product development and rigorous security standards. Beyond the code, I thrive on solving complex problems where performance, scalability, and security intersect.',
    'My experience in many events has taught me how to lead cross-functional teams and manage technical debt in high-pressure environments. I am committed to building production-ready systems that users can trust, leveraging a modern stack and a security-first mindset to deliver software that stays up and stays secure.'
  ],
  '/assets/gerald.webp',
  '{"projects_label":"7+","years_count":2,"uptime_label":"99%"}'::jsonb,
  array[
    'Cryptography',
    'Web Security Best Practices',
    'Cybersecurity Compliance Framework'
  ],
  'available · replies ~24h',
  'currently building Assetra'
)
on conflict (id) do update set
  owner_name = excluded.owner_name,
  hero_headline = excluded.hero_headline,
  hero_subtitle = excluded.hero_subtitle,
  hero_bio = excluded.hero_bio,
  hero_status_messages = excluded.hero_status_messages,
  cv_url = excluded.cv_url,
  home_about_title = excluded.home_about_title,
  home_about_paragraphs = excluded.home_about_paragraphs,
  detailed_about_title = excluded.detailed_about_title,
  detailed_about_paragraphs = excluded.detailed_about_paragraphs,
  portrait_url = excluded.portrait_url,
  static_stats = excluded.static_stats,
  security_values = excluded.security_values,
  contact_availability_text = excluded.contact_availability_text,
  contact_focus_text = excluded.contact_focus_text;

-- Social links (idempotent by href)
insert into public.social_links (label, href, description, icon_kind, icon_ref, sort_order, is_published)
select v.label, v.href, v.description, v.icon_kind, v.icon_ref, v.sort_order, true
from (
  values
    ('GitHub', 'https://github.com/geraldman', 'Code & open-source work', 'builtin', 'github', 1),
    ('LinkedIn', 'https://www.linkedin.com/in/gerald-dj-manurung', 'Professional network', 'builtin', 'linkedin', 2),
    ('Email', 'mailto:g3rald.dj@gmail.com', 'Fastest for project inquiries', 'builtin', 'mail', 3)
) as v(label, href, description, icon_kind, icon_ref, sort_order)
where not exists (
  select 1 from public.social_links s where s.href = v.href
);

-- Skills & tech logos (30 marquee items + stack-only keys)
insert into public.skills (key, label, icon_kind, icon_ref, color, show_in_marquee, sort_order, is_published)
values
  ('html', 'HTML', 'builtin', 'SiHtml5', 'var(--brand-html)', true, 1, true),
  ('css', 'CSS', 'builtin', 'SiCss', 'var(--brand-css)', true, 2, true),
  ('javascript', 'Javascript', 'builtin', 'SiJavascript', 'var(--brand-javascript)', true, 3, true),
  ('cplusplus', 'C++', 'builtin', 'SiCplusplus', 'var(--brand-cplusplus)', true, 4, true),
  ('python', 'Python', 'builtin', 'SiPython', 'var(--brand-python)', true, 5, true),
  ('typescript', 'TypeScript', 'builtin', 'SiTypescript', 'var(--brand-typescript)', true, 6, true),
  ('bash', 'Bash', 'builtin', 'SiGnubash', 'var(--brand-bash)', true, 7, true),
  ('java', 'Java', 'builtin', 'FaJava', 'var(--brand-java)', true, 8, true),
  ('php', 'PHP', 'builtin', 'SiPhp', 'var(--brand-php)', true, 9, true),
  ('sql', 'SQL', 'builtin', 'FiDatabase', 'var(--color-accent)', true, 10, true),
  ('react', 'React', 'builtin', 'SiReact', 'var(--brand-react)', true, 11, true),
  ('nextjs', 'Next.js', 'builtin', 'SiNextdotjs', 'var(--brand-nextjs)', true, 12, true),
  ('node', 'Node.js', 'builtin', 'SiNodedotjs', 'var(--brand-nodejs)', true, 13, true),
  ('express', 'Express.js', 'builtin', 'SiExpress', 'var(--brand-express)', true, 14, true),
  ('laravel', 'Laravel', 'builtin', 'SiLaravel', 'var(--brand-laravel)', true, 15, true),
  ('tailwindcss', 'Tailwind CSS', 'builtin', 'SiTailwindcss', 'var(--brand-tailwindcss)', true, 16, true),
  ('wireshark', 'Wireshark', 'builtin', 'SiWireshark', 'var(--brand-wireshark)', true, 17, true),
  ('wazuh', 'Wazuh', 'badge', 'WZ', 'var(--color-accent)', true, 18, true),
  ('burpsuite', 'Burp Suite', 'builtin', 'SiBurpsuite', 'var(--brand-burpsuite)', true, 19, true),
  ('git', 'Git', 'builtin', 'SiGit', 'var(--brand-git)', true, 20, true),
  ('docker', 'Docker', 'builtin', 'SiDocker', 'var(--brand-docker)', true, 21, true),
  ('n8n', 'n8n', 'builtin', 'SiN8N', 'var(--brand-n8n)', true, 22, true),
  ('vite', 'Vite', 'builtin', 'SiVite', 'var(--brand-vite)', true, 23, true),
  ('go', 'Go', 'builtin', 'SiGo', 'var(--brand-go)', true, 24, true),
  ('nginx', 'Nginx', 'builtin', 'SiNginx', 'var(--brand-nginx)', true, 25, true),
  ('hivemq', 'HiveMQTT', 'builtin', 'SiHivemq', 'var(--brand-hivemq)', true, 26, true),
  ('supabase', 'Supabase', 'builtin', 'SiSupabase', 'var(--brand-supabase)', true, 27, true),
  ('mysql', 'MySQL', 'builtin', 'SiMysql', 'var(--brand-mysql)', true, 28, true),
  ('postgresql', 'PostgreSQL', 'builtin', 'SiPostgresql', 'var(--brand-postgresql)', true, 29, true),
  ('redis', 'Redis', 'builtin', 'SiRedis', 'var(--brand-redis)', true, 30, true),
  -- Stack-only skills used by seeded projects (not in marquee by default)
  ('firebase', 'Firebase', 'builtin', 'SiFirebase', 'var(--brand-firebase)', false, 31, true),
  ('vercel', 'Vercel', 'builtin', 'SiVercel', 'var(--brand-vercel)', false, 32, true),
  ('googlecloud', 'Google Cloud', 'builtin', 'SiGooglecloud', 'var(--brand-googlecloud)', false, 33, true),
  ('opensearch', 'OpenSearch', 'builtin', 'SiOpensearch', 'var(--brand-opensearch)', false, 34, true),
  ('redpanda', 'Redpanda', 'uploaded', '/assets/icons/redpanda.svg', 'var(--brand-redpanda)', false, 35, true),
  ('r2', 'Cloudflare R2', 'builtin', 'SiCloudflare', 'var(--brand-cloudflare)', false, 36, true),
  ('midtrans', 'Midtrans', 'uploaded', '/assets/icons/midtrans.png', '#0BADDC', false, 37, true),
  ('psycopg', 'psycopg', 'uploaded', '/assets/icons/psycopg.png', '#336791', false, 38, true),
  ('python-telegram-bot', 'python-telegram-bot', 'uploaded', '/assets/icons/python-telegram-bot.svg', '#26A5E4', false, 39, true),
  ('markdown', 'Markdown', 'builtin', 'SiMarkdown', 'var(--brand-markdown)', false, 40, true),
  ('linux', 'Linux', 'builtin', 'SiLinux', 'var(--brand-linux)', false, 41, true),
  ('elastic', 'Elastic', 'builtin', 'SiElastic', 'var(--brand-elastic)', false, 42, true),
  ('docker-compose', 'Docker Compose', 'builtin', 'SiDocker', 'var(--brand-docker)', false, 43, true)
on conflict (key) do update set
  label = excluded.label,
  icon_kind = excluded.icon_kind,
  icon_ref = excluded.icon_ref,
  color = excluded.color,
  show_in_marquee = excluded.show_in_marquee,
  sort_order = excluded.sort_order,
  is_published = excluded.is_published;

-- Projects (7 active projects; top-3 featured unambiguously on assetra, panen-pas, bebas-qc)
insert into public.projects (
  id, title, description, category, status,
  preview_image, preview_images, preview_gif, preview_video,
  featured, featured_order, github_url, live_url, writeup_url, devpost_url,
  sort_order, is_published
)
values
  (
    'whispxr',
    'WHISPXR',
    E'WHISXPR is a security-focused, real-time messaging application built on a modern Next.js and Firebase stack, optimized for serverless deployment on Vercel. By leveraging Cloud Firestore''s onSnapshot for streaming and Next.js Server Actions for backend logic, the app maintains a highly responsive, real-time user experience without the need for traditional, long-lived WebSocket servers. \n    \n    The platform prioritizes privacy through Public and Private Key cryptography scheme (using Web Crypto API) and IndexedDB for local key management, implementing a unique ephemeral chat model where sessions expire after 10 minutes of inactivity. This expiration triggers a complete reset of the chat environment, rotating session keys to provide robust forward secrecy and ensuring that every conversation remains transient and secure.',
    'security',
    'live',
    null,
    array['/images/whispxr/whispxr1.png','/images/whispxr/whispxr2.png','/images/whispxr/whispxr3.png','/images/whispxr/whispxr4.png'],
    null,
    null,
    false,
    null,
    'https://github.com/geraldman/whispxr',
    'https://whispxr.vercel.app',
    null,
    null,
    1,
    true
  ),
  (
    'assetra',
    'Assetra',
    E'Assetra (formerly CyberRisk) is an AI-powered cybersecurity governance and auditing platform designed to unify web security audits and business risk assessments into a single, high-performance dashboard. Built on a modern Next.js and Supabase stack, the platform leverages real-time AI-driven intelligence to provide continuous risk scoring and URL integrity monitoring, effectively bridging the gap between technical vulnerabilities and executive-level decision-making. \n\n    Specifically engineered to align with the NIST Cybersecurity Framework (CSF) 2.0, Assetra automates the translation of complex compliance data into intuitive UI visualizations, allowing organizations to govern, identify, and protect their infrastructure against evolving digital threats with actionable, LLM-driven insights.',
    'security',
    'in-progress',
    null,
    array['/images/assetra/assetra1.png','/images/assetra/assetra2.png','/images/assetra/assetra3.png'],
    '/assets/images/threat-hunt-dashboard-preview.gif',
    null,
    true,
    1,
    'https://github.com/richObhasaa/CyberRIsk',
    null,
    null,
    null,
    2,
    true
  ),
  (
    'ctf-lab-notes',
    'CTF Lab Notes',
    'Curated writeups for web, crypto, and binary exploitation tracks with defense counterpoints.',
    'ctf',
    'live',
    '/images/writeup-cover.png',
    '{}',
    null,
    null,
    false,
    null,
    null,
    null,
    '/blog',
    null,
    3,
    true
  ),
  (
    'panen-pas',
    'Panen Pas',
    E'🏆 3rd Place — Agriculture & Food Systems, Garuda Hacks 7.0 (Universitas Multimedia Nusantara)\n\nPanen Pas is a Telegram bot, Agria, that tells Indonesian chili farmers exactly when to sell their harvest — catching local oversupply before it crashes prices, in a way that provincial price data alone can''t see.\n\nThe problem: Existing agritech tools (PIHPS, TaniHub, MyAgri, etc.) all answer "what is the price?" at a provincial level. But oversupply is a local phenomenon — when several farmers in the same district harvest the same crop within days of each other, the local market floods and prices crash locally, even while the provincial average still looks fine. A farmer checking a price app sees "stable" and sells on their normal schedule, right into the glut.\n\nThe insight: Agria combines two signals — real price-trend data (sourced from Bank Indonesia''s PIHPS) and a local harvest-cluster detector (how many nearby farmers are harvesting the same crop within a ±2-day window) — through a deterministic rule engine to produce one of three plain recommendations: SELL NOW, HOLD, or WAIT. The signature case is flat price + local glut → SELL NOW — the exact scenario a plain price ticker gets wrong, because it market with whattheir neighbors are doing right now.\n\nWhy chili: Cabai Rawit Merah (red bird''s-eye chili) has a coefficient of variation of 32-37.5% (Bank Indonesia''s own "High Volatility" label) and a shelf life of ~5 days — making it the crop where mistiming a sale is most costly. The approach is grounded in World Bank research ("Coordinate or Perish: Can Cell\nPhones Help Farmewhich foundphone-based harvest-timing coordination measurably raises perishable-crop farmer income.\n\nHow it works end to end: A farmer chats with Agria on Telegram — crop, district, days to harvest, quantity, phone — and gets    back a recommenda the real priceand the reason (e.g., "5 petani panen cabai rawit merah di Garut dalam waktu berdekatan"). On a SELL recommendation, Agria automatically creates a match offer to an anchor buyer, who can accept/decline individual offers or bulk-buy across multiple farmers via an earliest-harvest-first fill algorithm (/panen).\n\nArchitecture: A clean separation between a thin Telegram adapter (conversation flow, message formatting) and a channel-agnostic core (rule engineyer matching) — so the same logic could move to WhatsApp (the real deployment    target, given ~90 a rewrite. Builtwith Python, python-telegram-bot, PostgreSQL/Supabase, Docker Compose, and 54 unit tests covering the engine independent of any bot.',
    'web-development',
    'archived',
    null,
    array['/images/panen-pas/panen-pas-cover.jpeg','/images/panen-pas/panen-pas-web.png'],
    null,
    null,
    true,
    2,
    'https://github.com/geraldman/panen-pas',
    'https://panen-pas.vercel.app',
    null,
    'https://devpost.com/software/panen-pas',
    4,
    true
  ),
  (
    'bebas-qc',
    'Bebas QC',
    E'Bebas QC is an AI-driven quality control solution designed to replace slow, manual inspections in high-speed manufacturing environments, such as those at Reckitt Benckiser. It is used as a prototype for submission at AI Open Innovation Challenge 2026. The deployment runs on Google Cloud.\n\nBy utilizing  computer vision and real-time sensor data, the system monitors production lines to detect physical defects like dents or misaligned labels within milliseconds. Unlike standard cameras, it functions as a "factory brain" that performs Root Cause Analysis (RCA), cross-referencing anomalies with machine vibrations or temperatures to diagnose exactly why a failure occurred and recommending immediate corrective actions.\n\nThe system streamlines industrial workflows by delivering high-severity alerts directly to operators via Telegram or WhatsApp, ensuring that issues are addressed before they escalate into costly downtime. Beyond immediate fixes, Bebas QC leverages historical data for predictive maintenance, identifying long-term patterns to prevent defects before they happen. By catching errors in seconds rather than hours, the platform helps manufacturers protect their bottom line and potentially saving millions in revenue typically lost to unplanned downtime and product waste.\n\nThis prototype features a centralized digital dashboard that provides real-time visibility into production line performance and anomaly detection. To demonstrate the system''s capabilities, an IoT simulator injects high-fidelity fabricated data into the environment via an MQTT broker, simulating live industrial activity and stress-testing the detection algorithms.\n\nWhen the system identifies a performance deviation or defect, it triggers an automated response sequence. Using n8n for seamless workflow orchestration, the system instantaneously pushes critical alerts to Telegram or WhatsApp. This ensures that the right personnel receive actionable intelligence the moment an anomaly is detected, bridging the gap between data perception and manual intervention.',
    'web-development',
    'archived',
    null,
    array['/images/bebasqc/bebasqc1.png','/images/bebasqc/bebasqc2.png','/images/bebasqc/bebasqc3.png','/images/bebasqc/bebasqc4.png'],
    null,
    null,
    true,
    3,
    'https://github.com/geraldman/bebas-qc',
    'https://bebasqc.geraldmanurung.site',
    null,
    null,
    5,
    true
  ),
  (
    'crowdflow',
    'CrowdFlow',
    E'CrowdFlow is a full-stack event ticketing and venue-management platform built as a team project: a Go REST API, a Next.js web app, and an Nginx reverse-proxy gateway running together as a Dockerized monorepo.\n\nIt covers the full organizer-to-attendee lifecycle: event creation and publishing gates, a custom seat-map venue editor with per-seat tiering, checkout backed by a live seat-hold timer, and Midtrans payment integration. Platform-side, it runs RBAC across organizer/auditor/admin/super-admin roles, an auditor-verified KYC document gate before events can be submitted, JWT auth with refresh tokens plus Google OAuth, and a payout pipeline built on real order data instead of mocked figures.\n\nThe backend evolved through 30+ numbered Postgres migrations as features landed — seat tiering replaced an earlier section-based model, ticket vaults and document gates arrived mid-flight — with every route tracked in a synced swagger spec and cut over to a versioned /api/v1 surface. Storage is split across public and private S3-compatible buckets for KYC documents and event assets, with a MinIO-to-R2 swap that''s purely environment-driven, and Redis backs both auth sessions and seat-hold locks during checkout.\n\nA recurring thread through the build was closing gaps a live ticketing platform can''t ship with: a mixed-tier seat-selection bug that let buyers manipulate prices across tiers, payout totals that were structurally zero because ticket sales were never written back to the row revenue read from, and a Midtrans sandbox/production key mismatch fixed by deriving the environment from the key''s own prefix instead of a hardcoded flag.\n\nMy contribution centered on the auditor and admin consoles, RBAC and delegation flows, the venue and seat-tiering system, and a series of security and data-integrity audits across the buy flow and payouts pipeline.',
    'web-development',
    'in-progress',
    null,
    '{}',
    null,
    null,
    false,
    null,
    'https://github.com/magar-pu/CrowdFlow',
    null,
    null,
    null,
    6,
    true
  ),
  (
    'project-guardian',
    'Project GUARDIAN',
    E'Project GUARDIAN is a self-contained SOC/SIEM system built for a President University Cyber Security Bootcamp course, simulating a security-observability retrofit for a fictional FinTech processing 5M+ transactions/day with no existing security monitoring.\n\nA synthetic API generates realistic, attack-laced traffic that flows async and out-of-band through a capture agent into Redpanda (Kafka-API compatible), gets normalized and enriched by Vector, and lands in OpenSearch behind a single-pane SIEM dashboard — the full mandatory pipeline from the assignment brief, reproducible end to end with one docker-compose up.\n\nOn top of that sits the GUARDIAN detection triad: ARGUS (per-entity z-scores plus Isolation Forest / k-NN for transaction-rate and payload anomalies), SENTINEL (Drain3 template mining and windowed XGBoost for malicious log content), and CASSANDRA (per-entity CUSUM control charts for low-and-slow exfiltration). A fusion service folds all three into one decayed threat state with corroboration boosting and Slack/Discord alerting, surfaced live on a Next.js "Guardian Pulse" HUD with per-model heartbeats and one-click incident PDF snapshots.\n\nTwo of the three models needed a rethink beyond their original spec. SENTINEL moved from classifying raw log lines to template-mining plus windowed features, since a single line rarely carries enough context to tell one failed login from fifty in ten seconds. CASSANDRA moved from per-call reconstruction error to aggregated daily feature vectors with CUSUM as the primary detector, since low-and-slow exfiltration is only abnormal in aggregate over days, not per request. Both were then validated against real external ground truth — the AIT Log Data Set v2.0 for SENTINEL, the CERT Insider Threat dataset for CASSANDRA — rather than only the self-labeled synthetic traffic they trained on.\n\nTwo deliberate stack deviations kept the build feasible on a laptop under a one-week-per-checkpoint schedule: Redpanda in place of Kafka for its single-binary footprint, and a lightweight capture agent in place of true kernel-level eBPF mirroring, deferred to a Linux VPS deployment where it''s a better fit than a fragile Docker Desktop workaround. Built roughly two and a half weeks ahead of schedule, the project added an 8-scenario offline validation harness and a load test toward the brief''s 5M-events/day scalability target.',
    'security',
    'in-progress',
    null,
    '{}',
    null,
    null,
    false,
    null,
    'https://github.com/geraldman/project-guardian',
    null,
    null,
    null,
    7,
    true
  )
on conflict (id) do update set
  title = excluded.title,
  description = excluded.description,
  category = excluded.category,
  status = excluded.status,
  preview_image = excluded.preview_image,
  preview_images = excluded.preview_images,
  preview_gif = excluded.preview_gif,
  preview_video = excluded.preview_video,
  featured = excluded.featured,
  featured_order = excluded.featured_order,
  github_url = excluded.github_url,
  live_url = excluded.live_url,
  writeup_url = excluded.writeup_url,
  devpost_url = excluded.devpost_url,
  sort_order = excluded.sort_order,
  is_published = excluded.is_published;

-- Project <-> Skill join rows
insert into public.project_skills (project_id, skill_key, sort_order)
values
  ('whispxr', 'react', 1),
  ('whispxr', 'typescript', 2),
  ('whispxr', 'nextjs', 3),
  ('whispxr', 'firebase', 4),
  ('whispxr', 'vercel', 5),
  ('whispxr', 'tailwindcss', 6),

  ('assetra', 'react', 1),
  ('assetra', 'tailwindcss', 2),
  ('assetra', 'node', 3),
  ('assetra', 'express', 4),
  ('assetra', 'supabase', 5),
  ('assetra', 'nextjs', 6),

  ('ctf-lab-notes', 'markdown', 1),
  ('ctf-lab-notes', 'python', 2),
  ('ctf-lab-notes', 'linux', 3),

  ('panen-pas', 'python', 1),
  ('panen-pas', 'python-telegram-bot', 2),
  ('panen-pas', 'postgresql', 3),
  ('panen-pas', 'supabase', 4),
  ('panen-pas', 'psycopg', 5),
  ('panen-pas', 'docker', 6),
  ('panen-pas', 'docker-compose', 7),
  ('panen-pas', 'nginx', 8),
  ('panen-pas', 'vite', 9),
  ('panen-pas', 'react', 10),
  ('panen-pas', 'tailwindcss', 11),
  ('panen-pas', 'typescript', 12),

  ('bebas-qc', 'go', 1),
  ('bebas-qc', 'redis', 2),
  ('bebas-qc', 'vite', 3),
  ('bebas-qc', 'postgresql', 4),
  ('bebas-qc', 'googlecloud', 5),
  ('bebas-qc', 'docker', 6),
  ('bebas-qc', 'hivemq', 7),
  ('bebas-qc', 'n8n', 8),
  ('bebas-qc', 'nginx', 9),
  ('bebas-qc', 'react', 10),
  ('bebas-qc', 'tailwindcss', 11),

  ('crowdflow', 'go', 1),
  ('crowdflow', 'nextjs', 2),
  ('crowdflow', 'react', 3),
  ('crowdflow', 'typescript', 4),
  ('crowdflow', 'tailwindcss', 5),
  ('crowdflow', 'postgresql', 6),
  ('crowdflow', 'redis', 7),
  ('crowdflow', 'midtrans', 8),
  ('crowdflow', 'r2', 9),
  ('crowdflow', 'docker', 10),
  ('crowdflow', 'nginx', 11),

  ('project-guardian', 'python', 1),
  ('project-guardian', 'nextjs', 2),
  ('project-guardian', 'react', 3),
  ('project-guardian', 'typescript', 4),
  ('project-guardian', 'redpanda', 5),
  ('project-guardian', 'opensearch', 6),
  ('project-guardian', 'docker', 7),
  ('project-guardian', 'docker-compose', 8)
on conflict (project_id, skill_key) do update set
  sort_order = excluded.sort_order;

-- Certificates
insert into public.certificates (
  id, title, issuer, category, status, summary, date_label, preview_image, credential_url, sort_order, is_published
)
values
  (
    'cert-slot-1',
    'Certified Junior Web Developer',
    'Issued by BNSP',
    'web',
    'completed',
    'Achieved the Certificate of Competence as a Junior Web Developer (Pengembang Web Pratama) issued by the Badan Nasional Sertifikasi Profesi (BNSP), the Indonesian Professional Certification Authority. This nationally recognized certification validates competency in the field of Software Development and Programming, demonstrating professional readiness as a Junior Web Developer',
    '2025',
    '/certificates/bnsp.png',
    'https://drive.google.com/file/d/1R54kxOagLo00tCi3zdGysTv78TkxNq_V/view?usp=sharing',
    1,
    true
  ),
  (
    'cert-slot-2',
    'Introduction to Cybersecurity',
    'Issued by Cisco',
    'security',
    'completed',
    'Successfully completed the Introduction to Cybersecurity course offered by Cisco Networking Academy. This course covers the fundamentals of cybersecurity, including cyber threats, network security, and best practices for protecting digital assets and personal data.',
    '2025',
    '/certificates/cisco-intro-to-cs.jpg',
    'https://www.credly.com/badges/8ffa5d62-9171-4d48-9bfa-5f828c1c2a7f/linked_in_profile',
    2,
    true
  )
on conflict (id) do update set
  title = excluded.title,
  issuer = excluded.issuer,
  category = excluded.category,
  status = excluded.status,
  summary = excluded.summary,
  date_label = excluded.date_label,
  preview_image = excluded.preview_image,
  credential_url = excluded.credential_url,
  sort_order = excluded.sort_order,
  is_published = excluded.is_published;

-- About section + timeline items
insert into public.about_sections (
  slug, eyebrow_label, title, description, layout_type, body_markdown, sort_order, is_published
)
values (
  'community-and-leadership',
  'experience timeline',
  'Community and Leadership Impact',
  'Driving technical excellence and community growth through organizational leadership. A timeline of bridging the gap between engineering rigor and large-scale project execution.',
  'timeline',
  null,
  1,
  true
)
on conflict (slug) do update set
  eyebrow_label = excluded.eyebrow_label,
  title = excluded.title,
  description = excluded.description,
  layout_type = excluded.layout_type,
  sort_order = excluded.sort_order,
  is_published = excluded.is_published;

insert into public.about_section_items (
  section_id, title, subtitle, period, highlights, link_url, link_label, sort_order, is_published
)
select s.id, v.title, v.subtitle, v.period, v.highlights, null, null, v.sort_order, true
from public.about_sections s
cross join (
  values
    (
      'Google Student Ambassador',
      'Google',
      '2026 - Present',
      array[
        'Represent Google on-campus, evangelizing modern developer ecosystems and AI technologies to 100+ students.',
        'Spearheading ''vibe-coding'' workshops to demonstrate rapid application development using Gemini and Google Cloud Platform.'
      ],
      1
    ),
    (
      'Supervisor',
      'Computing Atmosphere 2026',
      '2026 - Present',
      array[
        'Directing cross-functional committees of 100+ members to execute the faculty''s largest annual IT summit.',
        'Optimizing technical infrastructure and logistics workflows to ensure high-availability event operations for 500+ participants.'
      ],
      2
    ),
    (
      'Lead Hackathon Organizer',
      'Computing Atmosphere 2025',
      '2025',
      array[
        'Led the COMPSPHERE first-ever hackathon, overseeing end-to-end planning and execution of a 48-hour national-level competition,',
        'Managed a core team of 6 hackathon organizers and coordinated event operations for 87 competing participants from multiple universities and institutions'
      ],
      3
    ),
    (
      'Head of Division in Student Welfare and Advocacy',
      'President University Faculty Association of Computer Science',
      '2025 - Present',
      array[
        'Helped manage student welfare and democratic initiatives within the Faculty of Computer Science',
        'Contributed to the production of a computing-focused podcast as a platform for student voices, discussions, and faculty-related topics'
      ],
      4
    )
) as v(title, subtitle, period, highlights, sort_order)
where s.slug = 'community-and-leadership'
  and not exists (
    select 1
    from public.about_section_items i
    where i.section_id = s.id
      and i.title = v.title
      and coalesce(i.subtitle, '') = v.subtitle
  );
