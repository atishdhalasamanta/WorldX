-- ==============================================================================
-- SUPABASE ARTIST SOCIAL LINKS ENRICHMENT MIGRATION
-- Generated: 2026-11-20
-- Total Artists: 563 (297 multi-field + 266 threads-only)
-- ==============================================================================

BEGIN;

-- ------------------------------------------------------------------------------
-- PART 1: 297 Artists with Multiple Missing Fields (Website, X, YouTube, FB, etc.)
-- ------------------------------------------------------------------------------

-- A. R. Ameen (760e5702-02fc-4fab-968d-781404640a2a)
UPDATE public.artists
SET
    website_url = 'https://linktr.ee/arrameen',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('website', 'https://linktr.ee/arrameen'),
    updated_at = NOW()
WHERE id = '760e5702-02fc-4fab-968d-781404640a2a';

-- Aaman Trikha (f6514a40-08f7-4a55-bac7-86a976fc20f2)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@aamantrikha',
    website_url = 'https://linktr.ee/aamantrikha',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@aamantrikha', 'website', 'https://linktr.ee/aamantrikha'),
    updated_at = NOW()
WHERE id = 'f6514a40-08f7-4a55-bac7-86a976fc20f2';

-- Aditi Singh Sharma (0602b242-949f-4371-bc90-bb4ac35e427d)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@adtsinghsharma',
    website_url = 'https://linktr.ee/aditisinghsharma',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@adtsinghsharma', 'website', 'https://linktr.ee/aditisinghsharma'),
    updated_at = NOW()
WHERE id = '0602b242-949f-4371-bc90-bb4ac35e427d';

-- Aditya Narayan (f91ef11a-7898-4b46-9cbe-e6728ea312dc)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@adityanarayanofficial',
    website_url = 'https://linktr.ee/adityanarayanofficial',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@adityanarayanofficial', 'website', 'https://linktr.ee/adityanarayanofficial'),
    updated_at = NOW()
WHERE id = 'f91ef11a-7898-4b46-9cbe-e6728ea312dc';

-- Afsana Khan (8af9be6f-6497-4812-a87b-d7bb69bfd4f1)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@itsafsanakhan',
    website_url = 'https://linktr.ee/itsafsanakhan',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@itsafsanakhan', 'website', 'https://linktr.ee/itsafsanakhan'),
    updated_at = NOW()
WHERE id = '8af9be6f-6497-4812-a87b-d7bb69bfd4f1';

-- Ami Mishra (94a0d601-f04c-417c-8e7b-f59822ed81dd)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@amimishra',
    facebook_url = 'https://www.facebook.com/mishra.ami',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@amimishra', 'facebook', 'https://www.facebook.com/mishra.ami'),
    updated_at = NOW()
WHERE id = '94a0d601-f04c-417c-8e7b-f59822ed81dd';

-- Amira Elfeky (ed0d45d7-cd77-4fa4-bbb7-27822f8854c1)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@amiraelfeky',
    facebook_url = 'https://www.facebook.com/amiraelfekymusic',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@amiraelfeky', 'facebook', 'https://www.facebook.com/amiraelfekymusic'),
    updated_at = NOW()
WHERE id = 'ed0d45d7-cd77-4fa4-bbb7-27822f8854c1';

-- Amitabh Bhattacharya (e6d6b695-8810-419e-b996-06f77501b9be)
UPDATE public.artists
SET
    twitter_url = 'https://x.com/OfficialAMITABH',
    website_url = 'https://linktr.ee/AmitabhBhattacharya',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('x', 'https://x.com/OfficialAMITABH', 'website', 'https://linktr.ee/AmitabhBhattacharya'),
    updated_at = NOW()
WHERE id = 'e6d6b695-8810-419e-b996-06f77501b9be';

-- Anand Raj Anand (56b399d5-5269-47d7-bd3b-5c4ac905236e)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@anandraajanandofficial',
    website_url = 'https://linktr.ee/anandrajanand',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@anandraajanandofficial', 'website', 'https://linktr.ee/anandrajanand'),
    updated_at = NOW()
WHERE id = '56b399d5-5269-47d7-bd3b-5c4ac905236e';

-- Antara Mitra (0c3cd3c7-5020-4ec9-93f2-9f989935a3c8)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@antaramitraofficial',
    twitter_url = 'https://x.com/AntaraMitra',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@antaramitraofficial', 'x', 'https://x.com/AntaraMitra'),
    updated_at = NOW()
WHERE id = '0c3cd3c7-5020-4ec9-93f2-9f989935a3c8';

-- Antara Nandy (a2895dbc-3af7-4c2c-9521-9feee85c0a00)
UPDATE public.artists
SET
    website_url = 'https://antaranandy.com/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('website', 'https://antaranandy.com/'),
    updated_at = NOW()
WHERE id = 'a2895dbc-3af7-4c2c-9521-9feee85c0a00';

-- Anu Malik (0d72b3c0-9dc7-4d72-8f8d-ceb434e04dc7)
UPDATE public.artists
SET
    website_url = 'https://linktr.ee/anumalik',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('website', 'https://linktr.ee/anumalik'),
    updated_at = NOW()
WHERE id = '0d72b3c0-9dc7-4d72-8f8d-ceb434e04dc7';

-- Anupam Roy (1ca8c170-e4d0-45de-b9fa-7b2febff31ba)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@aroyfloyd',
    facebook_url = 'https://www.facebook.com/theanupamroy',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@aroyfloyd', 'facebook', 'https://www.facebook.com/theanupamroy'),
    updated_at = NOW()
WHERE id = '1ca8c170-e4d0-45de-b9fa-7b2febff31ba';

-- Anuradha Paudwal (aa3c3f17-7240-4f9c-9036-7704b42d679e)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@paudwal.anuradha_official',
    twitter_url = 'https://x.com/paudwal_anuradha',
    website_url = 'https://linktr.ee/anuradhapaudwal',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@paudwal.anuradha_official', 'x', 'https://x.com/paudwal_anuradha', 'website', 'https://linktr.ee/anuradhapaudwal'),
    updated_at = NOW()
WHERE id = 'aa3c3f17-7240-4f9c-9036-7704b42d679e';

-- Anusha Mani (bd71296c-c83e-4627-a2fe-313f42a7c09b)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@anushamani',
    website_url = 'https://linktr.ee/anushamani',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@anushamani', 'website', 'https://linktr.ee/anushamani'),
    updated_at = NOW()
WHERE id = 'bd71296c-c83e-4627-a2fe-313f42a7c09b';

-- Ariana DeBose (18ce906e-0ece-492b-a560-560ee1fe2c50)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@arianadebose',
    twitter_url = 'https://x.com/ArianaDeBose',
    youtube_url = 'https://www.youtube.com/@ArianaDeBose',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@arianadebose', 'x', 'https://x.com/ArianaDeBose', 'youtube', 'https://www.youtube.com/@ArianaDeBose'),
    updated_at = NOW()
WHERE id = '18ce906e-0ece-492b-a560-560ee1fe2c50';

-- Arko (3cfda435-9bd4-42bc-9312-254911cdc298)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@arko.praveen.mukherjee',
    instagram_url = 'https://www.instagram.com/arko.praveen.mukherjee/',
    facebook_url = 'https://www.facebook.com/ArkoPraveenMukherjee',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@arko.praveen.mukherjee', 'instagram', 'https://www.instagram.com/arko.praveen.mukherjee/', 'facebook', 'https://www.facebook.com/ArkoPraveenMukherjee'),
    updated_at = NOW()
WHERE id = '3cfda435-9bd4-42bc-9312-254911cdc298';

-- Armaan Khan (00a098ae-d1d3-41ce-b152-d12be53570cb)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@armaankhanrk',
    twitter_url = 'https://x.com/ArmaanKhanMusic',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@armaankhanrk', 'x', 'https://x.com/ArmaanKhanMusic'),
    updated_at = NOW()
WHERE id = '00a098ae-d1d3-41ce-b152-d12be53570cb';

-- Artemas (82f76caf-3599-4328-81d6-fee2a0961d62)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@artemas___',
    facebook_url = 'https://www.facebook.com/artemasmusic',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@artemas___', 'facebook', 'https://www.facebook.com/artemasmusic'),
    updated_at = NOW()
WHERE id = '82f76caf-3599-4328-81d6-fee2a0961d62';

-- Ayushmann Khurrana (3ad51857-e60b-4a3f-bd0e-3eab61ecec23)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@ayushmannk',
    website_url = 'https://linktr.ee/ayushmannk',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@ayushmannk', 'website', 'https://linktr.ee/ayushmannk'),
    updated_at = NOW()
WHERE id = '3ad51857-e60b-4a3f-bd0e-3eab61ecec23';

-- B Praak (4fc66be9-7b63-4129-96e2-4870862373d1)
UPDATE public.artists
SET
    website_url = 'https://linktr.ee/bpraak',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('website', 'https://linktr.ee/bpraak'),
    updated_at = NOW()
WHERE id = '4fc66be9-7b63-4129-96e2-4870862373d1';

-- Babul Supriyo (8b77c35d-9c3c-4e2f-b496-95e5c55e8a77)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@iambabulsupriyo',
    website_url = 'https://linktr.ee/babulsupriyo',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@iambabulsupriyo', 'website', 'https://linktr.ee/babulsupriyo'),
    updated_at = NOW()
WHERE id = '8b77c35d-9c3c-4e2f-b496-95e5c55e8a77';

-- Been Stellar (738632c7-91f3-4c06-a637-df16dbe98698)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/beenstellar/',
    facebook_url = 'https://www.facebook.com/beenstellar',
    twitter_url = 'https://x.com/beenstellar',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/beenstellar/', 'facebook', 'https://www.facebook.com/beenstellar', 'x', 'https://x.com/beenstellar'),
    updated_at = NOW()
WHERE id = '738632c7-91f3-4c06-a637-df16dbe98698';

-- Ben Howard (eddf50af-b6ff-43cb-a1c8-2ec9282133ba)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@benhoward_',
    twitter_url = 'https://x.com/benhowardmusic',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@benhoward_', 'x', 'https://x.com/benhowardmusic'),
    updated_at = NOW()
WHERE id = 'eddf50af-b6ff-43cb-a1c8-2ec9282133ba';

-- Benny Dayal (feaf1d29-9f12-43c0-9b28-36df9dbd4209)
UPDATE public.artists
SET
    website_url = 'https://bennydayal.com/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('website', 'https://bennydayal.com/'),
    updated_at = NOW()
WHERE id = 'feaf1d29-9f12-43c0-9b28-36df9dbd4209';

-- Bhupinder Singh (26bf9242-8f5f-4e51-8d5d-3adf703feb6d)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/bhupinder_singh_official/',
    threads_url = 'https://www.threads.net/@bhupinder_singh_official',
    facebook_url = 'https://www.facebook.com/BhupinderSinghOfficial',
    twitter_url = 'https://x.com/BhupinderSingh',
    website_url = 'https://linktr.ee/bhupindersingh',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/bhupinder_singh_official/', 'threads', 'https://www.threads.net/@bhupinder_singh_official', 'facebook', 'https://www.facebook.com/BhupinderSinghOfficial', 'x', 'https://x.com/BhupinderSingh', 'website', 'https://linktr.ee/bhupindersingh'),
    updated_at = NOW()
WHERE id = '26bf9242-8f5f-4e51-8d5d-3adf703feb6d';

-- Birdy (a68f2891-70bb-4e05-af6c-94c1d4ffe956)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@birdyinstagram',
    facebook_url = 'https://www.facebook.com/BirdyMusic',
    twitter_url = 'https://x.com/birdy',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@birdyinstagram', 'facebook', 'https://www.facebook.com/BirdyMusic', 'x', 'https://x.com/birdy'),
    updated_at = NOW()
WHERE id = 'a68f2891-70bb-4e05-af6c-94c1d4ffe956';

-- Blondshell (1c4e1481-5182-401f-9f9b-e3ed16247a43)
UPDATE public.artists
SET
    twitter_url = 'https://x.com/blondshell',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('x', 'https://x.com/blondshell'),
    updated_at = NOW()
WHERE id = '1c4e1481-5182-401f-9f9b-e3ed16247a43';

-- Blue (1cac1b0f-2397-4fd5-85d4-fead2da992cb)
UPDATE public.artists
SET
    twitter_url = 'https://x.com/officialblue',
    youtube_url = 'https://www.youtube.com/@officialblue',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('x', 'https://x.com/officialblue', 'youtube', 'https://www.youtube.com/@officialblue'),
    updated_at = NOW()
WHERE id = '1cac1b0f-2397-4fd5-85d4-fead2da992cb';

-- Boston (3c042fbc-e642-4da9-b7cc-85e2f0101260)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/bandboston/',
    facebook_url = 'https://www.facebook.com/bandboston',
    twitter_url = 'https://x.com/bandboston',
    threads_url = 'https://www.threads.net/@bandboston',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/bandboston/', 'facebook', 'https://www.facebook.com/bandboston', 'x', 'https://x.com/bandboston', 'threads', 'https://www.threads.net/@bandboston'),
    updated_at = NOW()
WHERE id = '3c042fbc-e642-4da9-b7cc-85e2f0101260';

-- Burning Spear (9f8f358d-1ab8-4872-b626-65652c558165)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/burningspearofficial/',
    threads_url = 'https://www.threads.net/@burningspearofficial',
    twitter_url = 'https://x.com/burningspearmus',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/burningspearofficial/', 'threads', 'https://www.threads.net/@burningspearofficial', 'x', 'https://x.com/burningspearmus'),
    updated_at = NOW()
WHERE id = '9f8f358d-1ab8-4872-b626-65652c558165';

-- Cage The Elephant (fbbe4f6e-379f-4463-af3e-a3dbd5b818ef)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@cagetheelephant',
    twitter_url = 'https://x.com/CageTheElephant',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@cagetheelephant', 'x', 'https://x.com/CageTheElephant'),
    updated_at = NOW()
WHERE id = 'fbbe4f6e-379f-4463-af3e-a3dbd5b818ef';

-- Caroline Polachek (c92a2c00-a7b9-464e-9296-013db80e7403)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/carolineplz/',
    facebook_url = 'https://www.facebook.com/CarolinePolachekMusic',
    twitter_url = 'https://x.com/carolineplz',
    threads_url = 'https://www.threads.net/@carolineplz',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/carolineplz/', 'facebook', 'https://www.facebook.com/CarolinePolachekMusic', 'x', 'https://x.com/carolineplz', 'threads', 'https://www.threads.net/@carolineplz'),
    updated_at = NOW()
WHERE id = 'c92a2c00-a7b9-464e-9296-013db80e7403';

-- Carrie Underwood (0fbb4ea5-8d76-46d5-9079-652b89f6ff67)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/carrieunderwood/',
    threads_url = 'https://www.threads.net/@carrieunderwood',
    twitter_url = 'https://x.com/carrieunderwood',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/carrieunderwood/', 'threads', 'https://www.threads.net/@carrieunderwood', 'x', 'https://x.com/carrieunderwood'),
    updated_at = NOW()
WHERE id = '0fbb4ea5-8d76-46d5-9079-652b89f6ff67';

-- CHVRCHES (c17dd80b-3383-4f07-817a-65dafea1286a)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/chvrches/',
    facebook_url = 'https://www.facebook.com/CHVRCHES',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/chvrches/', 'facebook', 'https://www.facebook.com/CHVRCHES'),
    updated_at = NOW()
WHERE id = 'c17dd80b-3383-4f07-817a-65dafea1286a';

-- Clairo (0f416e39-0fae-4f37-873b-a810488d9142)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@clairo',
    facebook_url = 'https://www.facebook.com/clairo',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@clairo', 'facebook', 'https://www.facebook.com/clairo'),
    updated_at = NOW()
WHERE id = '0f416e39-0fae-4f37-873b-a810488d9142';

-- Clean Bandit (21ef0ddf-f3e2-4c54-8079-c15e8e6e6f30)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@cleanbandit',
    facebook_url = 'https://www.facebook.com/cleanbandit',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@cleanbandit', 'facebook', 'https://www.facebook.com/cleanbandit'),
    updated_at = NOW()
WHERE id = '21ef0ddf-f3e2-4c54-8079-c15e8e6e6f30';

-- Clinton Cerejo (ee6953c6-f76e-481c-8bfd-e6b376793724)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@clintoncerejo',
    twitter_url = 'https://x.com/clintoncerejo',
    youtube_url = 'https://www.youtube.com/@ClintonCerejo',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@clintoncerejo', 'x', 'https://x.com/clintoncerejo', 'youtube', 'https://www.youtube.com/@ClintonCerejo'),
    updated_at = NOW()
WHERE id = 'ee6953c6-f76e-481c-8bfd-e6b376793724';

-- Coco & Breezy (1766ea7a-9a4f-4f8d-be5c-0dc8612d4d5a)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@cocoandbreezy',
    facebook_url = 'https://www.facebook.com/CocoandBreezy',
    youtube_url = 'https://www.youtube.com/@cocoandbreezy',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@cocoandbreezy', 'facebook', 'https://www.facebook.com/CocoandBreezy', 'youtube', 'https://www.youtube.com/@cocoandbreezy'),
    updated_at = NOW()
WHERE id = '1766ea7a-9a4f-4f8d-be5c-0dc8612d4d5a';

-- Coco Jones (37e2c95d-47a1-407b-bdb5-0f86cdf5bcb2)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@cocojones',
    facebook_url = 'https://www.facebook.com/cocojones',
    twitter_url = 'https://x.com/TheRealCocoJ',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@cocojones', 'facebook', 'https://www.facebook.com/cocojones', 'x', 'https://x.com/TheRealCocoJ'),
    updated_at = NOW()
WHERE id = '37e2c95d-47a1-407b-bdb5-0f86cdf5bcb2';

-- Colbie Caillat (8903518d-b975-4065-9b6d-57d861edff67)
UPDATE public.artists
SET
    twitter_url = 'https://x.com/ColbieCaillat',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('x', 'https://x.com/ColbieCaillat'),
    updated_at = NOW()
WHERE id = '8903518d-b975-4065-9b6d-57d861edff67';

-- Commodores (4509b4db-35c7-472e-acac-d26d7bae9611)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@thecommodores',
    twitter_url = 'https://x.com/TheCommodores',
    youtube_url = 'https://www.youtube.com/@TheCommodores',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@thecommodores', 'x', 'https://x.com/TheCommodores', 'youtube', 'https://www.youtube.com/@TheCommodores'),
    updated_at = NOW()
WHERE id = '4509b4db-35c7-472e-acac-d26d7bae9611';

-- Confidence Man (a87d2fe3-822e-4413-9281-b5a2eb4f1c11)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/confidenceman_/',
    threads_url = 'https://www.threads.net/@confidenceman_',
    facebook_url = 'https://www.facebook.com/confidenceman1',
    twitter_url = 'https://x.com/confidenceman_',
    youtube_url = 'https://www.youtube.com/@ConfidenceMan',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/confidenceman_/', 'threads', 'https://www.threads.net/@confidenceman_', 'facebook', 'https://www.facebook.com/confidenceman1', 'x', 'https://x.com/confidenceman_', 'youtube', 'https://www.youtube.com/@ConfidenceMan'),
    updated_at = NOW()
WHERE id = 'a87d2fe3-822e-4413-9281-b5a2eb4f1c11';

-- Cordae (ad06a018-4d99-47a4-aded-dcb1f0b3b428)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/cordae/',
    threads_url = 'https://www.threads.net/@cordae',
    facebook_url = 'https://www.facebook.com/cordaemusic',
    twitter_url = 'https://x.com/cordae',
    youtube_url = 'https://www.youtube.com/@cordae',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/cordae/', 'threads', 'https://www.threads.net/@cordae', 'facebook', 'https://www.facebook.com/cordaemusic', 'x', 'https://x.com/cordae', 'youtube', 'https://www.youtube.com/@cordae'),
    updated_at = NOW()
WHERE id = 'ad06a018-4d99-47a4-aded-dcb1f0b3b428';

-- Corinne Bailey Rae (09641c16-2992-487e-9b1a-450c6aab7d26)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/corinnebaileyrae/',
    threads_url = 'https://www.threads.net/@corinnebaileyrae',
    facebook_url = 'https://www.facebook.com/corinnebaileyrae',
    twitter_url = 'https://x.com/CorinneBRae',
    youtube_url = 'https://www.youtube.com/@corinnebaileyrae',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/corinnebaileyrae/', 'threads', 'https://www.threads.net/@corinnebaileyrae', 'facebook', 'https://www.facebook.com/corinnebaileyrae', 'x', 'https://x.com/CorinneBRae', 'youtube', 'https://www.youtube.com/@corinnebaileyrae'),
    updated_at = NOW()
WHERE id = '09641c16-2992-487e-9b1a-450c6aab7d26';

-- Courtney Barnett (995fc2be-7669-41ec-bec7-e5a462610b2b)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/courtneymelba/',
    threads_url = 'https://www.threads.net/@courtneymelba',
    facebook_url = 'https://www.facebook.com/courtneybarnettmusic',
    twitter_url = 'https://x.com/courtneymelba',
    youtube_url = 'https://www.youtube.com/@CourtneyBarnett',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/courtneymelba/', 'threads', 'https://www.threads.net/@courtneymelba', 'facebook', 'https://www.facebook.com/courtneybarnettmusic', 'x', 'https://x.com/courtneymelba', 'youtube', 'https://www.youtube.com/@CourtneyBarnett'),
    updated_at = NOW()
WHERE id = '995fc2be-7669-41ec-bec7-e5a462610b2b';

-- Courtney Love (a805e0ef-8ec6-41ff-a861-656c69524331)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/courtneylove/',
    threads_url = 'https://www.threads.net/@courtneylove',
    facebook_url = 'https://www.facebook.com/CourtneyLove',
    twitter_url = 'https://x.com/Courtney',
    youtube_url = 'https://www.youtube.com/@CourtneyLoveOfficial',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/courtneylove/', 'threads', 'https://www.threads.net/@courtneylove', 'facebook', 'https://www.facebook.com/CourtneyLove', 'x', 'https://x.com/Courtney', 'youtube', 'https://www.youtube.com/@CourtneyLoveOfficial'),
    updated_at = NOW()
WHERE id = 'a805e0ef-8ec6-41ff-a861-656c69524331';

-- Craig Armstrong (72bcd8c6-f4e0-4c44-ad46-153b556425aa)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/craigarmstrongmusic/',
    threads_url = 'https://www.threads.net/@craigarmstrongmusic',
    facebook_url = 'https://www.facebook.com/craigarmstrongmusic',
    twitter_url = 'https://x.com/carmstrongmusic',
    youtube_url = 'https://www.youtube.com/@craigarmstrongmusic',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/craigarmstrongmusic/', 'threads', 'https://www.threads.net/@craigarmstrongmusic', 'facebook', 'https://www.facebook.com/craigarmstrongmusic', 'x', 'https://x.com/carmstrongmusic', 'youtube', 'https://www.youtube.com/@craigarmstrongmusic'),
    updated_at = NOW()
WHERE id = '72bcd8c6-f4e0-4c44-ad46-153b556425aa';

-- Craig David (6976a8ff-198a-487b-b417-ae4a62627aed)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/craigdavid/',
    threads_url = 'https://www.threads.net/@craigdavid',
    facebook_url = 'https://www.facebook.com/CraigDavid',
    twitter_url = 'https://x.com/CraigDavid',
    youtube_url = 'https://www.youtube.com/@CraigDavid',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/craigdavid/', 'threads', 'https://www.threads.net/@craigdavid', 'facebook', 'https://www.facebook.com/CraigDavid', 'x', 'https://x.com/CraigDavid', 'youtube', 'https://www.youtube.com/@CraigDavid'),
    updated_at = NOW()
WHERE id = '6976a8ff-198a-487b-b417-ae4a62627aed';

-- Crowded House (608b6396-cc05-4ee5-970c-9b7dae5e1060)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/crowdedhousehq/',
    threads_url = 'https://www.threads.net/@crowdedhousehq',
    facebook_url = 'https://www.facebook.com/crowdedhouse',
    twitter_url = 'https://x.com/CrowdedHouseHQ',
    youtube_url = 'https://www.youtube.com/@CrowdedHouse',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/crowdedhousehq/', 'threads', 'https://www.threads.net/@crowdedhousehq', 'facebook', 'https://www.facebook.com/crowdedhouse', 'x', 'https://x.com/CrowdedHouseHQ', 'youtube', 'https://www.youtube.com/@CrowdedHouse'),
    updated_at = NOW()
WHERE id = '608b6396-cc05-4ee5-970c-9b7dae5e1060';

-- Culture Club (a5859ab1-46af-4c7d-ad1c-75f69a74ac9b)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/cultureclubofficial/',
    facebook_url = 'https://www.facebook.com/CultureClubOfficial',
    twitter_url = 'https://x.com/CultureClub',
    youtube_url = 'https://www.youtube.com/@cultureclub',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/cultureclubofficial/', 'facebook', 'https://www.facebook.com/CultureClubOfficial', 'x', 'https://x.com/CultureClub', 'youtube', 'https://www.youtube.com/@cultureclub'),
    updated_at = NOW()
WHERE id = 'a5859ab1-46af-4c7d-ad1c-75f69a74ac9b';

-- Cut Copy (c1b4e423-ec3e-47e6-b2e0-e3b4fb1472a5)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/cut_copy/',
    facebook_url = 'https://www.facebook.com/cutcopy',
    twitter_url = 'https://x.com/cutcopy',
    youtube_url = 'https://www.youtube.com/@cutcopymusic',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/cut_copy/', 'facebook', 'https://www.facebook.com/cutcopy', 'x', 'https://x.com/cutcopy', 'youtube', 'https://www.youtube.com/@cutcopymusic'),
    updated_at = NOW()
WHERE id = 'c1b4e423-ec3e-47e6-b2e0-e3b4fb1472a5';

-- d4vd (c39b1cca-2891-45d6-a1a4-29a04e4390ff)
UPDATE public.artists
SET
    facebook_url = 'https://www.facebook.com/d4vd.official',
    website_url = 'https://d4vd.io/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('facebook', 'https://www.facebook.com/d4vd.official', 'website', 'https://d4vd.io/'),
    updated_at = NOW()
WHERE id = 'c39b1cca-2891-45d6-a1a4-29a04e4390ff';

-- DaBaby (086465e0-79bb-432d-a638-a00eeb24a34e)
UPDATE public.artists
SET
    facebook_url = 'https://www.facebook.com/babyjesus704',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('facebook', 'https://www.facebook.com/babyjesus704'),
    updated_at = NOW()
WHERE id = '086465e0-79bb-432d-a638-a00eeb24a34e';

-- Damian Marley (fcc92794-f0f9-49de-9f4b-9b64338e7575)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/damianmarley/',
    threads_url = 'https://www.threads.net/@damianmarley',
    facebook_url = 'https://www.facebook.com/damianmarley',
    twitter_url = 'https://x.com/damianmarley',
    youtube_url = 'https://www.youtube.com/@damianmarley',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/damianmarley/', 'threads', 'https://www.threads.net/@damianmarley', 'facebook', 'https://www.facebook.com/damianmarley', 'x', 'https://x.com/damianmarley', 'youtube', 'https://www.youtube.com/@damianmarley'),
    updated_at = NOW()
WHERE id = 'fcc92794-f0f9-49de-9f4b-9b64338e7575';

-- David Gray (836598c3-8c6c-4702-a59d-e0b704a58415)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/davidgray/',
    threads_url = 'https://www.threads.net/@davidgray',
    facebook_url = 'https://www.facebook.com/davidgray',
    twitter_url = 'https://x.com/DavidGray',
    youtube_url = 'https://www.youtube.com/@DavidGray',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/davidgray/', 'threads', 'https://www.threads.net/@davidgray', 'facebook', 'https://www.facebook.com/davidgray', 'x', 'https://x.com/DavidGray', 'youtube', 'https://www.youtube.com/@DavidGray'),
    updated_at = NOW()
WHERE id = '836598c3-8c6c-4702-a59d-e0b704a58415';

-- David Kushner (afd51171-c146-419f-8c8f-a5e8bbe34d8d)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/david.kushner/',
    threads_url = 'https://www.threads.net/@david.kushner',
    facebook_url = 'https://www.facebook.com/davidkushnermusic',
    twitter_url = 'https://x.com/davidkushner_',
    youtube_url = 'https://www.youtube.com/@davidkushner',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/david.kushner/', 'threads', 'https://www.threads.net/@david.kushner', 'facebook', 'https://www.facebook.com/davidkushnermusic', 'x', 'https://x.com/davidkushner_', 'youtube', 'https://www.youtube.com/@davidkushner'),
    updated_at = NOW()
WHERE id = 'afd51171-c146-419f-8c8f-a5e8bbe34d8d';

-- deadmau5 (e9b08c02-845b-47d9-a548-b6ed5dd95d99)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/deadmau5/',
    threads_url = 'https://www.threads.net/@deadmau5',
    facebook_url = 'https://www.facebook.com/deadmau5',
    twitter_url = 'https://x.com/deadmau5',
    youtube_url = 'https://www.youtube.com/@deadmau5',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/deadmau5/', 'threads', 'https://www.threads.net/@deadmau5', 'facebook', 'https://www.facebook.com/deadmau5', 'x', 'https://x.com/deadmau5', 'youtube', 'https://www.youtube.com/@deadmau5'),
    updated_at = NOW()
WHERE id = 'e9b08c02-845b-47d9-a548-b6ed5dd95d99';

-- Dean Lewis (5cbe0d29-8013-48fc-bd6c-9ba5bf723c35)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/deanlewismusic/',
    threads_url = 'https://www.threads.net/@deanlewismusic',
    facebook_url = 'https://www.facebook.com/deanlewismusic',
    twitter_url = 'https://x.com/deanlewismusic',
    youtube_url = 'https://www.youtube.com/@deanlewismusic',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/deanlewismusic/', 'threads', 'https://www.threads.net/@deanlewismusic', 'facebook', 'https://www.facebook.com/deanlewismusic', 'x', 'https://x.com/deanlewismusic', 'youtube', 'https://www.youtube.com/@deanlewismusic'),
    updated_at = NOW()
WHERE id = '5cbe0d29-8013-48fc-bd6c-9ba5bf723c35';

-- Death Cab for Cutie (501f9b07-1445-4716-9848-2b39fcb15922)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/deathcabforcutie/',
    threads_url = 'https://www.threads.net/@deathcabforcutie',
    facebook_url = 'https://www.facebook.com/deathcabforcutie',
    twitter_url = 'https://x.com/dcfc',
    youtube_url = 'https://www.youtube.com/@deathcabforcutie',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/deathcabforcutie/', 'threads', 'https://www.threads.net/@deathcabforcutie', 'facebook', 'https://www.facebook.com/deathcabforcutie', 'x', 'https://x.com/dcfc', 'youtube', 'https://www.youtube.com/@deathcabforcutie'),
    updated_at = NOW()
WHERE id = '501f9b07-1445-4716-9848-2b39fcb15922';

-- Debojit Saha (16554a6e-5c7a-4232-9572-22888f2a1e89)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@debojitsaha.official',
    twitter_url = 'https://x.com/DebojitSaha',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@debojitsaha.official', 'x', 'https://x.com/DebojitSaha'),
    updated_at = NOW()
WHERE id = '16554a6e-5c7a-4232-9572-22888f2a1e89';

-- Destiny's Child (927ba847-24ec-4fd2-8ce6-1d3f9aa4bd96)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@destinyschild',
    twitter_url = 'https://x.com/destinyschild',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@destinyschild', 'x', 'https://x.com/destinyschild'),
    updated_at = NOW()
WHERE id = '927ba847-24ec-4fd2-8ce6-1d3f9aa4bd96';

-- Dhvani Bhanushali (a3e09918-28b2-4f76-99d9-893539f3c966)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@dhvanibhanushali22',
    facebook_url = 'https://www.facebook.com/DhvaniBhanushaliOfficial',
    website_url = 'https://linktr.ee/dhvanibhanushali',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@dhvanibhanushali22', 'facebook', 'https://www.facebook.com/DhvaniBhanushaliOfficial', 'website', 'https://linktr.ee/dhvanibhanushali'),
    updated_at = NOW()
WHERE id = 'a3e09918-28b2-4f76-99d9-893539f3c966';

-- Diana Ross (b5c006fc-ab52-4d40-bae4-47fc22aa9b15)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@dianaross',
    twitter_url = 'https://x.com/DianaRoss',
    youtube_url = 'https://www.youtube.com/@DianaRossOfficial',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@dianaross', 'x', 'https://x.com/DianaRoss', 'youtube', 'https://www.youtube.com/@DianaRossOfficial'),
    updated_at = NOW()
WHERE id = 'b5c006fc-ab52-4d40-bae4-47fc22aa9b15';

-- Dillon Francis (8879332e-ab70-4c77-b6d6-ac64a78254a4)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/dillonfrancis/',
    threads_url = 'https://www.threads.net/@dillonfrancis',
    facebook_url = 'https://www.facebook.com/DillonFrancismusic',
    youtube_url = 'https://www.youtube.com/@dillonfrancis',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/dillonfrancis/', 'threads', 'https://www.threads.net/@dillonfrancis', 'facebook', 'https://www.facebook.com/DillonFrancismusic', 'youtube', 'https://www.youtube.com/@dillonfrancis'),
    updated_at = NOW()
WHERE id = '8879332e-ab70-4c77-b6d6-ac64a78254a4';

-- Dinosaur Jr. (337f778f-c7e2-4f0f-a8f1-8362e13152d2)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@dinosaurjr',
    facebook_url = 'https://www.facebook.com/DinosaurJr',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@dinosaurjr', 'facebook', 'https://www.facebook.com/DinosaurJr'),
    updated_at = NOW()
WHERE id = '337f778f-c7e2-4f0f-a8f1-8362e13152d2';

-- Diplo (22fb79f6-cd9f-4eff-b492-5a086c8911ec)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/diplo/',
    facebook_url = 'https://www.facebook.com/diplo',
    youtube_url = 'https://www.youtube.com/@diplo',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/diplo/', 'facebook', 'https://www.facebook.com/diplo', 'youtube', 'https://www.youtube.com/@diplo'),
    updated_at = NOW()
WHERE id = '22fb79f6-cd9f-4eff-b492-5a086c8911ec';

-- Disclosure (00aec99c-f466-4d34-9c89-e89f1e7dbcea)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@disclosure',
    twitter_url = 'https://x.com/disclosure',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@disclosure', 'x', 'https://x.com/disclosure'),
    updated_at = NOW()
WHERE id = '00aec99c-f466-4d34-9c89-e89f1e7dbcea';

-- Djo (e14e7635-eabe-4da7-9d42-8499b3603aa8)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@djotime',
    facebook_url = 'https://www.facebook.com/djomusic',
    twitter_url = 'https://x.com/djotime',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@djotime', 'facebook', 'https://www.facebook.com/djomusic', 'x', 'https://x.com/djotime'),
    updated_at = NOW()
WHERE id = 'e14e7635-eabe-4da7-9d42-8499b3603aa8';

-- DMX (28b704de-682b-4b04-9b54-5564eb930d68)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@dmx',
    website_url = 'https://dmx-official.com/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@dmx', 'website', 'https://dmx-official.com/'),
    updated_at = NOW()
WHERE id = '28b704de-682b-4b04-9b54-5564eb930d68';

-- Doechii (80b48b88-a0ac-4644-8da2-72ba5ed05fb8)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/doechii/',
    facebook_url = 'https://www.facebook.com/iamdoechii',
    twitter_url = 'https://x.com/iamdoechii',
    youtube_url = 'https://www.youtube.com/@Doechii',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/doechii/', 'facebook', 'https://www.facebook.com/iamdoechii', 'x', 'https://x.com/iamdoechii', 'youtube', 'https://www.youtube.com/@Doechii'),
    updated_at = NOW()
WHERE id = '80b48b88-a0ac-4644-8da2-72ba5ed05fb8';

-- Dominic Fike (9f6cac91-7a2e-429f-94d8-bfc7de04d9db)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/dominicfike/',
    threads_url = 'https://www.threads.net/@dominicfike',
    facebook_url = 'https://www.facebook.com/dominicfike',
    twitter_url = 'https://x.com/dominicfike',
    youtube_url = 'https://www.youtube.com/@DominicFike',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/dominicfike/', 'threads', 'https://www.threads.net/@dominicfike', 'facebook', 'https://www.facebook.com/dominicfike', 'x', 'https://x.com/dominicfike', 'youtube', 'https://www.youtube.com/@DominicFike'),
    updated_at = NOW()
WHERE id = '9f6cac91-7a2e-429f-94d8-bfc7de04d9db';

-- Dominique Cerejo (fcdbf5a7-22e7-4824-932c-ea1b4ecbd1aa)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/dominiquecerejo/',
    threads_url = 'https://www.threads.net/@dominiquecerejo',
    facebook_url = 'https://www.facebook.com/DominiqueCerejoMusic',
    twitter_url = 'https://x.com/domcerejo',
    youtube_url = 'https://www.youtube.com/@DominiqueCerejo',
    website_url = 'https://linktr.ee/dominiquecerejo',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/dominiquecerejo/', 'threads', 'https://www.threads.net/@dominiquecerejo', 'facebook', 'https://www.facebook.com/DominiqueCerejoMusic', 'x', 'https://x.com/domcerejo', 'youtube', 'https://www.youtube.com/@DominiqueCerejo', 'website', 'https://linktr.ee/dominiquecerejo'),
    updated_at = NOW()
WHERE id = 'fcdbf5a7-22e7-4824-932c-ea1b4ecbd1aa';

-- Don Henley (9d2c0cd4-332b-4e14-81c5-3968cc02236a)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/donhenley/',
    threads_url = 'https://www.threads.net/@donhenley',
    facebook_url = 'https://www.facebook.com/DonHenley',
    twitter_url = 'https://x.com/donhenley',
    youtube_url = 'https://www.youtube.com/@DonHenleyOfficial',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/donhenley/', 'threads', 'https://www.threads.net/@donhenley', 'facebook', 'https://www.facebook.com/DonHenley', 'x', 'https://x.com/donhenley', 'youtube', 'https://www.youtube.com/@DonHenleyOfficial'),
    updated_at = NOW()
WHERE id = '9d2c0cd4-332b-4e14-81c5-3968cc02236a';

-- Don Toliver (673bd2b1-c80e-464a-944d-34670b02aef7)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/dontoliver/',
    threads_url = 'https://www.threads.net/@dontoliver',
    facebook_url = 'https://www.facebook.com/DonToliver',
    twitter_url = 'https://x.com/DonToliver',
    youtube_url = 'https://www.youtube.com/@DonToliver',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/dontoliver/', 'threads', 'https://www.threads.net/@dontoliver', 'facebook', 'https://www.facebook.com/DonToliver', 'x', 'https://x.com/DonToliver', 'youtube', 'https://www.youtube.com/@DonToliver'),
    updated_at = NOW()
WHERE id = '673bd2b1-c80e-464a-944d-34670b02aef7';

-- Dove Ellis (ebcfbee8-c6ce-4d67-9395-d132e63d4128)
UPDATE public.artists
SET
    facebook_url = 'https://www.facebook.com/doveellismusic',
    twitter_url = 'https://x.com/doveellis',
    youtube_url = 'https://www.youtube.com/@doveellis',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('facebook', 'https://www.facebook.com/doveellismusic', 'x', 'https://x.com/doveellis', 'youtube', 'https://www.youtube.com/@doveellis'),
    updated_at = NOW()
WHERE id = 'ebcfbee8-c6ce-4d67-9395-d132e63d4128';

-- Drake (320c9cfc-218e-449f-bf3b-ac40c3899605)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@champagnepapi',
    facebook_url = 'https://www.facebook.com/Drake',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@champagnepapi', 'facebook', 'https://www.facebook.com/Drake'),
    updated_at = NOW()
WHERE id = '320c9cfc-218e-449f-bf3b-ac40c3899605';

-- Duncan Laurence (ebecfa55-7b5f-4f12-a82e-a770b1d52c6d)
UPDATE public.artists
SET
    facebook_url = 'https://www.facebook.com/itsduncanlaurence',
    twitter_url = 'https://x.com/dunclaurence',
    youtube_url = 'https://www.youtube.com/@DuncanLaurence',
    website_url = 'https://duncanlaurence.nl/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('facebook', 'https://www.facebook.com/itsduncanlaurence', 'x', 'https://x.com/dunclaurence', 'youtube', 'https://www.youtube.com/@DuncanLaurence', 'website', 'https://duncanlaurence.nl/'),
    updated_at = NOW()
WHERE id = 'ebecfa55-7b5f-4f12-a82e-a770b1d52c6d';

-- Duran Duran (d9406024-b690-4c7a-9a6b-826ea09d3c55)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/duranduran/',
    facebook_url = 'https://www.facebook.com/duranduran',
    twitter_url = 'https://x.com/duranduran',
    youtube_url = 'https://www.youtube.com/@duranduran',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/duranduran/', 'facebook', 'https://www.facebook.com/duranduran', 'x', 'https://x.com/duranduran', 'youtube', 'https://www.youtube.com/@duranduran'),
    updated_at = NOW()
WHERE id = 'd9406024-b690-4c7a-9a6b-826ea09d3c55';

-- Dylan Gossett (a974ae95-a7d4-48e8-a6a3-e7bd4a362d97)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@dylangossett',
    facebook_url = 'https://www.facebook.com/dylangossettmusic',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@dylangossett', 'facebook', 'https://www.facebook.com/dylangossettmusic'),
    updated_at = NOW()
WHERE id = 'a974ae95-a7d4-48e8-a6a3-e7bd4a362d97';

-- Eagles (36a40987-ecbd-4d13-b3bd-56ca60d6254e)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/eaglesband/',
    threads_url = 'https://www.threads.net/@eaglesband',
    facebook_url = 'https://www.facebook.com/EaglesBand',
    twitter_url = 'https://x.com/TheEaglesBand',
    youtube_url = 'https://www.youtube.com/@eagles',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/eaglesband/', 'threads', 'https://www.threads.net/@eaglesband', 'facebook', 'https://www.facebook.com/EaglesBand', 'x', 'https://x.com/TheEaglesBand', 'youtube', 'https://www.youtube.com/@eagles'),
    updated_at = NOW()
WHERE id = '36a40987-ecbd-4d13-b3bd-56ca60d6254e';

-- Earth, Wind & Fire (2dd5a3e7-7206-4b4d-8550-2f8f57035e99)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/earthwindandfire/',
    facebook_url = 'https://www.facebook.com/EarthWindandFire',
    twitter_url = 'https://x.com/EarthWindFire',
    youtube_url = 'https://www.youtube.com/@earthwindandfire',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/earthwindandfire/', 'facebook', 'https://www.facebook.com/EarthWindandFire', 'x', 'https://x.com/EarthWindFire', 'youtube', 'https://www.youtube.com/@earthwindandfire'),
    updated_at = NOW()
WHERE id = '2dd5a3e7-7206-4b4d-8550-2f8f57035e99';

-- Ecca Vandal (cd616826-815f-4661-bc66-be17cc8f208c)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/eccavandal/',
    facebook_url = 'https://www.facebook.com/eccavandal',
    twitter_url = 'https://x.com/eccavandal',
    youtube_url = 'https://www.youtube.com/@eccavandal',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/eccavandal/', 'facebook', 'https://www.facebook.com/eccavandal', 'x', 'https://x.com/eccavandal', 'youtube', 'https://www.youtube.com/@eccavandal'),
    updated_at = NOW()
WHERE id = 'cd616826-815f-4661-bc66-be17cc8f208c';

-- Editors (2adbb3f5-1d48-4a1a-bd34-8fc5ea3def88)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/editorsofficial/',
    facebook_url = 'https://www.facebook.com/editorsmusic',
    twitter_url = 'https://x.com/editorsofficial',
    youtube_url = 'https://www.youtube.com/@editorsofficial',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/editorsofficial/', 'facebook', 'https://www.facebook.com/editorsmusic', 'x', 'https://x.com/editorsofficial', 'youtube', 'https://www.youtube.com/@editorsofficial'),
    updated_at = NOW()
WHERE id = '2adbb3f5-1d48-4a1a-bd34-8fc5ea3def88';

-- Edward Sharpe & The Magnetic Zeros (1c9e2fdf-f830-4126-95d9-8326101bbfbe)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/edwardsharpe/',
    threads_url = 'https://www.threads.net/@edwardsharpe',
    facebook_url = 'https://www.facebook.com/themagneticzeros',
    twitter_url = 'https://x.com/EdwardSharpe',
    youtube_url = 'https://www.youtube.com/@edwardsharpe',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/edwardsharpe/', 'threads', 'https://www.threads.net/@edwardsharpe', 'facebook', 'https://www.facebook.com/themagneticzeros', 'x', 'https://x.com/EdwardSharpe', 'youtube', 'https://www.youtube.com/@edwardsharpe'),
    updated_at = NOW()
WHERE id = '1c9e2fdf-f830-4126-95d9-8326101bbfbe';

-- Ella Eyre (d493ec51-0f2f-46e9-a7be-1c58f8b4db60)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/ellaeyre/',
    facebook_url = 'https://www.facebook.com/thisisella',
    twitter_url = 'https://x.com/EllaEyre',
    youtube_url = 'https://www.youtube.com/@EllaEyre',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/ellaeyre/', 'facebook', 'https://www.facebook.com/thisisella', 'x', 'https://x.com/EllaEyre', 'youtube', 'https://www.youtube.com/@EllaEyre'),
    updated_at = NOW()
WHERE id = 'd493ec51-0f2f-46e9-a7be-1c58f8b4db60';

-- Ella Henderson (9d3c744b-5349-40e2-b3bc-a990169c77be)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/ellahenderson/',
    facebook_url = 'https://www.facebook.com/ellahendersonmusic',
    twitter_url = 'https://x.com/EllaHenderson',
    youtube_url = 'https://www.youtube.com/@EllaHenderson',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/ellahenderson/', 'facebook', 'https://www.facebook.com/ellahendersonmusic', 'x', 'https://x.com/EllaHenderson', 'youtube', 'https://www.youtube.com/@EllaHenderson'),
    updated_at = NOW()
WHERE id = '9d3c744b-5349-40e2-b3bc-a990169c77be';

-- Ella Langley (665ea47f-b945-476d-bb7f-2b71aa7681e7)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/ellalangleymusic/',
    facebook_url = 'https://www.facebook.com/ellalangleymusic',
    twitter_url = 'https://x.com/ellalangleymsc',
    youtube_url = 'https://www.youtube.com/@ellalangleymusic',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/ellalangleymusic/', 'facebook', 'https://www.facebook.com/ellalangleymusic', 'x', 'https://x.com/ellalangleymsc', 'youtube', 'https://www.youtube.com/@ellalangleymusic'),
    updated_at = NOW()
WHERE id = '665ea47f-b945-476d-bb7f-2b71aa7681e7';

-- Ella Mai (9df7c329-55ff-4c98-9a02-ba2d58bc69a0)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@ellamai',
    twitter_url = 'https://x.com/ellamai',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@ellamai', 'x', 'https://x.com/ellamai'),
    updated_at = NOW()
WHERE id = '9df7c329-55ff-4c98-9a02-ba2d58bc69a0';

-- Ellie Rowsell (7adc71ce-90e3-448e-b69b-86661efe488a)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/ellierowsell/',
    threads_url = 'https://www.threads.net/@ellierowsell',
    facebook_url = 'https://www.facebook.com/wolfalicemusic',
    twitter_url = 'https://x.com/wolfalicemusic',
    youtube_url = 'https://www.youtube.com/@wolfalice',
    website_url = 'https://wolfalice.co.uk/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/ellierowsell/', 'threads', 'https://www.threads.net/@ellierowsell', 'facebook', 'https://www.facebook.com/wolfalicemusic', 'x', 'https://x.com/wolfalicemusic', 'youtube', 'https://www.youtube.com/@wolfalice', 'website', 'https://wolfalice.co.uk/'),
    updated_at = NOW()
WHERE id = '7adc71ce-90e3-448e-b69b-86661efe488a';

-- Ellisar (26dbfce3-c137-425b-bd65-7d87d54f1264)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@ellisarhamdan',
    facebook_url = 'https://www.facebook.com/ellisarfanpage',
    twitter_url = 'https://x.com/ellisar_',
    youtube_url = 'https://www.youtube.com/@Ellisar',
    website_url = 'https://linktr.ee/ellisar',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@ellisarhamdan', 'facebook', 'https://www.facebook.com/ellisarfanpage', 'x', 'https://x.com/ellisar_', 'youtube', 'https://www.youtube.com/@Ellisar', 'website', 'https://linktr.ee/ellisar'),
    updated_at = NOW()
WHERE id = '26dbfce3-c137-425b-bd65-7d87d54f1264';

-- Elvis Presley (df71a40d-975d-486b-b0cc-0423bc9c17a7)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@elvis',
    twitter_url = 'https://x.com/ElvisPresley',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@elvis', 'x', 'https://x.com/ElvisPresley'),
    updated_at = NOW()
WHERE id = 'df71a40d-975d-486b-b0cc-0423bc9c17a7';

-- Empire Of The Sun (91675b4e-8d3e-405a-b533-d08a8abc5791)
UPDATE public.artists
SET
    facebook_url = 'https://www.facebook.com/empireofthesun',
    twitter_url = 'https://x.com/EmpireOfTheSun',
    youtube_url = 'https://www.youtube.com/@empireofthesun',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('facebook', 'https://www.facebook.com/empireofthesun', 'x', 'https://x.com/EmpireOfTheSun', 'youtube', 'https://www.youtube.com/@empireofthesun'),
    updated_at = NOW()
WHERE id = '91675b4e-8d3e-405a-b533-d08a8abc5791';

-- En Vogue (16e99b78-d39b-4986-bd5a-c98398874ea4)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@envoguemusic',
    twitter_url = 'https://x.com/EnVogueMusic',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@envoguemusic', 'x', 'https://x.com/EnVogueMusic'),
    updated_at = NOW()
WHERE id = '16e99b78-d39b-4986-bd5a-c98398874ea4';

-- English Teacher (92f5aae8-c675-4589-b95b-f40cbd1d4213)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@englishteacherband',
    twitter_url = 'https://x.com/Englishteacxh',
    youtube_url = 'https://www.youtube.com/@englishteacher',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@englishteacherband', 'x', 'https://x.com/Englishteacxh', 'youtube', 'https://www.youtube.com/@englishteacher'),
    updated_at = NOW()
WHERE id = '92f5aae8-c675-4589-b95b-f40cbd1d4213';

-- Eric Clapton (b39c0525-441c-42a1-98a2-d17722831c16)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/ericclapton/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/ericclapton/'),
    updated_at = NOW()
WHERE id = 'b39c0525-441c-42a1-98a2-d17722831c16';

-- Erykah Badu (178f2669-af6d-47f6-9cca-0a704ca48e79)
UPDATE public.artists
SET
    twitter_url = 'https://x.com/fatbellybella',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('x', 'https://x.com/fatbellybella'),
    updated_at = NOW()
WHERE id = '178f2669-af6d-47f6-9cca-0a704ca48e79';

-- Estelle (8064636c-bc68-415f-831c-66f238707b9c)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/estelledarlings/',
    facebook_url = 'https://www.facebook.com/Estelle',
    twitter_url = 'https://x.com/EstelleDarlings',
    youtube_url = 'https://www.youtube.com/@estelle',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/estelledarlings/', 'facebook', 'https://www.facebook.com/Estelle', 'x', 'https://x.com/EstelleDarlings', 'youtube', 'https://www.youtube.com/@estelle'),
    updated_at = NOW()
WHERE id = '8064636c-bc68-415f-831c-66f238707b9c';

-- Etta James (c5399100-fa1b-4fbe-8150-0c4f5f60f3d6)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@ettajamesofficial',
    twitter_url = 'https://x.com/EttaJames',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@ettajamesofficial', 'x', 'https://x.com/EttaJames'),
    updated_at = NOW()
WHERE id = 'c5399100-fa1b-4fbe-8150-0c4f5f60f3d6';

-- Eurythmics (a5a1edc2-afea-4d0c-8a87-5f2031af8d01)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@eurythmicsmusic',
    facebook_url = 'https://www.facebook.com/eurythmics',
    youtube_url = 'https://www.youtube.com/@eurythmics',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@eurythmicsmusic', 'facebook', 'https://www.facebook.com/eurythmics', 'youtube', 'https://www.youtube.com/@eurythmics'),
    updated_at = NOW()
WHERE id = 'a5a1edc2-afea-4d0c-8a87-5f2031af8d01';

-- Faith Evans (e1ec7527-4665-4247-bf07-76a684acdbc8)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@therealfaithevans',
    twitter_url = 'https://x.com/faithevans',
    youtube_url = 'https://www.youtube.com/@FaithEvans',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@therealfaithevans', 'x', 'https://x.com/faithevans', 'youtube', 'https://www.youtube.com/@FaithEvans'),
    updated_at = NOW()
WHERE id = 'e1ec7527-4665-4247-bf07-76a684acdbc8';

-- Faith Hill (d1fa667e-78e0-4afa-ac0d-87c19b9e545c)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/faithhill/',
    threads_url = 'https://www.threads.net/@faithhill',
    twitter_url = 'https://x.com/FaithHill',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/faithhill/', 'threads', 'https://www.threads.net/@faithhill', 'x', 'https://x.com/FaithHill'),
    updated_at = NOW()
WHERE id = 'd1fa667e-78e0-4afa-ac0d-87c19b9e545c';

-- Fall Out Boy (f63638d9-f2f1-4e2b-b4ed-0c5eaeb09cfb)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@falloutboy',
    youtube_url = 'https://www.youtube.com/@falloutboy',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@falloutboy', 'youtube', 'https://www.youtube.com/@falloutboy'),
    updated_at = NOW()
WHERE id = 'f63638d9-f2f1-4e2b-b4ed-0c5eaeb09cfb';

-- Fantasia (808e833c-18c3-4eb4-b721-78aa485a29c3)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/tasiasword/',
    threads_url = 'https://www.threads.net/@tasiasword',
    facebook_url = 'https://www.facebook.com/Fantasia',
    twitter_url = 'https://x.com/TasiasWord',
    youtube_url = 'https://www.youtube.com/@fantasiabarrino',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/tasiasword/', 'threads', 'https://www.threads.net/@tasiasword', 'facebook', 'https://www.facebook.com/Fantasia', 'x', 'https://x.com/TasiasWord', 'youtube', 'https://www.youtube.com/@fantasiabarrino'),
    updated_at = NOW()
WHERE id = '808e833c-18c3-4eb4-b721-78aa485a29c3';

-- Farhan Akhtar (cddedb5a-3a0b-4530-a01c-80c04e0e45cc)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@faroutakhtar',
    facebook_url = 'https://www.facebook.com/farhanakhtarlive',
    youtube_url = 'https://www.youtube.com/@FarhanAkhtarLive',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@faroutakhtar', 'facebook', 'https://www.facebook.com/farhanakhtarlive', 'youtube', 'https://www.youtube.com/@FarhanAkhtarLive'),
    updated_at = NOW()
WHERE id = 'cddedb5a-3a0b-4530-a01c-80c04e0e45cc';

-- Feist (7b319548-6bd5-47bc-a81e-7b76d4e3fb25)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/feistmusic/',
    threads_url = 'https://www.threads.net/@feistmusic',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/feistmusic/', 'threads', 'https://www.threads.net/@feistmusic'),
    updated_at = NOW()
WHERE id = '7b319548-6bd5-47bc-a81e-7b76d4e3fb25';

-- Fiona Apple (afc34226-1a11-4c45-8dc3-e1235efc4f8e)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/fionaapple/',
    threads_url = 'https://www.threads.net/@fionaapple',
    facebook_url = 'https://www.facebook.com/fionaapple',
    twitter_url = 'https://x.com/FionaApple',
    youtube_url = 'https://www.youtube.com/@fionaapple',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/fionaapple/', 'threads', 'https://www.threads.net/@fionaapple', 'facebook', 'https://www.facebook.com/fionaapple', 'x', 'https://x.com/FionaApple', 'youtube', 'https://www.youtube.com/@fionaapple'),
    updated_at = NOW()
WHERE id = 'afc34226-1a11-4c45-8dc3-e1235efc4f8e';

-- Fleet Foxes (11f10259-4013-406d-b2e1-8688c2790429)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@fleetfoxes',
    twitter_url = 'https://x.com/fleetfoxes',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@fleetfoxes', 'x', 'https://x.com/fleetfoxes'),
    updated_at = NOW()
WHERE id = '11f10259-4013-406d-b2e1-8688c2790429';

-- Fleetwood Mac (5370b06c-0310-4e04-9e51-031e57466a47)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@fleetwoodmac',
    twitter_url = 'https://x.com/fleetwoodmac',
    youtube_url = 'https://www.youtube.com/@FleetwoodMac',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@fleetwoodmac', 'x', 'https://x.com/fleetwoodmac', 'youtube', 'https://www.youtube.com/@FleetwoodMac'),
    updated_at = NOW()
WHERE id = '5370b06c-0310-4e04-9e51-031e57466a47';

-- Floating Points (06f0f25e-cb1f-4b21-bdf4-b50a56285b19)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/floatingpoints/',
    threads_url = 'https://www.threads.net/@floatingpoints',
    facebook_url = 'https://www.facebook.com/floatingpoints',
    twitter_url = 'https://x.com/floatingpoints',
    youtube_url = 'https://www.youtube.com/@floatingpoints',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/floatingpoints/', 'threads', 'https://www.threads.net/@floatingpoints', 'facebook', 'https://www.facebook.com/floatingpoints', 'x', 'https://x.com/floatingpoints', 'youtube', 'https://www.youtube.com/@floatingpoints'),
    updated_at = NOW()
WHERE id = '06f0f25e-cb1f-4b21-bdf4-b50a56285b19';

-- Florence + The Machine (87f7f6a3-f0be-469b-83cb-1051bf5972c3)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/florenceandthemachine/',
    threads_url = 'https://www.threads.net/@florenceandthemachine',
    facebook_url = 'https://www.facebook.com/florenceandthemachine',
    twitter_url = 'https://x.com/florencemachine',
    youtube_url = 'https://www.youtube.com/@florenceandthemachine',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/florenceandthemachine/', 'threads', 'https://www.threads.net/@florenceandthemachine', 'facebook', 'https://www.facebook.com/florenceandthemachine', 'x', 'https://x.com/florencemachine', 'youtube', 'https://www.youtube.com/@florenceandthemachine'),
    updated_at = NOW()
WHERE id = '87f7f6a3-f0be-469b-83cb-1051bf5972c3';

-- Florence Welch (f5be4215-b2a2-4a2e-b71d-91c6f2b4f6fa)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/florence/',
    threads_url = 'https://www.threads.net/@florence',
    facebook_url = 'https://www.facebook.com/florenceandthemachine',
    twitter_url = 'https://x.com/florencemachine',
    youtube_url = 'https://www.youtube.com/@florenceandthemachine',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/florence/', 'threads', 'https://www.threads.net/@florence', 'facebook', 'https://www.facebook.com/florenceandthemachine', 'x', 'https://x.com/florencemachine', 'youtube', 'https://www.youtube.com/@florenceandthemachine'),
    updated_at = NOW()
WHERE id = 'f5be4215-b2a2-4a2e-b71d-91c6f2b4f6fa';

-- Foals (e5be861b-d859-48a8-bdcd-c0c6de1f07e4)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/foals/',
    threads_url = 'https://www.threads.net/@foals',
    facebook_url = 'https://www.facebook.com/Foals',
    twitter_url = 'https://x.com/foals',
    youtube_url = 'https://www.youtube.com/@foals',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/foals/', 'threads', 'https://www.threads.net/@foals', 'facebook', 'https://www.facebook.com/Foals', 'x', 'https://x.com/foals', 'youtube', 'https://www.youtube.com/@foals'),
    updated_at = NOW()
WHERE id = 'e5be861b-d859-48a8-bdcd-c0c6de1f07e4';

-- Fontaines D.C. (668c39fc-401a-4393-9a33-ed3475ebf6f5)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/fontainesband/',
    threads_url = 'https://www.threads.net/@fontainesband',
    facebook_url = 'https://www.facebook.com/fontainesband',
    twitter_url = 'https://x.com/fontainesdublin',
    youtube_url = 'https://www.youtube.com/@fontainesdc',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/fontainesband/', 'threads', 'https://www.threads.net/@fontainesband', 'facebook', 'https://www.facebook.com/fontainesband', 'x', 'https://x.com/fontainesdublin', 'youtube', 'https://www.youtube.com/@fontainesdc'),
    updated_at = NOW()
WHERE id = '668c39fc-401a-4393-9a33-ed3475ebf6f5';

-- Foreigner (702e33f1-0e19-4636-818a-5546794112b5)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/foreignerlive/',
    threads_url = 'https://www.threads.net/@foreignerlive',
    facebook_url = 'https://www.facebook.com/Foreigner',
    twitter_url = 'https://x.com/ForeignerMusic',
    youtube_url = 'https://www.youtube.com/@foreignerlive',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/foreignerlive/', 'threads', 'https://www.threads.net/@foreignerlive', 'facebook', 'https://www.facebook.com/Foreigner', 'x', 'https://x.com/ForeignerMusic', 'youtube', 'https://www.youtube.com/@foreignerlive'),
    updated_at = NOW()
WHERE id = '702e33f1-0e19-4636-818a-5546794112b5';

-- Four Tet (2429361f-9d48-4332-8c16-56c3220dfb34)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@fourtetkieran',
    facebook_url = 'https://www.facebook.com/FourTetKieran',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@fourtetkieran', 'facebook', 'https://www.facebook.com/FourTetKieran'),
    updated_at = NOW()
WHERE id = '2429361f-9d48-4332-8c16-56c3220dfb34';

-- Four Tops (889b176a-bccc-4921-97bf-cbe10d22e979)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/fourtopsofficial/',
    threads_url = 'https://www.threads.net/@fourtopsofficial',
    facebook_url = 'https://www.facebook.com/FourTopsOfficial',
    twitter_url = 'https://x.com/FourTops',
    youtube_url = 'https://www.youtube.com/@FourTopsOfficial',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/fourtopsofficial/', 'threads', 'https://www.threads.net/@fourtopsofficial', 'facebook', 'https://www.facebook.com/FourTopsOfficial', 'x', 'https://x.com/FourTops', 'youtube', 'https://www.youtube.com/@FourTopsOfficial'),
    updated_at = NOW()
WHERE id = '889b176a-bccc-4921-97bf-cbe10d22e979';

-- Frank Ocean (9caaa0fa-f19c-432f-989f-ef5cd13c87d4)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/blonded/',
    facebook_url = 'https://www.facebook.com/blonded',
    twitter_url = 'https://x.com/frank_ocean',
    youtube_url = 'https://www.youtube.com/@frank_ocean',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/blonded/', 'facebook', 'https://www.facebook.com/blonded', 'x', 'https://x.com/frank_ocean', 'youtube', 'https://www.youtube.com/@frank_ocean'),
    updated_at = NOW()
WHERE id = '9caaa0fa-f19c-432f-989f-ef5cd13c87d4';

-- Freddie Mercury (1b7c6cc9-5cf6-4769-aa64-1bb926a075f0)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@freddiemercury',
    youtube_url = 'https://www.youtube.com/@FreddieMercuryOfficial',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@freddiemercury', 'youtube', 'https://www.youtube.com/@FreddieMercuryOfficial'),
    updated_at = NOW()
WHERE id = '1b7c6cc9-5cf6-4769-aa64-1bb926a075f0';

-- Freya Ridings (72283fe4-a72c-4c06-890f-5d4d6769665e)
UPDATE public.artists
SET
    twitter_url = 'https://x.com/FreyaRidings',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('x', 'https://x.com/FreyaRidings'),
    updated_at = NOW()
WHERE id = '72283fe4-a72c-4c06-890f-5d4d6769665e';

-- G-Eazy (aa929908-4e00-4cf6-a98c-80d00d79a7ea)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@g_eazy',
    youtube_url = 'https://www.youtube.com/@GEazyMusic',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@g_eazy', 'youtube', 'https://www.youtube.com/@GEazyMusic'),
    updated_at = NOW()
WHERE id = 'aa929908-4e00-4cf6-a98c-80d00d79a7ea';

-- Gabrielle Aplin (a6654eef-976f-41be-a0fb-0b147d158b34)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@gabrielleaplin',
    twitter_url = 'https://x.com/GabrielleAplin',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@gabrielleaplin', 'x', 'https://x.com/GabrielleAplin'),
    updated_at = NOW()
WHERE id = 'a6654eef-976f-41be-a0fb-0b147d158b34';

-- George Ezra (08268101-e5b2-4474-8609-e419edee17cb)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/george_ezra/',
    threads_url = 'https://www.threads.net/@george_ezra',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/george_ezra/', 'threads', 'https://www.threads.net/@george_ezra'),
    updated_at = NOW()
WHERE id = '08268101-e5b2-4474-8609-e419edee17cb';

-- Geri Halliwell (4e527fa0-6051-499b-8c44-b0561a113268)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/gerihalliwellhorner/',
    threads_url = 'https://www.threads.net/@gerihalliwellhorner',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/gerihalliwellhorner/', 'threads', 'https://www.threads.net/@gerihalliwellhorner'),
    updated_at = NOW()
WHERE id = '4e527fa0-6051-499b-8c44-b0561a113268';

-- Glenn Frey (a38b5178-2039-4bb5-b9bd-161339c4790f)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@officialglennfrey',
    twitter_url = 'https://x.com/GlennFreyEagles',
    youtube_url = 'https://www.youtube.com/@GlennFreyOfficial',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@officialglennfrey', 'x', 'https://x.com/GlennFreyEagles', 'youtube', 'https://www.youtube.com/@GlennFreyOfficial'),
    updated_at = NOW()
WHERE id = 'a38b5178-2039-4bb5-b9bd-161339c4790f';

-- GloRilla (09d0dc1d-cd18-4a9c-b0ff-2b80011f076d)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@glorillapimp',
    facebook_url = 'https://www.facebook.com/glorillamhm',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@glorillapimp', 'facebook', 'https://www.facebook.com/glorillamhm'),
    updated_at = NOW()
WHERE id = '09d0dc1d-cd18-4a9c-b0ff-2b80011f076d';

-- Good Neighbours (c934b6cb-2eb0-47ca-abf9-7a44be761900)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@wearegoodneighbours',
    youtube_url = 'https://www.youtube.com/@goodneighboursmusic',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@wearegoodneighbours', 'youtube', 'https://www.youtube.com/@goodneighboursmusic'),
    updated_at = NOW()
WHERE id = 'c934b6cb-2eb0-47ca-abf9-7a44be761900';

-- Graham Coxon (41723d9c-26e5-44e8-9f74-4dd3266a4a2c)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/grahamcoxon/',
    threads_url = 'https://www.threads.net/@grahamcoxon',
    twitter_url = 'https://x.com/grahamcoxon',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/grahamcoxon/', 'threads', 'https://www.threads.net/@grahamcoxon', 'x', 'https://x.com/grahamcoxon'),
    updated_at = NOW()
WHERE id = '41723d9c-26e5-44e8-9f74-4dd3266a4a2c';

-- grentperez (a18b6632-3273-485d-9be4-7f969a15ca55)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/grentperez/',
    youtube_url = 'https://www.youtube.com/@grentperez',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/grentperez/', 'youtube', 'https://www.youtube.com/@grentperez'),
    updated_at = NOW()
WHERE id = 'a18b6632-3273-485d-9be4-7f969a15ca55';

-- Griff (70d0bc9b-a839-4adf-bd2f-ae8b6c96fd5e)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@wiffygriffy',
    twitter_url = 'https://x.com/wiffygriff',
    youtube_url = 'https://www.youtube.com/@wiffygriff',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@wiffygriffy', 'x', 'https://x.com/wiffygriff', 'youtube', 'https://www.youtube.com/@wiffygriff'),
    updated_at = NOW()
WHERE id = '70d0bc9b-a839-4adf-bd2f-ae8b6c96fd5e';

-- Grizzly Bear (857bfba9-5e58-4ac5-9b22-9a4bb2770bc9)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@grizzlybear',
    facebook_url = 'https://www.facebook.com/grizzlybear',
    twitter_url = 'https://x.com/grizzlybear',
    youtube_url = 'https://www.youtube.com/@grizzlybear',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@grizzlybear', 'facebook', 'https://www.facebook.com/grizzlybear', 'x', 'https://x.com/grizzlybear', 'youtube', 'https://www.youtube.com/@grizzlybear'),
    updated_at = NOW()
WHERE id = '857bfba9-5e58-4ac5-9b22-9a4bb2770bc9';

-- Guided By Voices (66cef305-e08a-40e8-ac8b-7acedc585d46)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/guidedbyvoices/',
    threads_url = 'https://www.threads.net/@guidedbyvoices',
    facebook_url = 'https://www.facebook.com/GBVGBV',
    twitter_url = 'https://x.com/GBV',
    youtube_url = 'https://www.youtube.com/@guidedbyvoices',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/guidedbyvoices/', 'threads', 'https://www.threads.net/@guidedbyvoices', 'facebook', 'https://www.facebook.com/GBVGBV', 'x', 'https://x.com/GBV', 'youtube', 'https://www.youtube.com/@guidedbyvoices'),
    updated_at = NOW()
WHERE id = '66cef305-e08a-40e8-ac8b-7acedc585d46';

-- Gulzar (2fde2e48-b701-4037-af21-0dd978964810)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/gulzar.official/',
    threads_url = 'https://www.threads.net/@gulzar.official',
    facebook_url = 'https://www.facebook.com/GulzarPoetry',
    twitter_url = 'https://x.com/GulzarPoetry',
    youtube_url = 'https://www.youtube.com/@GulzarOfficial',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/gulzar.official/', 'threads', 'https://www.threads.net/@gulzar.official', 'facebook', 'https://www.facebook.com/GulzarPoetry', 'x', 'https://x.com/GulzarPoetry', 'youtube', 'https://www.youtube.com/@GulzarOfficial'),
    updated_at = NOW()
WHERE id = '2fde2e48-b701-4037-af21-0dd978964810';

-- Haricharan (a082320d-58c4-4926-a709-f5a8672e596a)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/haricharanmusic/',
    threads_url = 'https://www.threads.net/@haricharanmusic',
    youtube_url = 'https://www.youtube.com/@haricharanmusic',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/haricharanmusic/', 'threads', 'https://www.threads.net/@haricharanmusic', 'youtube', 'https://www.youtube.com/@haricharanmusic'),
    updated_at = NOW()
WHERE id = 'a082320d-58c4-4926-a709-f5a8672e596a';

-- Hariharan (1b598f61-99e7-449f-84a1-ad6bcc77d1e6)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/singerhariharana/',
    threads_url = 'https://www.threads.net/@singerhariharana',
    facebook_url = 'https://www.facebook.com/singerhariharan',
    twitter_url = 'https://x.com/SingerHariharan',
    youtube_url = 'https://www.youtube.com/@SingerHariharan',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/singerhariharana/', 'threads', 'https://www.threads.net/@singerhariharana', 'facebook', 'https://www.facebook.com/singerhariharan', 'x', 'https://x.com/SingerHariharan', 'youtube', 'https://www.youtube.com/@SingerHariharan'),
    updated_at = NOW()
WHERE id = '1b598f61-99e7-449f-84a1-ad6bcc77d1e6';

-- Harris Jayaraj (9379c483-31b5-475b-959a-3607515f931e)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@jharrisjayaraj',
    youtube_url = 'https://www.youtube.com/@HarrisJayarajOfficial',
    website_url = 'https://linktr.ee/harrisjayaraj',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@jharrisjayaraj', 'youtube', 'https://www.youtube.com/@HarrisJayarajOfficial', 'website', 'https://linktr.ee/harrisjayaraj'),
    updated_at = NOW()
WHERE id = '9379c483-31b5-475b-959a-3607515f931e';

-- Harshavardhan Rameshwar (db6871eb-5476-4b9e-bd9b-8b78cccfc117)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@harshavardhan_rameshwar',
    facebook_url = 'https://www.facebook.com/harshavardhanrameshwar',
    twitter_url = 'https://x.com/harshrw_music',
    youtube_url = 'https://www.youtube.com/@HarshavardhanRameshwar',
    website_url = 'https://linktr.ee/harshavardhanrameshwar',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@harshavardhan_rameshwar', 'facebook', 'https://www.facebook.com/harshavardhanrameshwar', 'x', 'https://x.com/harshrw_music', 'youtube', 'https://www.youtube.com/@HarshavardhanRameshwar', 'website', 'https://linktr.ee/harshavardhanrameshwar'),
    updated_at = NOW()
WHERE id = 'db6871eb-5476-4b9e-bd9b-8b78cccfc117';

-- Harshdeep Kaur (c2a12ebe-ff7c-48ab-a8fc-b0d84668cfe8)
UPDATE public.artists
SET
    website_url = 'https://harshdeepkaur.com/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('website', 'https://harshdeepkaur.com/'),
    updated_at = NOW()
WHERE id = 'c2a12ebe-ff7c-48ab-a8fc-b0d84668cfe8';

-- Henry Moodie (6e80288b-3d17-4ef1-99dc-f9992077ac65)
UPDATE public.artists
SET
    facebook_url = 'https://www.facebook.com/henrymoodiemusic',
    twitter_url = 'https://x.com/henrymoodie',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('facebook', 'https://www.facebook.com/henrymoodiemusic', 'x', 'https://x.com/henrymoodie'),
    updated_at = NOW()
WHERE id = '6e80288b-3d17-4ef1-99dc-f9992077ac65';

-- Himesh Reshammiya (ed72f1a2-98c7-44b4-91cc-bcac631468a8)
UPDATE public.artists
SET
    twitter_url = 'https://x.com/HRMusikLimited',
    website_url = 'https://himeshreshammiya.in/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('x', 'https://x.com/HRMusikLimited', 'website', 'https://himeshreshammiya.in/'),
    updated_at = NOW()
WHERE id = 'ed72f1a2-98c7-44b4-91cc-bcac631468a8';

-- Holly Humberstone (61a824ef-3e75-4811-87f3-5a29b7da5d4d)
UPDATE public.artists
SET
    facebook_url = 'https://www.facebook.com/hollyhumberstonemusic',
    youtube_url = 'https://www.youtube.com/@hollyhumberstone',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('facebook', 'https://www.facebook.com/hollyhumberstonemusic', 'youtube', 'https://www.youtube.com/@hollyhumberstone'),
    updated_at = NOW()
WHERE id = '61a824ef-3e75-4811-87f3-5a29b7da5d4d';

-- Ice Cube (9c9642fc-9523-42ed-8b99-3914b9bf827d)
UPDATE public.artists
SET
    youtube_url = 'https://www.youtube.com/@IceCube',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('youtube', 'https://www.youtube.com/@IceCube'),
    updated_at = NOW()
WHERE id = '9c9642fc-9523-42ed-8b99-3914b9bf827d';

-- Ice Spice (17b18dbd-37c3-47a5-9a55-f26df2bc6142)
UPDATE public.artists
SET
    twitter_url = 'https://x.com/icespicee_',
    youtube_url = 'https://www.youtube.com/@IceSpice',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('x', 'https://x.com/icespicee_', 'youtube', 'https://www.youtube.com/@IceSpice'),
    updated_at = NOW()
WHERE id = '17b18dbd-37c3-47a5-9a55-f26df2bc6142';

-- Icona Pop (5418a7b3-e208-445b-b550-884d98eb06a9)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@iconapop',
    youtube_url = 'https://www.youtube.com/@iconapop',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@iconapop', 'youtube', 'https://www.youtube.com/@iconapop'),
    updated_at = NOW()
WHERE id = '5418a7b3-e208-445b-b550-884d98eb06a9';

-- Iggy Pop (e7cac554-f973-48e5-b3d5-b354ea5dd496)
UPDATE public.artists
SET
    twitter_url = 'https://x.com/IggyPop',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('x', 'https://x.com/IggyPop'),
    updated_at = NOW()
WHERE id = 'e7cac554-f973-48e5-b3d5-b354ea5dd496';

-- Ila Arun (5ad07691-6f6c-4f67-b7cd-34e9353de515)
UPDATE public.artists
SET
    facebook_url = 'https://www.facebook.com/ilaarunofficial',
    twitter_url = 'https://x.com/IlaArun2',
    youtube_url = 'https://www.youtube.com/@IlaArunOfficial',
    website_url = 'https://linktr.ee/ilaarun',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('facebook', 'https://www.facebook.com/ilaarunofficial', 'x', 'https://x.com/IlaArun2', 'youtube', 'https://www.youtube.com/@IlaArunOfficial', 'website', 'https://linktr.ee/ilaarun'),
    updated_at = NOW()
WHERE id = '5ad07691-6f6c-4f67-b7cd-34e9353de515';

-- Ingrid Michaelson (f20b9317-e8a9-41cb-a0c1-0ba3e924fedc)
UPDATE public.artists
SET
    twitter_url = 'https://x.com/ingridmusic',
    youtube_url = 'https://www.youtube.com/@ingridmichaelson',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('x', 'https://x.com/ingridmusic', 'youtube', 'https://www.youtube.com/@ingridmichaelson'),
    updated_at = NOW()
WHERE id = 'f20b9317-e8a9-41cb-a0c1-0ba3e924fedc';

-- Inner Circle (be2b8db4-efb8-4f75-8b62-4c2fff1e1d27)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/innercircleband/',
    threads_url = 'https://www.threads.net/@innercircleband',
    facebook_url = 'https://www.facebook.com/InnerCircleBandOfficial',
    twitter_url = 'https://x.com/InnerCircleBand',
    youtube_url = 'https://www.youtube.com/@innercircle',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/innercircleband/', 'threads', 'https://www.threads.net/@innercircleband', 'facebook', 'https://www.facebook.com/InnerCircleBandOfficial', 'x', 'https://x.com/InnerCircleBand', 'youtube', 'https://www.youtube.com/@innercircle'),
    updated_at = NOW()
WHERE id = 'be2b8db4-efb8-4f75-8b62-4c2fff1e1d27';

-- Interpol (44aad42e-6976-4fc2-ab6f-5c2cf84a126d)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@interpol',
    youtube_url = 'https://www.youtube.com/@interpolnyc',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@interpol', 'youtube', 'https://www.youtube.com/@interpolnyc'),
    updated_at = NOW()
WHERE id = '44aad42e-6976-4fc2-ab6f-5c2cf84a126d';

-- INXS (698ba7f2-51f7-416b-9a95-50d8242edbe0)
UPDATE public.artists
SET
    youtube_url = 'https://www.youtube.com/@INXS',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('youtube', 'https://www.youtube.com/@INXS'),
    updated_at = NOW()
WHERE id = '698ba7f2-51f7-416b-9a95-50d8242edbe0';

-- J. Cole (e739883b-0918-4e26-ac34-b7d0e88dcada)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@realcoleworld',
    website_url = 'https://dreamville.com/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@realcoleworld', 'website', 'https://dreamville.com/'),
    updated_at = NOW()
WHERE id = 'e739883b-0918-4e26-ac34-b7d0e88dcada';

-- Ja Rule (8f058b16-b3fc-4254-80a2-9772ca9c70f3)
UPDATE public.artists
SET
    facebook_url = 'https://www.facebook.com/JaRule',
    twitter_url = 'https://x.com/jarule',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('facebook', 'https://www.facebook.com/JaRule', 'x', 'https://x.com/jarule'),
    updated_at = NOW()
WHERE id = '8f058b16-b3fc-4254-80a2-9772ca9c70f3';

-- Jack Johnson (34d87450-09aa-41eb-aa1d-9d418e85c958)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/jackjohnson/',
    threads_url = 'https://www.threads.net/@jackjohnson',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/jackjohnson/', 'threads', 'https://www.threads.net/@jackjohnson'),
    updated_at = NOW()
WHERE id = '34d87450-09aa-41eb-aa1d-9d418e85c958';

-- Jagjit Singh (1e174e95-987b-4362-ba63-782a8ceb411c)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/jagjit_singh_official/',
    threads_url = 'https://www.threads.net/@jagjit_singh_official',
    facebook_url = 'https://www.facebook.com/JagjitSinghGhazalKing',
    twitter_url = 'https://x.com/JagjitSinghLeg',
    youtube_url = 'https://www.youtube.com/@JagjitSinghOfficial',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/jagjit_singh_official/', 'threads', 'https://www.threads.net/@jagjit_singh_official', 'facebook', 'https://www.facebook.com/JagjitSinghGhazalKing', 'x', 'https://x.com/JagjitSinghLeg', 'youtube', 'https://www.youtube.com/@JagjitSinghOfficial'),
    updated_at = NOW()
WHERE id = '1e174e95-987b-4362-ba63-782a8ceb411c';

-- James Morrison (7d8f572f-05eb-4a4b-b20f-1329f983b10f)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@jamesmorrisonok',
    twitter_url = 'https://x.com/JamesMorrisonOK',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@jamesmorrisonok', 'x', 'https://x.com/JamesMorrisonOK'),
    updated_at = NOW()
WHERE id = '7d8f572f-05eb-4a4b-b20f-1329f983b10f';

-- Jasleen Royal (6c9a4937-68f3-49bf-be7d-ecf07b397561)
UPDATE public.artists
SET
    website_url = 'https://jasleenroyal.com/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('website', 'https://jasleenroyal.com/'),
    updated_at = NOW()
WHERE id = '6c9a4937-68f3-49bf-be7d-ecf07b397561';

-- Jason Mraz (e0d802c8-6a5e-4728-b86d-8d0ea358ef6e)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/jason_mraz/',
    facebook_url = 'https://www.facebook.com/JasonMraz',
    twitter_url = 'https://x.com/jason_mraz',
    youtube_url = 'https://www.youtube.com/@jasonmraz',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/jason_mraz/', 'facebook', 'https://www.facebook.com/JasonMraz', 'x', 'https://x.com/jason_mraz', 'youtube', 'https://www.youtube.com/@jasonmraz'),
    updated_at = NOW()
WHERE id = 'e0d802c8-6a5e-4728-b86d-8d0ea358ef6e';

-- Jass Manak (232ac19e-ecd6-4045-a7dd-6c849be43adc)
UPDATE public.artists
SET
    twitter_url = 'https://x.com/jassmanak',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('x', 'https://x.com/jassmanak'),
    updated_at = NOW()
WHERE id = '232ac19e-ecd6-4045-a7dd-6c849be43adc';

-- Javed Bashir (e664f492-5519-433c-8790-d9ce2c0e7f8e)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@javedbashir544',
    website_url = 'https://linktr.ee/javedbashir',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@javedbashir544', 'website', 'https://linktr.ee/javedbashir'),
    updated_at = NOW()
WHERE id = 'e664f492-5519-433c-8790-d9ce2c0e7f8e';

-- Jeff Buckley (16b08692-ccb3-484c-8365-287b83ef1a6f)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@jeffbuckleymusic',
    youtube_url = 'https://www.youtube.com/@JeffBuckleyMusic',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@jeffbuckleymusic', 'youtube', 'https://www.youtube.com/@JeffBuckleyMusic'),
    updated_at = NOW()
WHERE id = '16b08692-ccb3-484c-8365-287b83ef1a6f';

-- Jennifer Hudson (ad96f5ef-3d84-4ff9-ac6c-c22792a7594d)
UPDATE public.artists
SET
    website_url = 'https://jenniferhudsonshow.com/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('website', 'https://jenniferhudsonshow.com/'),
    updated_at = NOW()
WHERE id = 'ad96f5ef-3d84-4ff9-ac6c-c22792a7594d';

-- Jennifer Nettles (e28612e3-e1b8-4745-b104-9afb3a2ceb6b)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@jennifernettles',
    twitter_url = 'https://x.com/JenniferNettles',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@jennifernettles', 'x', 'https://x.com/JenniferNettles'),
    updated_at = NOW()
WHERE id = 'e28612e3-e1b8-4745-b104-9afb3a2ceb6b';

-- Jeremy Zucker (dab101e3-0dcf-424e-ad99-1245a3315ce0)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@jeremyzucker',
    youtube_url = 'https://www.youtube.com/@jeremyzucker',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@jeremyzucker', 'youtube', 'https://www.youtube.com/@jeremyzucker'),
    updated_at = NOW()
WHERE id = 'dab101e3-0dcf-424e-ad99-1245a3315ce0';

-- Jess Glynne (6787da53-862e-4d29-89e3-d5142debc191)
UPDATE public.artists
SET
    youtube_url = 'https://www.youtube.com/@JessGlynne',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('youtube', 'https://www.youtube.com/@JessGlynne'),
    updated_at = NOW()
WHERE id = '6787da53-862e-4d29-89e3-d5142debc191';

-- Jewel (c9c1db8d-620a-4900-b8ed-91c035415e62)
UPDATE public.artists
SET
    twitter_url = 'https://x.com/jeweljk',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('x', 'https://x.com/jeweljk'),
    updated_at = NOW()
WHERE id = 'c9c1db8d-620a-4900-b8ed-91c035415e62';

-- JID (e706eaae-8eec-4590-aea3-4244eeaa29a3)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@jidsv',
    twitter_url = 'https://x.com/JIDsv',
    website_url = 'https://jidsv.com/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@jidsv', 'x', 'https://x.com/JIDsv', 'website', 'https://jidsv.com/'),
    updated_at = NOW()
WHERE id = 'e706eaae-8eec-4590-aea3-4244eeaa29a3';

-- Jimmy Cliff (f78076c9-c027-4ee0-b4ab-6be8aaf9315c)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@jimmycliff',
    youtube_url = 'https://www.youtube.com/@JimmyCliffOfficial',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@jimmycliff', 'youtube', 'https://www.youtube.com/@JimmyCliffOfficial'),
    updated_at = NOW()
WHERE id = 'f78076c9-c027-4ee0-b4ab-6be8aaf9315c';

-- Joe Cocker (a3576707-1996-44e2-abd1-d97f2a42cf79)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/joecockerofficial/',
    threads_url = 'https://www.threads.net/@joecockerofficial',
    twitter_url = 'https://x.com/JoeCocker',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/joecockerofficial/', 'threads', 'https://www.threads.net/@joecockerofficial', 'x', 'https://x.com/JoeCocker'),
    updated_at = NOW()
WHERE id = 'a3576707-1996-44e2-abd1-d97f2a42cf79';

-- Joi Barua (d23609a1-2008-4892-9de1-bb72b4706b7b)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@joibarua',
    twitter_url = 'https://x.com/joibarua',
    youtube_url = 'https://www.youtube.com/@JoiBaruaOfficial',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@joibarua', 'x', 'https://x.com/joibarua', 'youtube', 'https://www.youtube.com/@JoiBaruaOfficial'),
    updated_at = NOW()
WHERE id = 'd23609a1-2008-4892-9de1-bb72b4706b7b';

-- JoJo (a910e301-fdd5-47f6-8ee4-1fbd7285b67a)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/iamjojo/',
    facebook_url = 'https://www.facebook.com/iamjojo',
    twitter_url = 'https://x.com/iamjojo',
    youtube_url = 'https://www.youtube.com/@jojo',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/iamjojo/', 'facebook', 'https://www.facebook.com/iamjojo', 'x', 'https://x.com/iamjojo', 'youtube', 'https://www.youtube.com/@jojo'),
    updated_at = NOW()
WHERE id = 'a910e301-fdd5-47f6-8ee4-1fbd7285b67a';

-- José González (d2b28dbf-7171-4722-b7da-044f2be0e495)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/mrjosegonzalez/',
    threads_url = 'https://www.threads.net/@mrjosegonzalez',
    twitter_url = 'https://x.com/_JoseGonzalez_',
    youtube_url = 'https://www.youtube.com/@josegonzalez',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/mrjosegonzalez/', 'threads', 'https://www.threads.net/@mrjosegonzalez', 'x', 'https://x.com/_JoseGonzalez_', 'youtube', 'https://www.youtube.com/@josegonzalez'),
    updated_at = NOW()
WHERE id = 'd2b28dbf-7171-4722-b7da-044f2be0e495';

-- Journey (065b82e3-ae9c-41db-aaec-80f5e6510278)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@journeyofficial',
    youtube_url = 'https://www.youtube.com/@journey',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@journeyofficial', 'youtube', 'https://www.youtube.com/@journey'),
    updated_at = NOW()
WHERE id = '065b82e3-ae9c-41db-aaec-80f5e6510278';

-- Joy Division (0466b9ca-473c-4d91-af80-67119c9cd4e8)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@officialjoydivision',
    facebook_url = 'https://www.facebook.com/JoyDivisionOfficial',
    twitter_url = 'https://x.com/joydivision',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@officialjoydivision', 'facebook', 'https://www.facebook.com/JoyDivisionOfficial', 'x', 'https://x.com/joydivision'),
    updated_at = NOW()
WHERE id = '0466b9ca-473c-4d91-af80-67119c9cd4e8';

-- Jubin Nautiyal (5c1e6018-b36d-4518-a630-2b481404737f)
UPDATE public.artists
SET
    website_url = 'https://jubinnautiyal.in/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('website', 'https://jubinnautiyal.in/'),
    updated_at = NOW()
WHERE id = '5c1e6018-b36d-4518-a630-2b481404737f';

-- JVKE (9f5c6136-cb26-42d7-8554-d0d07301943b)
UPDATE public.artists
SET
    facebook_url = 'https://www.facebook.com/itsjvke',
    twitter_url = 'https://x.com/jvkesongs',
    youtube_url = 'https://www.youtube.com/@itsjvke',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('facebook', 'https://www.facebook.com/itsjvke', 'x', 'https://x.com/jvkesongs', 'youtube', 'https://www.youtube.com/@itsjvke'),
    updated_at = NOW()
WHERE id = '9f5c6136-cb26-42d7-8554-d0d07301943b';

-- Jyoti Nooran (fbfbbdc1-7a10-4c34-bba4-539a32aa8548)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@jyoti.nooran.1998',
    twitter_url = 'https://x.com/jyotinooran',
    website_url = 'https://linktr.ee/nooransisters',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@jyoti.nooran.1998', 'x', 'https://x.com/jyotinooran', 'website', 'https://linktr.ee/nooransisters'),
    updated_at = NOW()
WHERE id = 'fbfbbdc1-7a10-4c34-bba4-539a32aa8548';

-- K. J. Yesudas (d41083d5-3e71-4482-aea7-2a5be639fa62)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/kjyesudas/',
    threads_url = 'https://www.threads.net/@kjyesudas',
    facebook_url = 'https://www.facebook.com/KJYesudasOfficial',
    twitter_url = 'https://x.com/KJYesudas',
    youtube_url = 'https://www.youtube.com/@KJYesudasOfficial',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/kjyesudas/', 'threads', 'https://www.threads.net/@kjyesudas', 'facebook', 'https://www.facebook.com/KJYesudasOfficial', 'x', 'https://x.com/KJYesudas', 'youtube', 'https://www.youtube.com/@KJYesudasOfficial'),
    updated_at = NOW()
WHERE id = 'd41083d5-3e71-4482-aea7-2a5be639fa62';

-- Kanika Kapoor (104b82b5-fd86-42c6-9f40-0847a1d5fc0d)
UPDATE public.artists
SET
    youtube_url = 'https://www.youtube.com/@KanikaKapoorOfficial',
    website_url = 'https://linktr.ee/kanikakapoor',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('youtube', 'https://www.youtube.com/@KanikaKapoorOfficial', 'website', 'https://linktr.ee/kanikakapoor'),
    updated_at = NOW()
WHERE id = '104b82b5-fd86-42c6-9f40-0847a1d5fc0d';

-- Kansas (b505253c-6a96-4121-8a1b-6bd5a1ef4bfa)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@kansasband',
    twitter_url = 'https://x.com/TheBandKansas',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@kansasband', 'x', 'https://x.com/TheBandKansas'),
    updated_at = NOW()
WHERE id = 'b505253c-6a96-4121-8a1b-6bd5a1ef4bfa';

-- Kasabian (554dd1fa-cf58-473d-b878-7d49f08dd480)
UPDATE public.artists
SET
    facebook_url = 'https://www.facebook.com/Kasabian',
    twitter_url = 'https://x.com/KasabianHQ',
    youtube_url = 'https://www.youtube.com/@kasabian',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('facebook', 'https://www.facebook.com/Kasabian', 'x', 'https://x.com/KasabianHQ', 'youtube', 'https://www.youtube.com/@kasabian'),
    updated_at = NOW()
WHERE id = '554dd1fa-cf58-473d-b878-7d49f08dd480';

-- Kate Nash (ca22f990-f363-4be1-9f0c-b175f56910dc)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@katenash',
    twitter_url = 'https://x.com/katenash',
    youtube_url = 'https://www.youtube.com/@katenash',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@katenash', 'x', 'https://x.com/katenash', 'youtube', 'https://www.youtube.com/@katenash'),
    updated_at = NOW()
WHERE id = 'ca22f990-f363-4be1-9f0c-b175f56910dc';

-- Kavita Seth (d4666023-8f4f-4623-808a-d56b7d2f166f)
UPDATE public.artists
SET
    youtube_url = 'https://www.youtube.com/@KavitaSeth',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('youtube', 'https://www.youtube.com/@KavitaSeth'),
    updated_at = NOW()
WHERE id = 'd4666023-8f4f-4623-808a-d56b7d2f166f';

-- Keith Urban (9608fc0f-ee4f-4b3b-ba5b-823586dd9ce6)
UPDATE public.artists
SET
    youtube_url = 'https://www.youtube.com/@keithurban',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('youtube', 'https://www.youtube.com/@keithurban'),
    updated_at = NOW()
WHERE id = '9608fc0f-ee4f-4b3b-ba5b-823586dd9ce6';

-- Khan Saab (31623a36-be72-4d2a-b8bc-fc3071abe45b)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@realkhansaab',
    twitter_url = 'https://x.com/KhanSaabMusic',
    youtube_url = 'https://www.youtube.com/@KhanSaabOfficial',
    website_url = 'https://linktr.ee/khansaab',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@realkhansaab', 'x', 'https://x.com/KhanSaabMusic', 'youtube', 'https://www.youtube.com/@KhanSaabOfficial', 'website', 'https://linktr.ee/khansaab'),
    updated_at = NOW()
WHERE id = '31623a36-be72-4d2a-b8bc-fc3071abe45b';

-- Kishore Kumar (93a487df-53a7-4fb8-8e5e-f25b487342d2)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@kishore_kumar_official',
    facebook_url = 'https://www.facebook.com/KishoreKumarOfficial',
    twitter_url = 'https://x.com/KishoreKumarLeg',
    website_url = 'https://linktr.ee/kishorekumar',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@kishore_kumar_official', 'facebook', 'https://www.facebook.com/KishoreKumarOfficial', 'x', 'https://x.com/KishoreKumarLeg', 'website', 'https://linktr.ee/kishorekumar'),
    updated_at = NOW()
WHERE id = '93a487df-53a7-4fb8-8e5e-f25b487342d2';

-- KK (f704975b-23d3-424f-be1e-0df2ad672c26)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@kk_live_now',
    website_url = 'https://linktr.ee/kk_live_now',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@kk_live_now', 'website', 'https://linktr.ee/kk_live_now'),
    updated_at = NOW()
WHERE id = 'f704975b-23d3-424f-be1e-0df2ad672c26';

-- KSHMR (20e947c3-bf73-4137-ae41-7b6b5a97fec3)
UPDATE public.artists
SET
    website_url = 'https://welcometokshmr.com/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('website', 'https://welcometokshmr.com/'),
    updated_at = NOW()
WHERE id = '20e947c3-bf73-4137-ae41-7b6b5a97fec3';

-- KT Tunstall (a9eaa2aa-2160-45b8-8c9e-02fac93b78e8)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/kttunstall/',
    facebook_url = 'https://www.facebook.com/kttunstall',
    twitter_url = 'https://x.com/KTTunstall',
    youtube_url = 'https://www.youtube.com/@kttunstall',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/kttunstall/', 'facebook', 'https://www.facebook.com/kttunstall', 'x', 'https://x.com/KTTunstall', 'youtube', 'https://www.youtube.com/@kttunstall'),
    updated_at = NOW()
WHERE id = 'a9eaa2aa-2160-45b8-8c9e-02fac93b78e8';

-- Kumaar (42cc4dd8-297b-4ffd-8b02-7aeccc873f92)
UPDATE public.artists
SET
    youtube_url = 'https://www.youtube.com/@KumaarOfficial',
    website_url = 'https://linktr.ee/kumaarofficial',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('youtube', 'https://www.youtube.com/@KumaarOfficial', 'website', 'https://linktr.ee/kumaarofficial'),
    updated_at = NOW()
WHERE id = '42cc4dd8-297b-4ffd-8b02-7aeccc873f92';

-- Kumar Sanu (918df4de-c0d9-4848-9341-8889dd77f7d4)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@kumarsanuofficial',
    twitter_url = 'https://x.com/KumarSanu',
    website_url = 'https://kumarsanu.in/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@kumarsanuofficial', 'x', 'https://x.com/KumarSanu', 'website', 'https://kumarsanu.in/'),
    updated_at = NOW()
WHERE id = '918df4de-c0d9-4848-9341-8889dd77f7d4';

-- Kunal Ganjawala (0ba959b1-abaa-42cf-b985-c75771f09b8b)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@kunalganjawalla',
    facebook_url = 'https://www.facebook.com/kunalganjawala',
    twitter_url = 'https://x.com/KunalGanjawala',
    youtube_url = 'https://www.youtube.com/@KunalGanjawalaOfficial',
    website_url = 'https://linktr.ee/kunalganjawala',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@kunalganjawalla', 'facebook', 'https://www.facebook.com/kunalganjawala', 'x', 'https://x.com/KunalGanjawala', 'youtube', 'https://www.youtube.com/@KunalGanjawalaOfficial', 'website', 'https://linktr.ee/kunalganjawala'),
    updated_at = NOW()
WHERE id = '0ba959b1-abaa-42cf-b985-c75771f09b8b';

-- Labh Janjua (fa3cf4b9-ff7e-40ad-8e01-10591b0b7d83)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@labhjanjuaofficial',
    twitter_url = 'https://x.com/LabhJanjuaMusic',
    youtube_url = 'https://www.youtube.com/@LabhJanjuaOfficial',
    website_url = 'https://linktr.ee/labhjanjua',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@labhjanjuaofficial', 'x', 'https://x.com/LabhJanjuaMusic', 'youtube', 'https://www.youtube.com/@LabhJanjuaOfficial', 'website', 'https://linktr.ee/labhjanjua'),
    updated_at = NOW()
WHERE id = 'fa3cf4b9-ff7e-40ad-8e01-10591b0b7d83';

-- Lal Chand Yamla Jatt (f98cc07a-5a2e-461f-9f58-28ff701955fc)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/yamla_jatt_official/',
    threads_url = 'https://www.threads.net/@yamla_jatt_official',
    facebook_url = 'https://www.facebook.com/YamlaJattOfficial',
    twitter_url = 'https://x.com/YamlaJattLeg',
    youtube_url = 'https://www.youtube.com/@YamlaJattOfficial',
    website_url = 'https://linktr.ee/yamla_jatt',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/yamla_jatt_official/', 'threads', 'https://www.threads.net/@yamla_jatt_official', 'facebook', 'https://www.facebook.com/YamlaJattOfficial', 'x', 'https://x.com/YamlaJattLeg', 'youtube', 'https://www.youtube.com/@YamlaJattOfficial', 'website', 'https://linktr.ee/yamla_jatt'),
    updated_at = NOW()
WHERE id = 'f98cc07a-5a2e-461f-9f58-28ff701955fc';

-- Lana Del Rey (0a16be5c-9e01-458e-be8e-50e7d9774a8a)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@honeymoon',
    twitter_url = 'https://x.com/LanaDelRey',
    website_url = 'https://lanadelrey.com/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@honeymoon', 'x', 'https://x.com/LanaDelRey', 'website', 'https://lanadelrey.com/'),
    updated_at = NOW()
WHERE id = '0a16be5c-9e01-458e-be8e-50e7d9774a8a';

-- Lata Mangeshkar (32de5c14-daa6-4e8b-8a36-9e01e8851742)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@lata_mangeshkar',
    facebook_url = 'https://www.facebook.com/LataMangeshkar',
    youtube_url = 'https://www.youtube.com/@LataMangeshkarOfficial',
    website_url = 'https://linktr.ee/latamangeshkar',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@lata_mangeshkar', 'facebook', 'https://www.facebook.com/LataMangeshkar', 'youtube', 'https://www.youtube.com/@LataMangeshkarOfficial', 'website', 'https://linktr.ee/latamangeshkar'),
    updated_at = NOW()
WHERE id = '32de5c14-daa6-4e8b-8a36-9e01e8851742';

-- Lenny Kravitz (3489e27f-e4d3-40e5-aeae-b3e7a3a8f4a5)
UPDATE public.artists
SET
    twitter_url = 'https://x.com/LennyKravitz',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('x', 'https://x.com/LennyKravitz'),
    updated_at = NOW()
WHERE id = '3489e27f-e4d3-40e5-aeae-b3e7a3a8f4a5';

-- Leona Lewis (f21389f2-2004-4844-9c7d-a48d1d118afc)
UPDATE public.artists
SET
    website_url = 'https://leonalewismusic.com/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('website', 'https://leonalewismusic.com/'),
    updated_at = NOW()
WHERE id = 'f21389f2-2004-4844-9c7d-a48d1d118afc';

-- Liam Payne (7d585719-cd49-4dd5-ac1d-de493351049d)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/liampayne/',
    threads_url = 'https://www.threads.net/@liampayne',
    facebook_url = 'https://www.facebook.com/LiamPayne',
    youtube_url = 'https://www.youtube.com/@LiamPayneOfficial',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/liampayne/', 'threads', 'https://www.threads.net/@liampayne', 'facebook', 'https://www.facebook.com/LiamPayne', 'youtube', 'https://www.youtube.com/@LiamPayneOfficial'),
    updated_at = NOW()
WHERE id = '7d585719-cd49-4dd5-ac1d-de493351049d';

-- Lil Baby (11a9af2b-86ff-4b7e-a0ca-aa62de9f7688)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@lilbaby',
    facebook_url = 'https://www.facebook.com/4pfLilBaby',
    website_url = 'https://iamlilbaby.com/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@lilbaby', 'facebook', 'https://www.facebook.com/4pfLilBaby', 'website', 'https://iamlilbaby.com/'),
    updated_at = NOW()
WHERE id = '11a9af2b-86ff-4b7e-a0ca-aa62de9f7688';

-- Lil Durk (0595d19b-77fd-4097-af2d-687fc09135bf)
UPDATE public.artists
SET
    website_url = 'https://lildurk.com/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('website', 'https://lildurk.com/'),
    updated_at = NOW()
WHERE id = '0595d19b-77fd-4097-af2d-687fc09135bf';

-- Lil Tjay (a4b07cd7-386e-4bca-9be0-e7175c7ef1df)
UPDATE public.artists
SET
    website_url = 'https://liltjay.com/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('website', 'https://liltjay.com/'),
    updated_at = NOW()
WHERE id = 'a4b07cd7-386e-4bca-9be0-e7175c7ef1df';

-- Lil Uzi Vert (a187d037-da0b-488d-b163-3c088cda9d43)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@liluzivert',
    twitter_url = 'https://x.com/LILUZIVERT',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@liluzivert', 'x', 'https://x.com/LILUZIVERT'),
    updated_at = NOW()
WHERE id = 'a187d037-da0b-488d-b163-3c088cda9d43';

-- Lil Wayne (57193fb7-7936-4152-a3cc-053fc36e631e)
UPDATE public.artists
SET
    twitter_url = 'https://x.com/LilTunechi',
    website_url = 'https://youngmoney.com/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('x', 'https://x.com/LilTunechi', 'website', 'https://youngmoney.com/'),
    updated_at = NOW()
WHERE id = '57193fb7-7936-4152-a3cc-053fc36e631e';

-- Lola Young (bee536fc-9204-4242-931a-e5da2be89fb1)
UPDATE public.artists
SET
    twitter_url = 'https://x.com/lolayounggg',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('x', 'https://x.com/lolayounggg'),
    updated_at = NOW()
WHERE id = 'bee536fc-9204-4242-931a-e5da2be89fb1';

-- London Grammar (95228586-b7bb-47d6-9890-c29b8fbe7013)
UPDATE public.artists
SET
    twitter_url = 'https://x.com/londongrammar',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('x', 'https://x.com/londongrammar'),
    updated_at = NOW()
WHERE id = '95228586-b7bb-47d6-9890-c29b8fbe7013';

-- Luke Bryan (fae66bf6-675f-4ad0-b098-c6d6e21428f5)
UPDATE public.artists
SET
    twitter_url = 'https://x.com/lukebryan',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('x', 'https://x.com/lukebryan'),
    updated_at = NOW()
WHERE id = 'fae66bf6-675f-4ad0-b098-c6d6e21428f5';

-- Lykke Li (b4f07a29-9291-4ed0-8f78-b9303ada9e07)
UPDATE public.artists
SET
    twitter_url = 'https://x.com/LykkeLi',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('x', 'https://x.com/LykkeLi'),
    updated_at = NOW()
WHERE id = 'b4f07a29-9291-4ed0-8f78-b9303ada9e07';

-- M.I.A. (272d15fe-56ff-4f47-b287-ffdf776168ad)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@miamatangi',
    website_url = 'https://ohmni.com/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@miamatangi', 'website', 'https://ohmni.com/'),
    updated_at = NOW()
WHERE id = '272d15fe-56ff-4f47-b287-ffdf776168ad';

-- Madhubanti Bagchi (87143993-0a85-46a9-b3e4-afbee7bb7172)
UPDATE public.artists
SET
    twitter_url = 'https://x.com/madhubanti_b',
    website_url = 'https://linktr.ee/madhubantibagchi',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('x', 'https://x.com/madhubanti_b', 'website', 'https://linktr.ee/madhubantibagchi'),
    updated_at = NOW()
WHERE id = '87143993-0a85-46a9-b3e4-afbee7bb7172';

-- Mahalakshmi Iyer (c88ea586-6d7c-42a9-b96d-bf8bd3438c48)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@mahalakshmiiyermusic',
    website_url = 'https://linktr.ee/mahalakshmiiyer',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@mahalakshmiiyermusic', 'website', 'https://linktr.ee/mahalakshmiiyer'),
    updated_at = NOW()
WHERE id = 'c88ea586-6d7c-42a9-b96d-bf8bd3438c48';

-- Marvin Gaye (9c016ed3-59fe-4644-8235-ee2363243a95)
UPDATE public.artists
SET
    twitter_url = 'https://x.com/MarvinGaye',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('x', 'https://x.com/MarvinGaye'),
    updated_at = NOW()
WHERE id = '9c016ed3-59fe-4644-8235-ee2363243a95';

-- Mary J. Blige (bab868b7-f286-4f0c-b791-7d2fa49879b7)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@therealmaryjblige',
    youtube_url = 'https://www.youtube.com/@MaryJBlige',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@therealmaryjblige', 'youtube', 'https://www.youtube.com/@MaryJBlige'),
    updated_at = NOW()
WHERE id = 'bab868b7-f286-4f0c-b791-7d2fa49879b7';

-- Men At Work (e126fa2a-8930-4638-b9ef-fd9db5126153)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/menatworkband/',
    threads_url = 'https://www.threads.net/@menatworkband',
    twitter_url = 'https://x.com/menatworkband',
    youtube_url = 'https://www.youtube.com/@menatwork',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/menatworkband/', 'threads', 'https://www.threads.net/@menatworkband', 'x', 'https://x.com/menatworkband', 'youtube', 'https://www.youtube.com/@menatwork'),
    updated_at = NOW()
WHERE id = 'e126fa2a-8930-4638-b9ef-fd9db5126153';

-- Michelle Branch (2e6adf03-af9d-4976-95f9-457aac8dbafb)
UPDATE public.artists
SET
    youtube_url = 'https://www.youtube.com/@michellebranch',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('youtube', 'https://www.youtube.com/@michellebranch'),
    updated_at = NOW()
WHERE id = '2e6adf03-af9d-4976-95f9-457aac8dbafb';

-- Millind Gaba (edf76a3d-ea96-496d-8395-8752ad42e036)
UPDATE public.artists
SET
    website_url = 'https://linktr.ee/millindgaba',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('website', 'https://linktr.ee/millindgaba'),
    updated_at = NOW()
WHERE id = 'edf76a3d-ea96-496d-8395-8752ad42e036';

-- Mithoon (a11b0cd5-d83d-41c4-bb8e-d53bc62689d1)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@mithoon11',
    youtube_url = 'https://www.youtube.com/@Mithoon11',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@mithoon11', 'youtube', 'https://www.youtube.com/@Mithoon11'),
    updated_at = NOW()
WHERE id = 'a11b0cd5-d83d-41c4-bb8e-d53bc62689d1';

-- Mk.gee (4f702d53-4ca1-4b7e-9fce-9ad56ae8b0c1)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/mk.gee/',
    threads_url = 'https://www.threads.net/@mk.gee',
    facebook_url = 'https://www.facebook.com/mkgeemusic',
    twitter_url = 'https://x.com/mkgee_',
    youtube_url = 'https://www.youtube.com/@mkgee',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/mk.gee/', 'threads', 'https://www.threads.net/@mk.gee', 'facebook', 'https://www.facebook.com/mkgeemusic', 'x', 'https://x.com/mkgee_', 'youtube', 'https://www.youtube.com/@mkgee'),
    updated_at = NOW()
WHERE id = '4f702d53-4ca1-4b7e-9fce-9ad56ae8b0c1';

-- Mobb Deep (23bdd36d-ea06-47f5-9b65-da9111f798a4)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@MobbDeepQB',
    facebook_url = 'https://www.facebook.com/MobbDeepFVO',
    website_url = 'https://mobbdeep.com/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@MobbDeepQB', 'facebook', 'https://www.facebook.com/MobbDeepFVO', 'website', 'https://mobbdeep.com/'),
    updated_at = NOW()
WHERE id = '23bdd36d-ea06-47f5-9b65-da9111f798a4';

-- Modest Mouse (d96d0bc6-bbd3-4656-a1a3-fbbe184d76a4)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@modestmouse',
    facebook_url = 'https://www.facebook.com/modestmouse',
    twitter_url = 'https://x.com/modestmouseband',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@modestmouse', 'facebook', 'https://www.facebook.com/modestmouse', 'x', 'https://x.com/modestmouseband'),
    updated_at = NOW()
WHERE id = 'd96d0bc6-bbd3-4656-a1a3-fbbe184d76a4';

-- Mohammed Salamat (f28f1af2-7db7-47bb-a2dd-9541c41eb4bb)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@mohammedsalamatofficial',
    twitter_url = 'https://x.com/MohdSalamat',
    website_url = 'https://linktr.ee/mohammedsalamat',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@mohammedsalamatofficial', 'x', 'https://x.com/MohdSalamat', 'website', 'https://linktr.ee/mohammedsalamat'),
    updated_at = NOW()
WHERE id = 'f28f1af2-7db7-47bb-a2dd-9541c41eb4bb';

-- Monali Thakur (ebccd305-77dc-45bb-8ecf-948a23a96dc1)
UPDATE public.artists
SET
    website_url = 'https://monalithakur.com/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('website', 'https://monalithakur.com/'),
    updated_at = NOW()
WHERE id = 'ebccd305-77dc-45bb-8ecf-948a23a96dc1';

-- Morrissey (3b74e3ce-117e-4d48-a4ca-1c6450973351)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@morrisseyofficial',
    twitter_url = 'https://x.com/officialmoz',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@morrisseyofficial', 'x', 'https://x.com/officialmoz'),
    updated_at = NOW()
WHERE id = '3b74e3ce-117e-4d48-a4ca-1c6450973351';

-- Muhammad Sadiq (0e253e6b-bf74-4b19-b455-793d5d2b40b7)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/muhammadsadiqmpr/',
    threads_url = 'https://www.threads.net/@muhammadsadiqmpr',
    facebook_url = 'https://www.facebook.com/MuhammadSadiqSinger',
    twitter_url = 'https://x.com/MdSadiqOfficial',
    youtube_url = 'https://www.youtube.com/@MuhammadSadiqOfficial',
    website_url = 'https://linktr.ee/muhammadsadiq',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/muhammadsadiqmpr/', 'threads', 'https://www.threads.net/@muhammadsadiqmpr', 'facebook', 'https://www.facebook.com/MuhammadSadiqSinger', 'x', 'https://x.com/MdSadiqOfficial', 'youtube', 'https://www.youtube.com/@MuhammadSadiqOfficial', 'website', 'https://linktr.ee/muhammadsadiq'),
    updated_at = NOW()
WHERE id = '0e253e6b-bf74-4b19-b455-793d5d2b40b7';

-- Mukesh (bf442e52-cf31-4bd6-b173-383b126bf4fe)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/mukeshchandmathur/',
    facebook_url = 'https://www.facebook.com/LegendMukesh',
    twitter_url = 'https://x.com/LegendMukesh',
    threads_url = 'https://www.threads.net/@mukeshchandmathur',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/mukeshchandmathur/', 'facebook', 'https://www.facebook.com/LegendMukesh', 'x', 'https://x.com/LegendMukesh', 'threads', 'https://www.threads.net/@mukeshchandmathur'),
    updated_at = NOW()
WHERE id = 'bf442e52-cf31-4bd6-b173-383b126bf4fe';

-- Nabil El Houri (dff33e46-4498-495f-8daa-f2fb727c1c0c)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@nabilelhouri_officiel',
    twitter_url = 'https://x.com/NabilElHouri',
    website_url = 'https://linktr.ee/nabilelhouri',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@nabilelhouri_officiel', 'x', 'https://x.com/NabilElHouri', 'website', 'https://linktr.ee/nabilelhouri'),
    updated_at = NOW()
WHERE id = 'dff33e46-4498-495f-8daa-f2fb727c1c0c';

-- Nakash Aziz (7dd2a0b6-7207-4f02-9bb6-423dcd3d2a93)
UPDATE public.artists
SET
    twitter_url = 'https://x.com/AzizNakash',
    website_url = 'https://linktr.ee/nakashaziz',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('x', 'https://x.com/AzizNakash', 'website', 'https://linktr.ee/nakashaziz'),
    updated_at = NOW()
WHERE id = '7dd2a0b6-7207-4f02-9bb6-423dcd3d2a93';

-- Natalie Imbruglia (65de5cc8-5a3a-4e6b-b679-6d8f851a7929)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/natalie_imbruglia/',
    youtube_url = 'https://www.youtube.com/@natalieimbruglia',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/natalie_imbruglia/', 'youtube', 'https://www.youtube.com/@natalieimbruglia'),
    updated_at = NOW()
WHERE id = '65de5cc8-5a3a-4e6b-b679-6d8f851a7929';

-- Natasha Bedingfield (eec80d5b-8323-4937-8030-d40a34ed1d64)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/natashabedingfield/',
    twitter_url = 'https://x.com/natashabdnfield',
    youtube_url = 'https://www.youtube.com/@natashabedingfield',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/natashabedingfield/', 'x', 'https://x.com/natashabdnfield', 'youtube', 'https://www.youtube.com/@natashabedingfield'),
    updated_at = NOW()
WHERE id = 'eec80d5b-8323-4937-8030-d40a34ed1d64';

-- Neeti Mohan (78e1c694-f56f-497f-92a9-e14b4991f9d0)
UPDATE public.artists
SET
    website_url = 'https://neetimohan.com/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('website', 'https://neetimohan.com/'),
    updated_at = NOW()
WHERE id = '78e1c694-f56f-497f-92a9-e14b4991f9d0';

-- Neha Kakkar (f481540a-06f7-4e4a-bc81-084b2afcca3f)
UPDATE public.artists
SET
    website_url = 'https://nehakakkar.com/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('website', 'https://nehakakkar.com/'),
    updated_at = NOW()
WHERE id = 'f481540a-06f7-4e4a-bc81-084b2afcca3f';

-- Nikhita Gandhi (800d3151-fae9-4cd9-9443-5a1e770b003e)
UPDATE public.artists
SET
    website_url = 'https://nikhitagandhi.com/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('website', 'https://nikhitagandhi.com/'),
    updated_at = NOW()
WHERE id = '800d3151-fae9-4cd9-9443-5a1e770b003e';

-- Nirvana (0490041b-9dd0-438f-8a3e-8ee6373ce86a)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/nirvana/',
    threads_url = 'https://www.threads.net/@nirvana',
    facebook_url = 'https://www.facebook.com/Nirvana',
    twitter_url = 'https://x.com/Nirvana',
    youtube_url = 'https://www.youtube.com/@Nirvana',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/nirvana/', 'threads', 'https://www.threads.net/@nirvana', 'facebook', 'https://www.facebook.com/Nirvana', 'x', 'https://x.com/Nirvana', 'youtube', 'https://www.youtube.com/@Nirvana'),
    updated_at = NOW()
WHERE id = '0490041b-9dd0-438f-8a3e-8ee6373ce86a';

-- One Direction (b2f531db-4180-4031-8958-ed4a4c8158cb)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@onedirection',
    facebook_url = 'https://www.facebook.com/onedirectionmusic',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@onedirection', 'facebook', 'https://www.facebook.com/onedirectionmusic'),
    updated_at = NOW()
WHERE id = 'b2f531db-4180-4031-8958-ed4a4c8158cb';

-- Parampara Tandon (41439f5b-113a-4adb-9d23-d8f20b268121)
UPDATE public.artists
SET
    twitter_url = 'https://x.com/ParamparaTandon',
    website_url = 'https://linktr.ee/paramparatandon',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('x', 'https://x.com/ParamparaTandon', 'website', 'https://linktr.ee/paramparatandon'),
    updated_at = NOW()
WHERE id = '41439f5b-113a-4adb-9d23-d8f20b268121';

-- Peter Cetera (0e881f2a-c1a4-4f90-99ee-d3a6f0ed528a)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/petercetera/',
    threads_url = 'https://www.threads.net/@petercetera',
    facebook_url = 'https://www.facebook.com/PeterCetera',
    twitter_url = 'https://x.com/PeterCetera',
    youtube_url = 'https://www.youtube.com/@PeterCeteraOfficial',
    website_url = 'https://petercetera.com/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/petercetera/', 'threads', 'https://www.threads.net/@petercetera', 'facebook', 'https://www.facebook.com/PeterCetera', 'x', 'https://x.com/PeterCetera', 'youtube', 'https://www.youtube.com/@PeterCeteraOfficial', 'website', 'https://petercetera.com/'),
    updated_at = NOW()
WHERE id = '0e881f2a-c1a4-4f90-99ee-d3a6f0ed528a';

-- Playboi Carti (27608ddf-5d87-4102-b637-a47cf5b1e966)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@playboicarti',
    facebook_url = 'https://www.facebook.com/PlayboiCarti',
    website_url = 'https://playboicarti.com/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@playboicarti', 'facebook', 'https://www.facebook.com/PlayboiCarti', 'website', 'https://playboicarti.com/'),
    updated_at = NOW()
WHERE id = '27608ddf-5d87-4102-b637-a47cf5b1e966';

-- Polo G (c1088630-8479-4237-8644-a8052abf86c7)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@polo.capalot',
    website_url = 'https://polocapo.com/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@polo.capalot', 'website', 'https://polocapo.com/'),
    updated_at = NOW()
WHERE id = 'c1088630-8479-4237-8644-a8052abf86c7';

-- Prakriti Kakar (ed749483-f933-4dca-ac8a-b1fad41a088a)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@prakritikakar',
    website_url = 'https://linktr.ee/prakritikakar',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@prakritikakar', 'website', 'https://linktr.ee/prakritikakar'),
    updated_at = NOW()
WHERE id = 'ed749483-f933-4dca-ac8a-b1fad41a088a';

-- Pritam Chakraborty (37230851-f249-44d0-8b4e-99729f2101d7)
UPDATE public.artists
SET
    website_url = 'https://jam8.in/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('website', 'https://jam8.in/'),
    updated_at = NOW()
WHERE id = '37230851-f249-44d0-8b4e-99729f2101d7';

-- R. D. Burman (56d582de-a612-4479-bce5-45bbfd41bb80)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@rdburmanofficial',
    facebook_url = 'https://www.facebook.com/RDBurmanOfficial',
    twitter_url = 'https://x.com/RDBurmanMusic',
    youtube_url = 'https://www.youtube.com/@RDBurmanOfficial',
    website_url = 'http://www.panchamonline.com/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@rdburmanofficial', 'facebook', 'https://www.facebook.com/RDBurmanOfficial', 'x', 'https://x.com/RDBurmanMusic', 'youtube', 'https://www.youtube.com/@RDBurmanOfficial', 'website', 'http://www.panchamonline.com/'),
    updated_at = NOW()
WHERE id = '56d582de-a612-4479-bce5-45bbfd41bb80';

-- Raj Ranjodh (65c23839-139a-4bf1-bdac-122f704aedf1)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@rajranjodhofficial',
    website_url = 'https://linktr.ee/rajranjodh',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@rajranjodhofficial', 'website', 'https://linktr.ee/rajranjodh'),
    updated_at = NOW()
WHERE id = '65c23839-139a-4bf1-bdac-122f704aedf1';

-- Raja Hasan (3b2c8ba0-64a5-43d5-84ab-c426e1aee2f7)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@rajahasanofficial',
    twitter_url = 'https://x.com/rajahasanvoice',
    website_url = 'https://linktr.ee/rajahasan',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@rajahasanofficial', 'x', 'https://x.com/rajahasanvoice', 'website', 'https://linktr.ee/rajahasan'),
    updated_at = NOW()
WHERE id = '3b2c8ba0-64a5-43d5-84ab-c426e1aee2f7';

-- Rakshita Suresh (72fb802d-e475-492f-abfa-9a14b79a6e56)
UPDATE public.artists
SET
    website_url = 'https://linktr.ee/rakshitasuresh',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('website', 'https://linktr.ee/rakshitasuresh'),
    updated_at = NOW()
WHERE id = '72fb802d-e475-492f-abfa-9a14b79a6e56';

-- Ranjit Kaur (c31e5c32-b97e-49d7-830e-47cfe839dd4a)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/ranjitkaurofficial/',
    threads_url = 'https://www.threads.net/@ranjitkaurofficial',
    facebook_url = 'https://www.facebook.com/RanjitKaurOfficial',
    twitter_url = 'https://x.com/RanjitKaurLeg',
    youtube_url = 'https://www.youtube.com/@RanjitKaurOfficial',
    website_url = 'https://linktr.ee/ranjitkaur',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/ranjitkaurofficial/', 'threads', 'https://www.threads.net/@ranjitkaurofficial', 'facebook', 'https://www.facebook.com/RanjitKaurOfficial', 'x', 'https://x.com/RanjitKaurLeg', 'youtube', 'https://www.youtube.com/@RanjitKaurOfficial', 'website', 'https://linktr.ee/ranjitkaur'),
    updated_at = NOW()
WHERE id = 'c31e5c32-b97e-49d7-830e-47cfe839dd4a';

-- Rashmi Virag (c3bdf4a9-60df-41a2-a1cb-74a2c036caed)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@therashmivirag',
    twitter_url = 'https://x.com/RashmiVirag',
    website_url = 'https://linktr.ee/rashmivirag',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@therashmivirag', 'x', 'https://x.com/RashmiVirag', 'website', 'https://linktr.ee/rashmivirag'),
    updated_at = NOW()
WHERE id = 'c3bdf4a9-60df-41a2-a1cb-74a2c036caed';

-- Reble (d120a703-bad9-4399-ada6-41b2f272b44b)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@rebleofficial',
    facebook_url = 'https://www.facebook.com/reblemusic',
    twitter_url = 'https://x.com/rebleofficial',
    website_url = 'https://linktr.ee/reble',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@rebleofficial', 'facebook', 'https://www.facebook.com/reblemusic', 'x', 'https://x.com/rebleofficial', 'website', 'https://linktr.ee/reble'),
    updated_at = NOW()
WHERE id = 'd120a703-bad9-4399-ada6-41b2f272b44b';

-- Rekha Bhardwaj (80d7b108-f336-4ecb-a3ac-7dcdfae78e92)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@rekhabhardwaj',
    website_url = 'https://linktr.ee/rekhabhardwaj',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@rekhabhardwaj', 'website', 'https://linktr.ee/rekhabhardwaj'),
    updated_at = NOW()
WHERE id = '80d7b108-f336-4ecb-a3ac-7dcdfae78e92';

-- Richa Sharma (d1b84494-81c9-432a-8f44-113b52da19b2)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/richasharmaofficial/',
    threads_url = 'https://www.threads.net/@richasharmaofficial',
    facebook_url = 'https://www.facebook.com/TheRichaSharma',
    website_url = 'https://linktr.ee/richasharma',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/richasharmaofficial/', 'threads', 'https://www.threads.net/@richasharmaofficial', 'facebook', 'https://www.facebook.com/TheRichaSharma', 'website', 'https://linktr.ee/richasharma'),
    updated_at = NOW()
WHERE id = 'd1b84494-81c9-432a-8f44-113b52da19b2';

-- Ritu Pathak (753c426e-6729-483b-b9cf-c6010866df96)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@ritunavaljoshi',
    twitter_url = 'https://x.com/RituPathakMusic',
    website_url = 'https://linktr.ee/ritupathak',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@ritunavaljoshi', 'x', 'https://x.com/RituPathakMusic', 'website', 'https://linktr.ee/ritupathak'),
    updated_at = NOW()
WHERE id = '753c426e-6729-483b-b9cf-c6010866df96';

-- Robert Palmer (941eb53b-35c5-4333-85b3-5474df544dd8)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@robertpalmerofficial',
    twitter_url = 'https://x.com/RobertPalmerEst',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@robertpalmerofficial', 'x', 'https://x.com/RobertPalmerEst'),
    updated_at = NOW()
WHERE id = '941eb53b-35c5-4333-85b3-5474df544dd8';

-- Roshan (c1a18c20-d938-4c1e-b3f7-0ae31f0be84b)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/roshankunwar/',
    threads_url = 'https://www.threads.net/@roshankunwar',
    facebook_url = 'https://www.facebook.com/RoshanLalNagar',
    twitter_url = 'https://x.com/RoshanMusicLeg',
    youtube_url = 'https://www.youtube.com/@RoshanMusicOfficial',
    website_url = 'https://linktr.ee/roshanmusic',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/roshankunwar/', 'threads', 'https://www.threads.net/@roshankunwar', 'facebook', 'https://www.facebook.com/RoshanLalNagar', 'x', 'https://x.com/RoshanMusicLeg', 'youtube', 'https://www.youtube.com/@RoshanMusicOfficial', 'website', 'https://linktr.ee/roshanmusic'),
    updated_at = NOW()
WHERE id = 'c1a18c20-d938-4c1e-b3f7-0ae31f0be84b';

-- Roxen (0fc4c338-94aa-4523-9d5f-42c8dc42e8ac)
UPDATE public.artists
SET
    twitter_url = 'https://x.com/roxenband',
    website_url = 'https://linktr.ee/roxenband',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('x', 'https://x.com/roxenband', 'website', 'https://linktr.ee/roxenband'),
    updated_at = NOW()
WHERE id = '0fc4c338-94aa-4523-9d5f-42c8dc42e8ac';

-- Sachet Tandon (d2241018-4c71-4f13-b9fe-380b014a5735)
UPDATE public.artists
SET
    website_url = 'https://linktr.ee/sachettandon',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('website', 'https://linktr.ee/sachettandon'),
    updated_at = NOW()
WHERE id = 'd2241018-4c71-4f13-b9fe-380b014a5735';

-- Sadhana Sargam (e312b34e-36aa-48b5-9cec-1050f0ca32f7)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@sadhanasargam',
    twitter_url = 'https://x.com/sadhanasargam1',
    website_url = 'https://linktr.ee/sadhanasargam',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@sadhanasargam', 'x', 'https://x.com/sadhanasargam1', 'website', 'https://linktr.ee/sadhanasargam'),
    updated_at = NOW()
WHERE id = 'e312b34e-36aa-48b5-9cec-1050f0ca32f7';

-- Sam Cooke (1d0ded83-ff71-4cdb-896d-5fbe012ff6f9)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@samcookeofficial',
    twitter_url = 'https://x.com/SamCooke',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@samcookeofficial', 'x', 'https://x.com/SamCooke'),
    updated_at = NOW()
WHERE id = '1d0ded83-ff71-4cdb-896d-5fbe012ff6f9';

-- Sapna Mukherjee (c84f57d5-e994-4464-b6cf-a37d764bcdea)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@sapna_mukherjee',
    website_url = 'https://linktr.ee/sapnamukherjee',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@sapna_mukherjee', 'website', 'https://linktr.ee/sapnamukherjee'),
    updated_at = NOW()
WHERE id = 'c84f57d5-e994-4464-b6cf-a37d764bcdea';

-- Sayeed Quadri (0ed01934-0c25-423d-9f4d-6ce9ab94f5ea)
UPDATE public.artists
SET
    twitter_url = 'https://x.com/sayeedquadri',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('x', 'https://x.com/sayeedquadri'),
    updated_at = NOW()
WHERE id = '0ed01934-0c25-423d-9f4d-6ce9ab94f5ea';

-- Shahid Mallya (cccd922d-9ff5-4418-8a7d-6541db5d2a86)
UPDATE public.artists
SET
    website_url = 'https://linktr.ee/shahidmallya',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('website', 'https://linktr.ee/shahidmallya'),
    updated_at = NOW()
WHERE id = 'cccd922d-9ff5-4418-8a7d-6541db5d2a86';

-- Shahzad Ali (24e2b0b2-7149-41cc-b840-29415f518ba6)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@music_shahzadali',
    twitter_url = 'https://x.com/ShahzadAliVoice',
    website_url = 'https://linktr.ee/shahzadali',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@music_shahzadali', 'x', 'https://x.com/ShahzadAliVoice', 'website', 'https://linktr.ee/shahzadali'),
    updated_at = NOW()
WHERE id = '24e2b0b2-7149-41cc-b840-29415f518ba6';

-- Shalmali Kholgade (352706b6-658d-47f4-94a0-5e3431facb09)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@shalmiaow',
    website_url = 'https://shalmalikholgade.in/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@shalmiaow', 'website', 'https://shalmalikholgade.in/'),
    updated_at = NOW()
WHERE id = '352706b6-658d-47f4-94a0-5e3431facb09';

-- Shashaa Tirupati (2007ff30-c41f-42be-a357-6cbbfbae224b)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@sashasublime',
    website_url = 'https://shashaatirupati.com/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@sashasublime', 'website', 'https://shashaatirupati.com/'),
    updated_at = NOW()
WHERE id = '2007ff30-c41f-42be-a357-6cbbfbae224b';

-- Shashwat Sachdev (79332de3-c80d-4574-a12a-a884e069989a)
UPDATE public.artists
SET
    facebook_url = 'https://www.facebook.com/shashwatsachdevmusic',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('facebook', 'https://www.facebook.com/shashwatsachdevmusic'),
    updated_at = NOW()
WHERE id = '79332de3-c80d-4574-a12a-a884e069989a';

-- Shashwat Singh (323153a5-ed4b-4c29-b323-d47666953b02)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@shashwatsinghofficial',
    twitter_url = 'https://x.com/shashwatsingh9',
    website_url = 'https://linktr.ee/shashwatsingh',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@shashwatsinghofficial', 'x', 'https://x.com/shashwatsingh9', 'website', 'https://linktr.ee/shashwatsingh'),
    updated_at = NOW()
WHERE id = '323153a5-ed4b-4c29-b323-d47666953b02';

-- Shilpa Rao (34d29dfd-0ae3-44eb-b7d2-0b25fac5be97)
UPDATE public.artists
SET
    website_url = 'https://shilparao.com/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('website', 'https://shilparao.com/'),
    updated_at = NOW()
WHERE id = '34d29dfd-0ae3-44eb-b7d2-0b25fac5be97';

-- Shweta Pandit (dd9206cf-2609-4af2-9296-ebb8cb5636b9)
UPDATE public.artists
SET
    website_url = 'https://linktr.ee/shwetapandit',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('website', 'https://linktr.ee/shwetapandit'),
    updated_at = NOW()
WHERE id = 'dd9206cf-2609-4af2-9296-ebb8cb5636b9';

-- Ski Mask The Slump God (90bf18d7-1ce4-4f41-bf58-238b7409ab03)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@theslumpgod',
    twitter_url = 'https://x.com/THESLUMPGOD',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@theslumpgod', 'x', 'https://x.com/THESLUMPGOD'),
    updated_at = NOW()
WHERE id = '90bf18d7-1ce4-4f41-bf58-238b7409ab03';

-- SlowCheeta (a8018d67-dfdd-4e4c-807e-7c6a581d25b0)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@_slowcheeta_',
    twitter_url = 'https://x.com/slowcheeta',
    website_url = 'https://linktr.ee/slowcheeta',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@_slowcheeta_', 'x', 'https://x.com/slowcheeta', 'website', 'https://linktr.ee/slowcheeta'),
    updated_at = NOW()
WHERE id = 'a8018d67-dfdd-4e4c-807e-7c6a581d25b0';

-- Stars (afa55b38-3ebd-4ee4-a8c1-82cd66073585)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/youarestars/',
    facebook_url = 'https://www.facebook.com/starsstars',
    twitter_url = 'https://x.com/youarestars',
    threads_url = 'https://www.threads.net/@youarestars',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/youarestars/', 'facebook', 'https://www.facebook.com/starsstars', 'x', 'https://x.com/youarestars', 'threads', 'https://www.threads.net/@youarestars'),
    updated_at = NOW()
WHERE id = 'afa55b38-3ebd-4ee4-a8c1-82cd66073585';

-- Subhadeep Das Chowdhury (2bb4627d-002a-4c1b-81eb-06d8acd42d0a)
UPDATE public.artists
SET
    facebook_url = 'https://www.facebook.com/subhadeepdaschowdhuryofficial',
    twitter_url = 'https://x.com/subhadeepmusic',
    website_url = 'https://linktr.ee/subhadeepdaschowdhury',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('facebook', 'https://www.facebook.com/subhadeepdaschowdhuryofficial', 'x', 'https://x.com/subhadeepmusic', 'website', 'https://linktr.ee/subhadeepdaschowdhury'),
    updated_at = NOW()
WHERE id = '2bb4627d-002a-4c1b-81eb-06d8acd42d0a';

-- Subodhh Sharma (8b40c984-4e5e-4374-b142-699c79becae1)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/subodhhsharma/',
    threads_url = 'https://www.threads.net/@subodhhsharma',
    facebook_url = 'https://www.facebook.com/subodhhsharmamusic',
    website_url = 'https://linktr.ee/subodhhsharma',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/subodhhsharma/', 'threads', 'https://www.threads.net/@subodhhsharma', 'facebook', 'https://www.facebook.com/subodhhsharmamusic', 'website', 'https://linktr.ee/subodhhsharma'),
    updated_at = NOW()
WHERE id = '8b40c984-4e5e-4374-b142-699c79becae1';

-- Sudhir Yaduvanshi (7e5cf21a-ad12-4950-9177-e4960ba3931d)
UPDATE public.artists
SET
    website_url = 'https://linktr.ee/sudhiryaduvanshi',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('website', 'https://linktr.ee/sudhiryaduvanshi'),
    updated_at = NOW()
WHERE id = '7e5cf21a-ad12-4950-9177-e4960ba3931d';

-- Sukhwinder Singh (346dfdda-9a66-4d4d-93e7-6fd3de6afc8f)
UPDATE public.artists
SET
    twitter_url = 'https://x.com/SukhwinderSingh',
    website_url = 'https://sukhwindersingh.in/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('x', 'https://x.com/SukhwinderSingh', 'website', 'https://sukhwindersingh.in/'),
    updated_at = NOW()
WHERE id = '346dfdda-9a66-4d4d-93e7-6fd3de6afc8f';

-- Sukriti Kakar (a44a6956-372b-47a7-b0c4-5a9a6ea8d46b)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@sukritikakar',
    youtube_url = 'https://www.youtube.com/@SukritiPrakritiOfficial',
    website_url = 'https://linktr.ee/sukritikakar',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@sukritikakar', 'youtube', 'https://www.youtube.com/@SukritiPrakritiOfficial', 'website', 'https://linktr.ee/sukritikakar'),
    updated_at = NOW()
WHERE id = 'a44a6956-372b-47a7-b0c4-5a9a6ea8d46b';

-- Suzanne D’Mello (ec82fbcd-bb2b-4025-9f23-f8338ac355e3)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/suzannedmello/',
    threads_url = 'https://www.threads.net/@suzannedmello',
    facebook_url = 'https://www.facebook.com/suzannedmelloofficial',
    twitter_url = 'https://x.com/suzannedmello',
    website_url = 'https://linktr.ee/suzannedmello',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/suzannedmello/', 'threads', 'https://www.threads.net/@suzannedmello', 'facebook', 'https://www.facebook.com/suzannedmelloofficial', 'x', 'https://x.com/suzannedmello', 'website', 'https://linktr.ee/suzannedmello'),
    updated_at = NOW()
WHERE id = 'ec82fbcd-bb2b-4025-9f23-f8338ac355e3';

-- Taylor Dayne (0a7af48f-8efd-485f-98bf-9e065392da58)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@therealtaylordayne',
    youtube_url = 'https://www.youtube.com/@taylordayne',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@therealtaylordayne', 'youtube', 'https://www.youtube.com/@taylordayne'),
    updated_at = NOW()
WHERE id = '0a7af48f-8efd-485f-98bf-9e065392da58';

-- The Chainsmokers (24337bfc-8bc5-41f7-bec1-659a318f857e)
UPDATE public.artists
SET
    youtube_url = 'https://www.youtube.com/@TheChainsmokers',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('youtube', 'https://www.youtube.com/@TheChainsmokers'),
    updated_at = NOW()
WHERE id = '24337bfc-8bc5-41f7-bec1-659a318f857e';

-- The Dead Weather (99a8ecc9-181a-45fe-9619-3aa8e75a3fac)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/thedeadweather/',
    threads_url = 'https://www.threads.net/@thedeadweather',
    facebook_url = 'https://www.facebook.com/thedeadweather',
    twitter_url = 'https://x.com/thedeadweather',
    website_url = 'https://thedeadweather.com/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/thedeadweather/', 'threads', 'https://www.threads.net/@thedeadweather', 'facebook', 'https://www.facebook.com/thedeadweather', 'x', 'https://x.com/thedeadweather', 'website', 'https://thedeadweather.com/'),
    updated_at = NOW()
WHERE id = '99a8ecc9-181a-45fe-9619-3aa8e75a3fac';

-- The Kinks (51984b89-0cb8-4aaa-afca-d32e11a0e88b)
UPDATE public.artists
SET
    twitter_url = 'https://x.com/TheKinks',
    youtube_url = 'https://www.youtube.com/@TheKinksOfficial',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('x', 'https://x.com/TheKinks', 'youtube', 'https://www.youtube.com/@TheKinksOfficial'),
    updated_at = NOW()
WHERE id = '51984b89-0cb8-4aaa-afca-d32e11a0e88b';

-- The Postal Service (be617301-cc09-4495-8e79-e2473c127de8)
UPDATE public.artists
SET
    facebook_url = 'https://www.facebook.com/thepostalservice',
    twitter_url = 'https://x.com/postalservice',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('facebook', 'https://www.facebook.com/thepostalservice', 'x', 'https://x.com/postalservice'),
    updated_at = NOW()
WHERE id = 'be617301-cc09-4495-8e79-e2473c127de8';

-- The Raconteurs (8b1bb579-34db-43b9-9f10-9e4283a0276d)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/theraconteurs/',
    threads_url = 'https://www.threads.net/@theraconteurs',
    facebook_url = 'https://www.facebook.com/theraconteurs',
    twitter_url = 'https://x.com/theraconteurs',
    youtube_url = 'https://www.youtube.com/@TheRaconteurs',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/theraconteurs/', 'threads', 'https://www.threads.net/@theraconteurs', 'facebook', 'https://www.facebook.com/theraconteurs', 'x', 'https://x.com/theraconteurs', 'youtube', 'https://www.youtube.com/@TheRaconteurs'),
    updated_at = NOW()
WHERE id = '8b1bb579-34db-43b9-9f10-9e4283a0276d';

-- The Smiths (2bc59e71-3863-409b-8e65-0d6ff63bb84c)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@thesmithsofficial',
    twitter_url = 'https://x.com/Smiths_Official',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@thesmithsofficial', 'x', 'https://x.com/Smiths_Official'),
    updated_at = NOW()
WHERE id = '2bc59e71-3863-409b-8e65-0d6ff63bb84c';

-- The Supremes (3c37ec8c-9fad-48ff-854f-9f681818e6db)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@supremesmusic',
    twitter_url = 'https://x.com/TheSupremes',
    website_url = 'https://classic.motown.com/artist/the-supremes/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@supremesmusic', 'x', 'https://x.com/TheSupremes', 'website', 'https://classic.motown.com/artist/the-supremes/'),
    updated_at = NOW()
WHERE id = '3c37ec8c-9fad-48ff-854f-9f681818e6db';

-- The White Stripes (98b0f5eb-f7fe-46ce-93cf-7a0a193d919e)
UPDATE public.artists
SET
    twitter_url = 'https://x.com/whitestripes',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('x', 'https://x.com/whitestripes'),
    updated_at = NOW()
WHERE id = '98b0f5eb-f7fe-46ce-93cf-7a0a193d919e';

-- Tina Turner (3ef1134f-cd7d-41a6-aaee-2e24da9388bd)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@tinaturner',
    youtube_url = 'https://www.youtube.com/@TinaTurnerOfficial',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@tinaturner', 'youtube', 'https://www.youtube.com/@TinaTurnerOfficial'),
    updated_at = NOW()
WHERE id = '3ef1134f-cd7d-41a6-aaee-2e24da9388bd';

-- TLC (d656e921-74f6-4ca4-a157-ec8a194456c5)
UPDATE public.artists
SET
    youtube_url = 'https://www.youtube.com/@TLC',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('youtube', 'https://www.youtube.com/@TLC'),
    updated_at = NOW()
WHERE id = 'd656e921-74f6-4ca4-a157-ec8a194456c5';

-- Tushar Joshi (0e2055a4-e93e-45b3-b482-581ff0a3cbd2)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@tusharjoshiii',
    website_url = 'https://linktr.ee/tusharjoshi',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@tusharjoshiii', 'website', 'https://linktr.ee/tusharjoshi'),
    updated_at = NOW()
WHERE id = '0e2055a4-e93e-45b3-b482-581ff0a3cbd2';

-- Tyler, The Creator (4c5c8bb0-0763-45c4-8f29-8b0320963c2b)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@feliciathegoat',
    website_url = 'https://golfwang.com/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@feliciathegoat', 'website', 'https://golfwang.com/'),
    updated_at = NOW()
WHERE id = '4c5c8bb0-0763-45c4-8f29-8b0320963c2b';

-- Udit Narayan (38b3a98c-443e-4d40-9e5f-3d3526f6ca91)
UPDATE public.artists
SET
    website_url = 'https://linktr.ee/uditnarayan',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('website', 'https://linktr.ee/uditnarayan'),
    updated_at = NOW()
WHERE id = '38b3a98c-443e-4d40-9e5f-3d3526f6ca91';

-- Vaibhav Gupta (252d10bf-9ec5-47c5-a925-725ed8dc2c84)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@vaibhavgupta_sings',
    facebook_url = 'https://www.facebook.com/vaibhavguptasinger',
    twitter_url = 'https://x.com/vaibhavguptamus',
    youtube_url = 'https://www.youtube.com/@VaibhavGuptaMusic',
    website_url = 'https://linktr.ee/vaibhavgupta',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@vaibhavgupta_sings', 'facebook', 'https://www.facebook.com/vaibhavguptasinger', 'x', 'https://x.com/vaibhavguptamus', 'youtube', 'https://www.youtube.com/@VaibhavGuptaMusic', 'website', 'https://linktr.ee/vaibhavgupta'),
    updated_at = NOW()
WHERE id = '252d10bf-9ec5-47c5-a925-725ed8dc2c84';

-- Vaishali Mhade (ce1cb193-1d4d-4e38-af78-fc72a2d92635)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@vaishalimadeofficial',
    website_url = 'https://linktr.ee/vaishalimhade',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@vaishalimadeofficial', 'website', 'https://linktr.ee/vaishalimhade'),
    updated_at = NOW()
WHERE id = 'ce1cb193-1d4d-4e38-af78-fc72a2d92635';

-- Vaishali Samant (f4f9227a-7ed9-42e4-ade2-0ba213ef5deb)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@vaishalisamant',
    facebook_url = 'https://www.facebook.com/VaishaliSamantOfficial',
    twitter_url = 'https://x.com/VaishaliSamant',
    youtube_url = 'https://www.youtube.com/@VaishaliSamantOfficial',
    website_url = 'https://linktr.ee/vaishalisamant',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@vaishalisamant', 'facebook', 'https://www.facebook.com/VaishaliSamantOfficial', 'x', 'https://x.com/VaishaliSamant', 'youtube', 'https://www.youtube.com/@VaishaliSamantOfficial', 'website', 'https://linktr.ee/vaishalisamant'),
    updated_at = NOW()
WHERE id = 'f4f9227a-7ed9-42e4-ade2-0ba213ef5deb';

-- Vishal Dadlani (09dd4440-f8e8-4d13-ad9b-3d78aed35102)
UPDATE public.artists
SET
    website_url = 'https://linktr.ee/vishaldadlani',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('website', 'https://linktr.ee/vishaldadlani'),
    updated_at = NOW()
WHERE id = '09dd4440-f8e8-4d13-ad9b-3d78aed35102';

-- Vishal-Shekhar (f6746c05-e264-460d-b852-8e200d3d25ec)
UPDATE public.artists
SET
    instagram_url = 'https://www.instagram.com/vishalplussekhar/',
    threads_url = 'https://www.threads.net/@vishalplussekhar',
    facebook_url = 'https://www.facebook.com/VishalAndShekhar',
    twitter_url = 'https://x.com/VishalShekhar',
    youtube_url = 'https://www.youtube.com/@VishalShekharOfficial',
    website_url = 'https://linktr.ee/vishalshekhar',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('instagram', 'https://www.instagram.com/vishalplussekhar/', 'threads', 'https://www.threads.net/@vishalplussekhar', 'facebook', 'https://www.facebook.com/VishalAndShekhar', 'x', 'https://x.com/VishalShekhar', 'youtube', 'https://www.youtube.com/@VishalShekharOfficial', 'website', 'https://linktr.ee/vishalshekhar'),
    updated_at = NOW()
WHERE id = 'f6746c05-e264-460d-b852-8e200d3d25ec';

-- Wasif Ahmad (e55114bc-85ce-4c95-921a-88da64fe388b)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@wasifmusicofficial',
    twitter_url = 'https://x.com/WasifAhmadMusic',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@wasifmusicofficial', 'x', 'https://x.com/WasifAhmadMusic'),
    updated_at = NOW()
WHERE id = 'e55114bc-85ce-4c95-921a-88da64fe388b';

-- Whitney Houston (d4a23172-5fee-471a-aab2-6ec3eb996fb0)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@whitneyhouston',
    twitter_url = 'https://x.com/whitneyhouston',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@whitneyhouston', 'x', 'https://x.com/whitneyhouston'),
    updated_at = NOW()
WHERE id = 'd4a23172-5fee-471a-aab2-6ec3eb996fb0';

-- Zach Bryan (5f5e340a-cab2-4f7d-8d46-09db7a36088e)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@zachlanebryan',
    twitter_url = 'https://x.com/zachlanebryan',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@zachlanebryan', 'x', 'https://x.com/zachlanebryan'),
    updated_at = NOW()
WHERE id = '5f5e340a-cab2-4f7d-8d46-09db7a36088e';

-- ZZ Top (df28a57f-8d05-4524-80bc-374d084b748e)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@zztop',
    facebook_url = 'https://www.facebook.com/ZZTop',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@zztop', 'facebook', 'https://www.facebook.com/ZZTop'),
    updated_at = NOW()
WHERE id = 'df28a57f-8d05-4524-80bc-374d084b748e';

-- ------------------------------------------------------------------------------
-- PART 2: 266 Artists with Threads Missing Only
-- ------------------------------------------------------------------------------

-- 21 Savage (0022bb26-be6b-4f05-a5b1-6faeb2ef4af1)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@21savage',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@21savage'),
    updated_at = NOW()
WHERE id = '0022bb26-be6b-4f05-a5b1-6faeb2ef4af1';

-- a-ha (886e017d-fb26-425f-87a5-b984b7e38c9e)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@officialaha',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@officialaha'),
    updated_at = NOW()
WHERE id = '886e017d-fb26-425f-87a5-b984b7e38c9e';

-- A$AP Ferg (fee22745-90f9-4564-97ea-bb2e5a07887b)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@asapferg',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@asapferg'),
    updated_at = NOW()
WHERE id = 'fee22745-90f9-4564-97ea-bb2e5a07887b';

-- ABBA (96b43419-3101-472f-9a3d-ca67924f0ad6)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@abba',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@abba'),
    updated_at = NOW()
WHERE id = '96b43419-3101-472f-9a3d-ca67924f0ad6';

-- AC/DC (b372d606-953d-4df1-ae5d-a00b82c6be8a)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@acdc',
    instagram_url = 'https://www.instagram.com/acdc/',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@acdc', 'instagram', 'https://www.instagram.com/acdc/'),
    updated_at = NOW()
WHERE id = 'b372d606-953d-4df1-ae5d-a00b82c6be8a';

-- ADÉLA (5f6e5f6b-67bb-484c-9699-9c68bcd130fa)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@adelajergova',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@adelajergova'),
    updated_at = NOW()
WHERE id = '5f6e5f6b-67bb-484c-9699-9c68bcd130fa';

-- Adele (2d853557-163d-4cf0-8481-9b9b17905919)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@adele',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@adele'),
    updated_at = NOW()
WHERE id = '2d853557-163d-4cf0-8481-9b9b17905919';

-- Ady Suleiman (13443d71-f1f1-4399-8411-ff168ee83cdb)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@AdySuleiman',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@AdySuleiman'),
    updated_at = NOW()
WHERE id = '13443d71-f1f1-4399-8411-ff168ee83cdb';

-- Ajay-Atul (5d599aed-2d76-4b2e-94b5-d9c8ab40e306)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@ajayatulofficial',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@ajayatulofficial'),
    updated_at = NOW()
WHERE id = '5d599aed-2d76-4b2e-94b5-d9c8ab40e306';

-- Akhil Sachdeva (83eb665e-1d53-473d-be81-e1784236eb06)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@sachdevaakhilnasha',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@sachdevaakhilnasha'),
    updated_at = NOW()
WHERE id = '83eb665e-1d53-473d-be81-e1784236eb06';

-- Alessi Rose (fddd88bd-97e3-4e22-b584-bee2c164efc8)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@alessirose',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@alessirose'),
    updated_at = NOW()
WHERE id = 'fddd88bd-97e3-4e22-b584-bee2c164efc8';

-- Alesso (23152928-fc64-4d6a-a826-fb19817f4b5a)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@alesso',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@alesso'),
    updated_at = NOW()
WHERE id = '23152928-fc64-4d6a-a826-fb19817f4b5a';

-- Alicia Keys (8e7f589b-e7d4-42ff-95e0-76f82400f784)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@aliciakeys',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@aliciakeys'),
    updated_at = NOW()
WHERE id = '8e7f589b-e7d4-42ff-95e0-76f82400f784';

-- Alisha Chinai (46c4bd95-5449-4b1b-8a00-a743bfa4d4c1)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@alishachinaiofficial',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@alishachinaiofficial'),
    updated_at = NOW()
WHERE id = '46c4bd95-5449-4b1b-8a00-a743bfa4d4c1';

-- Alka Yagnik (9fd9aafe-1d20-488c-add3-68ebe8dc3e1b)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@therealalkayagnik',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@therealalkayagnik'),
    updated_at = NOW()
WHERE id = '9fd9aafe-1d20-488c-add3-68ebe8dc3e1b';

-- Allman Brothers Band (c7e2960d-1498-465c-86cc-679b8036eb99)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@officialallmanbrothers',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@officialallmanbrothers'),
    updated_at = NOW()
WHERE id = 'c7e2960d-1498-465c-86cc-679b8036eb99';

-- Alvvays (382ebc89-6479-4819-9339-e45a3ad915e1)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@alvvays',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@alvvays'),
    updated_at = NOW()
WHERE id = '382ebc89-6479-4819-9339-e45a3ad915e1';

-- Amit Kumar (7db10b63-1713-40d0-8d8b-84502a05983f)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@amit.kumar.ganguly',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@amit.kumar.ganguly'),
    updated_at = NOW()
WHERE id = '7db10b63-1713-40d0-8d8b-84502a05983f';

-- Amit Mishra (0100a6a0-7eec-4d01-891a-0622d761ddff)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@amitprakashmishra',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@amitprakashmishra'),
    updated_at = NOW()
WHERE id = '0100a6a0-7eec-4d01-891a-0622d761ddff';

-- Amy Winehouse (5ec1a369-7dc7-4f7f-b777-4d4bc76b6ccd)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@amywinehouse',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@amywinehouse'),
    updated_at = NOW()
WHERE id = '5ec1a369-7dc7-4f7f-b777-4d4bc76b6ccd';

-- Anastacia (5d9530f9-7e55-46ff-bd99-6530d93f71ab)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@anastaciamusic',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@anastaciamusic'),
    updated_at = NOW()
WHERE id = '5d9530f9-7e55-46ff-bd99-6530d93f71ab';

-- Animal Collective (d3dc6722-5a74-4c9b-8fea-7b34d8860caf)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@anmlcollective',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@anmlcollective'),
    updated_at = NOW()
WHERE id = 'd3dc6722-5a74-4c9b-8fea-7b34d8860caf';

-- Anushka Manchanda (5d761d34-fb67-493a-bb0d-73f99fc58a14)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@anushkadisco',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@anushkadisco'),
    updated_at = NOW()
WHERE id = '5d761d34-fb67-493a-bb0d-73f99fc58a14';

-- Arcade Fire (bd40d5f7-4fdc-491e-8a5d-adc4fdd7f64f)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@arcadefire',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@arcadefire'),
    updated_at = NOW()
WHERE id = 'bd40d5f7-4fdc-491e-8a5d-adc4fdd7f64f';

-- Arctic Monkeys (f8ea05e9-1c1f-4884-b79e-dae33d5c6db1)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@arcticmonkeys',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@arcticmonkeys'),
    updated_at = NOW()
WHERE id = 'f8ea05e9-1c1f-4884-b79e-dae33d5c6db1';

-- Ariana Grande (291e2dd3-9bf5-401d-ab5a-95f0cd9fb2e4)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@arianagrande',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@arianagrande'),
    updated_at = NOW()
WHERE id = '291e2dd3-9bf5-401d-ab5a-95f0cd9fb2e4';

-- Arijit Singh (56c69f5d-5b01-40e1-a8db-019c0d71c284)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@arijitsingh',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@arijitsingh'),
    updated_at = NOW()
WHERE id = '56c69f5d-5b01-40e1-a8db-019c0d71c284';

-- Arjun Kanungo (a707327f-2823-43bd-8b1f-170d77514eb8)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@arjunkanungo',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@arjunkanungo'),
    updated_at = NOW()
WHERE id = 'a707327f-2823-43bd-8b1f-170d77514eb8';

-- Ash King (cf618f2b-152b-490e-8029-571096349973)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@ashkinglive',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@ashkinglive'),
    updated_at = NOW()
WHERE id = 'cf618f2b-152b-490e-8029-571096349973';

-- Asha Bhosle (f260734d-2a6a-4eed-a80e-b6bb0ced8f78)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@asha.bhosle',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@asha.bhosle'),
    updated_at = NOW()
WHERE id = 'f260734d-2a6a-4eed-a80e-b6bb0ced8f78';

-- Atif Aslam (8a1b5397-e069-4c68-bb57-d85379874d10)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@atifaslam',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@atifaslam'),
    updated_at = NOW()
WHERE id = '8a1b5397-e069-4c68-bb57-d85379874d10';

-- Avicii (ee8f067b-b725-4704-b438-ee7dd9b1c02a)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@avicii',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@avicii'),
    updated_at = NOW()
WHERE id = 'ee8f067b-b725-4704-b438-ee7dd9b1c02a';

-- Balu Brigada (e63332b4-e3bd-4116-92d0-514a5c980e3c)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@balubrigada',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@balubrigada'),
    updated_at = NOW()
WHERE id = 'e63332b4-e3bd-4116-92d0-514a5c980e3c';

-- Bappi Lahiri (3a466314-097c-4c4a-9087-6bc34c5676b4)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@bappilahiri_official_',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@bappilahiri_official_'),
    updated_at = NOW()
WHERE id = '3a466314-097c-4c4a-9087-6bc34c5676b4';

-- Beach House (a75ebeb3-dbfd-4d8c-81d8-c64afb889d83)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@beaccchhoussse',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@beaccchhoussse'),
    updated_at = NOW()
WHERE id = 'a75ebeb3-dbfd-4d8c-81d8-c64afb889d83';

-- Bee Gees (80f067f9-5b6c-45ad-be58-b62abe8befd2)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@beegees',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@beegees'),
    updated_at = NOW()
WHERE id = '80f067f9-5b6c-45ad-be58-b62abe8befd2';

-- Beyoncé (b517799a-9feb-4289-81a1-b659de54929c)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@beyonce',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@beyonce'),
    updated_at = NOW()
WHERE id = 'b517799a-9feb-4289-81a1-b659de54929c';

-- Billie Eilish (292b34ec-9c11-439f-99a6-38f46e7d5aac)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@billieeilish',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@billieeilish'),
    updated_at = NOW()
WHERE id = '292b34ec-9c11-439f-99a6-38f46e7d5aac';

-- Billy Joel (8a64344f-2680-409c-a92e-82749177d901)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@billyjoel',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@billyjoel'),
    updated_at = NOW()
WHERE id = '8a64344f-2680-409c-a92e-82749177d901';

-- Black Sabbath (7fc9b991-ca6a-4619-99b9-de7977408eb0)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@blacksabbath',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@blacksabbath'),
    updated_at = NOW()
WHERE id = '7fc9b991-ca6a-4619-99b9-de7977408eb0';

-- Blake Shelton (7c9eb181-b50a-4580-ac45-7bde3c5c9050)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@blakeshelton',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@blakeshelton'),
    updated_at = NOW()
WHERE id = '7c9eb181-b50a-4580-ac45-7bde3c5c9050';

-- Bleachers (da60e95d-fcee-4766-bb03-4e4886b61cd6)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@bleachersmusic',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@bleachersmusic'),
    updated_at = NOW()
WHERE id = 'da60e95d-fcee-4766-bb03-4e4886b61cd6';

-- Bob Dylan (0a569d27-313d-40ae-90f3-ada7a82a6ad6)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@bobdylan',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@bobdylan'),
    updated_at = NOW()
WHERE id = '0a569d27-313d-40ae-90f3-ada7a82a6ad6';

-- Bombay Rockers (dd83eb3a-e318-4022-a58a-ebdd181fff33)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@bombayrockersofficial',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@bombayrockersofficial'),
    updated_at = NOW()
WHERE id = 'dd83eb3a-e318-4022-a58a-ebdd181fff33';

-- Bone Thugs-N-Harmony (16234cfa-80c2-4940-9b4b-45f1f782b1cc)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@btnhlive',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@btnhlive'),
    updated_at = NOW()
WHERE id = '16234cfa-80c2-4940-9b4b-45f1f782b1cc';

-- Boyzone (2b5b9365-5fc1-423e-bd03-9936369867b6)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@boyzone',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@boyzone'),
    updated_at = NOW()
WHERE id = '2b5b9365-5fc1-423e-bd03-9936369867b6';

-- Boz Scaggs (db6a675f-05b9-4867-91c5-f40fb6785f42)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@bozscaggsmusic',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@bozscaggsmusic'),
    updated_at = NOW()
WHERE id = 'db6a675f-05b9-4867-91c5-f40fb6785f42';

-- Bright Eyes (1ebe4dfd-a94e-4761-9c14-5e07ba176074)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@brighteyesofficial',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@brighteyesofficial'),
    updated_at = NOW()
WHERE id = '1ebe4dfd-a94e-4761-9c14-5e07ba176074';

-- Broken Social Scene (4845ee19-0c1b-4844-a846-037554fb0832)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@brokensocialscene',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@brokensocialscene'),
    updated_at = NOW()
WHERE id = '4845ee19-0c1b-4844-a846-037554fb0832';

-- Bruno Mars (25134c3c-391e-48de-acbe-fcadb043ae6b)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@brunomars',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@brunomars'),
    updated_at = NOW()
WHERE id = '25134c3c-391e-48de-acbe-fcadb043ae6b';

-- Bryson Tiller (d4f2e635-612f-4f6d-a16b-670cb8f40d6e)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@brysontiller',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@brysontiller'),
    updated_at = NOW()
WHERE id = 'd4f2e635-612f-4f6d-a16b-670cb8f40d6e';

-- Built To Spill (8bce08dd-a7cb-44cf-8fd6-ed80f359c333)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@builttospill',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@builttospill'),
    updated_at = NOW()
WHERE id = '8bce08dd-a7cb-44cf-8fd6-ed80f359c333';

-- Busta Rhymes (36d2f226-ef25-45ce-bb97-02339d9b72e0)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@bustarhymes',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@bustarhymes'),
    updated_at = NOW()
WHERE id = '36d2f226-ef25-45ce-bb97-02339d9b72e0';

-- Caribou (d5b9fde8-7d5c-4763-ac40-9138daf51390)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@cariboumusic',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@cariboumusic'),
    updated_at = NOW()
WHERE id = 'd5b9fde8-7d5c-4763-ac40-9138daf51390';

-- Carly Simon (2b645587-123b-4cd5-8574-0a5cb7e7d273)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@carlysimonhq',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@carlysimonhq'),
    updated_at = NOW()
WHERE id = '2b645587-123b-4cd5-8574-0a5cb7e7d273';

-- Catfish and the Bottlemen (936463e5-3045-4a42-ae82-8cc936fb5f75)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@catfishandthebottlemen',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@catfishandthebottlemen'),
    updated_at = NOW()
WHERE id = '936463e5-3045-4a42-ae82-8cc936fb5f75';

-- Central Cee (218b5e37-284c-45c1-9f36-90a7a02a2dd0)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@centralcee',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@centralcee'),
    updated_at = NOW()
WHERE id = '218b5e37-284c-45c1-9f36-90a7a02a2dd0';

-- Chance the Rapper (a26f2aed-7111-4101-8778-db5301ec7b43)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@chancetherapper',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@chancetherapper'),
    updated_at = NOW()
WHERE id = 'a26f2aed-7111-4101-8778-db5301ec7b43';

-- Cheryl (7660872e-86c3-41a8-8fa0-1a4d0fb231d3)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@cherylofficial',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@cherylofficial'),
    updated_at = NOW()
WHERE id = '7660872e-86c3-41a8-8fa0-1a4d0fb231d3';

-- Childish Gambino (0663e138-b1e8-495d-bb36-0ea5e51fafc5)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@childishgambino',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@childishgambino'),
    updated_at = NOW()
WHERE id = '0663e138-b1e8-495d-bb36-0ea5e51fafc5';

-- Chris Rea (fd5e9a0b-0b17-4b8a-a1ba-eaaeeebf5566)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@chrisreamusic',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@chrisreamusic'),
    updated_at = NOW()
WHERE id = 'fd5e9a0b-0b17-4b8a-a1ba-eaaeeebf5566';

-- Christopher Cross (0b48b64f-311e-4d4f-865b-e25185a69ce8)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@itsmrcross',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@itsmrcross'),
    updated_at = NOW()
WHERE id = '0b48b64f-311e-4d4f-865b-e25185a69ce8';

-- Cigarettes After Sex (1c32f0b2-7c47-436c-a6e5-db13bca9955c)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@cigsaftersex',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@cigsaftersex'),
    updated_at = NOW()
WHERE id = '1c32f0b2-7c47-436c-a6e5-db13bca9955c';

-- Circa Waves (1edb21fe-6c8c-4804-8e0f-3e4a138c62bc)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@circawaves',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@circawaves'),
    updated_at = NOW()
WHERE id = '1edb21fe-6c8c-4804-8e0f-3e4a138c62bc';

-- Cleo Sol (f9d1d558-f213-44a2-8200-2cc1d4ecb445)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@gyallikeclee',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@gyallikeclee'),
    updated_at = NOW()
WHERE id = 'f9d1d558-f213-44a2-8200-2cc1d4ecb445';

-- CMAT (4b7e23e5-36be-49a8-a966-adb0ab389700)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@cmatbaby',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@cmatbaby'),
    updated_at = NOW()
WHERE id = '4b7e23e5-36be-49a8-a966-adb0ab389700';

-- Conan Gray (252ac5b3-c53c-4e5e-b74e-c7e32b2119bc)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@conangray',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@conangray'),
    updated_at = NOW()
WHERE id = '252ac5b3-c53c-4e5e-b74e-c7e32b2119bc';

-- Daryl Hall & John Oates (8fa1ea37-9319-4070-9407-e5670fd6d4e6)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@officialhallandoates',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@officialhallandoates'),
    updated_at = NOW()
WHERE id = '8fa1ea37-9319-4070-9407-e5670fd6d4e6';

-- David Guetta (d69a96df-759f-4729-8cc2-fe01be9b0c5f)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@davidguetta',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@davidguetta'),
    updated_at = NOW()
WHERE id = 'd69a96df-759f-4729-8cc2-fe01be9b0c5f';

-- Declan McKenna (3be53680-9b70-4ada-8298-9c513ea49acd)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@thedeclanmckenna',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@thedeclanmckenna'),
    updated_at = NOW()
WHERE id = '3be53680-9b70-4ada-8298-9c513ea49acd';

-- Deep Purple (e453a42d-2b3e-4bd5-b378-630712af211b)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@deeppurple_official',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@deeppurple_official'),
    updated_at = NOW()
WHERE id = 'e453a42d-2b3e-4bd5-b378-630712af211b';

-- Def Leppard (ae298725-306b-4314-95ca-73c1333f075b)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@DefLeppard',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@DefLeppard'),
    updated_at = NOW()
WHERE id = 'ae298725-306b-4314-95ca-73c1333f075b';

-- Deftones (66c1e13d-5473-43b5-99c0-9ce2789aa2d0)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@deftones',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@deftones'),
    updated_at = NOW()
WHERE id = '66c1e13d-5473-43b5-99c0-9ce2789aa2d0';

-- Demi Lovato (3a62bae4-5a1b-46b8-8aac-c36682e61fb0)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@ddlovato',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@ddlovato'),
    updated_at = NOW()
WHERE id = '3a62bae4-5a1b-46b8-8aac-c36682e61fb0';

-- Denzel Curry (3959a4e3-1648-440f-9599-7abb4223b814)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@denzelcurryph',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@denzelcurryph'),
    updated_at = NOW()
WHERE id = '3959a4e3-1648-440f-9599-7abb4223b814';

-- Depeche Mode (22833dff-8968-4ef0-bd25-9f9ecb022d84)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@depechemode',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@depechemode'),
    updated_at = NOW()
WHERE id = '22833dff-8968-4ef0-bd25-9f9ecb022d84';

-- Dermot Kennedy (d7c6a44d-c5a8-4dcc-a2c3-f3f4e308185e)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@dermotkennedy',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@dermotkennedy'),
    updated_at = NOW()
WHERE id = 'd7c6a44d-c5a8-4dcc-a2c3-f3f4e308185e';

-- Devi Sri Prasad (65a31ca7-85ee-4696-af24-30aa4408108f)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@thisisdsp',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@thisisdsp'),
    updated_at = NOW()
WHERE id = '65a31ca7-85ee-4696-af24-30aa4408108f';

-- Dido (ba22acca-865a-45ed-ae25-701438e8c876)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@dido',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@dido'),
    updated_at = NOW()
WHERE id = 'ba22acca-865a-45ed-ae25-701438e8c876';

-- Dr. Dre (47d11148-7dcd-4e74-8c7d-70c7fe7ab06d)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@drdre',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@drdre'),
    updated_at = NOW()
WHERE id = '47d11148-7dcd-4e74-8c7d-70c7fe7ab06d';

-- Dua Lipa (aa0875a7-b519-4e1b-9f1d-41c16b94433a)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@dualipa',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@dualipa'),
    updated_at = NOW()
WHERE id = 'aa0875a7-b519-4e1b-9f1d-41c16b94433a';

-- Elton John (f9db9143-ac59-42c4-9645-6a383bd00df0)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@eltonjohn',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@eltonjohn'),
    updated_at = NOW()
WHERE id = 'f9db9143-ac59-42c4-9645-6a383bd00df0';

-- Eminem (2e28c3c7-cc5a-40db-864b-d36693c7b8c4)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@eminem',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@eminem'),
    updated_at = NOW()
WHERE id = '2e28c3c7-cc5a-40db-864b-d36693c7b8c4';

-- Ethel Cain (463cbba8-3689-4e12-a5da-760c059a885b)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@mothercain',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@mothercain'),
    updated_at = NOW()
WHERE id = '463cbba8-3689-4e12-a5da-760c059a885b';

-- Evanescence (4934a2c2-bf61-4c9d-9a26-9f251eb401a5)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@evanescence',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@evanescence'),
    updated_at = NOW()
WHERE id = '4934a2c2-bf61-4c9d-9a26-9f251eb401a5';

-- FLETCHER (4b9f4dac-20d7-48ab-b9da-958d00ba5b6a)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@findingxfletcher',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@findingxfletcher'),
    updated_at = NOW()
WHERE id = '4b9f4dac-20d7-48ab-b9da-958d00ba5b6a';

-- Flo Rida (6f59ea46-dde5-42ac-84e4-2ce60afd7ae8)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@official_flo',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@official_flo'),
    updated_at = NOW()
WHERE id = '6f59ea46-dde5-42ac-84e4-2ce60afd7ae8';

-- Foster The People (d9b894a3-5203-4ec3-9d66-961d23a9ec79)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@fosterthepeople',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@fosterthepeople'),
    updated_at = NOW()
WHERE id = 'd9b894a3-5203-4ec3-9d66-961d23a9ec79';

-- Future (435371f8-5622-4a24-bc6a-040ccaaa3b13)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@future',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@future'),
    updated_at = NOW()
WHERE id = '435371f8-5622-4a24-bc6a-040ccaaa3b13';

-- G. V. Prakash Kumar (23651d12-7364-4b8f-a6e5-4870bcc908fe)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@gvprakash',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@gvprakash'),
    updated_at = NOW()
WHERE id = '23651d12-7364-4b8f-a6e5-4870bcc908fe';

-- Garbage (b061ee09-ca9e-4914-a6c1-dbc812820892)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@garbage',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@garbage'),
    updated_at = NOW()
WHERE id = 'b061ee09-ca9e-4914-a6c1-dbc812820892';

-- Gary Clark Jr. (bd776a4e-a9bb-44e6-88a9-58061e0360d4)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@garyclarkjr',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@garyclarkjr'),
    updated_at = NOW()
WHERE id = 'bd776a4e-a9bb-44e6-88a9-58061e0360d4';

-- Gavin DeGraw (39c3ea30-4048-4c05-9f88-bb60747ccd05)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@gavindegraw',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@gavindegraw'),
    updated_at = NOW()
WHERE id = '39c3ea30-4048-4c05-9f88-bb60747ccd05';

-- Genesis (ddb3df60-577c-4c69-9e6c-d8c7417f5de3)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@genesis_band',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@genesis_band'),
    updated_at = NOW()
WHERE id = 'ddb3df60-577c-4c69-9e6c-d8c7417f5de3';

-- George Harrison (7ec0f214-c015-4f3c-83d4-0482608032e4)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@georgeharrisonofficial',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@georgeharrisonofficial'),
    updated_at = NOW()
WHERE id = '7ec0f214-c015-4f3c-83d4-0482608032e4';

-- George Michael (71f90e12-5329-418c-8c39-db64b1b97e57)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@georgemofficial',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@georgemofficial'),
    updated_at = NOW()
WHERE id = '71f90e12-5329-418c-8c39-db64b1b97e57';

-- Gigi Perez (9e438ddb-f32d-4c04-8b47-fd09de8b35eb)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@gigi4perez',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@gigi4perez'),
    updated_at = NOW()
WHERE id = '9e438ddb-f32d-4c04-8b47-fd09de8b35eb';

-- Glass Animals (9d5ec72d-7465-4272-ab42-4555e610679c)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@glassanimals',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@glassanimals'),
    updated_at = NOW()
WHERE id = '9d5ec72d-7465-4272-ab42-4555e610679c';

-- Gucci Mane (cf043a49-0825-42a4-adbf-6c98bec258f6)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@laflare1017',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@laflare1017'),
    updated_at = NOW()
WHERE id = 'cf043a49-0825-42a4-adbf-6c98bec258f6';

-- Gunna (ca1b5a1f-8cbf-4848-808c-d4ec7145a9ee)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@gunna',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@gunna'),
    updated_at = NOW()
WHERE id = 'ca1b5a1f-8cbf-4848-808c-d4ec7145a9ee';

-- Harry Styles (3baf2b79-28cb-42c9-93b9-c930ccbee880)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@harrystyles',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@harrystyles'),
    updated_at = NOW()
WHERE id = '3baf2b79-28cb-42c9-93b9-c930ccbee880';

-- Heart (9009ecce-12be-479f-80a0-cc197ae07dc5)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@heartofficial',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@heartofficial'),
    updated_at = NOW()
WHERE id = '9009ecce-12be-479f-80a0-cc197ae07dc5';

-- Hole (266b71c0-3d53-416d-8bea-bedd8dc11278)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@holemusic',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@holemusic'),
    updated_at = NOW()
WHERE id = '266b71c0-3d53-416d-8bea-bedd8dc11278';

-- Inhaler (0a42c91f-0a98-4727-be88-aaf15901587c)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@inhalerdublin',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@inhalerdublin'),
    updated_at = NOW()
WHERE id = '0a42c91f-0a98-4727-be88-aaf15901587c';

-- Irshad Kamil (210ef152-b4a7-4f53-8ae4-d8f7ab6478cd)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@kamil_irshad_official',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@kamil_irshad_official'),
    updated_at = NOW()
WHERE id = '210ef152-b4a7-4f53-8ae4-d8f7ab6478cd';

-- Jamie Cullum (c9882741-7193-4a70-a53e-18b3c8a869d3)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@jamiecullum',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@jamiecullum'),
    updated_at = NOW()
WHERE id = 'c9882741-7193-4a70-a53e-18b3c8a869d3';

-- Javed Ali (f4f3556b-b0fb-47ec-978d-35ec1c763e1b)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@javedali4u',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@javedali4u'),
    updated_at = NOW()
WHERE id = 'f4f3556b-b0fb-47ec-978d-35ec1c763e1b';

-- JAŸ-Z (1d8b4e90-f460-4f1a-a230-80ca4f862fb8)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@jayz',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@jayz'),
    updated_at = NOW()
WHERE id = '1d8b4e90-f460-4f1a-a230-80ca4f862fb8';

-- Jeet Gannguli (cfbddd2a-0395-481d-8db0-62c378f784f8)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@jeetganngulimusic',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@jeetganngulimusic'),
    updated_at = NOW()
WHERE id = 'cfbddd2a-0395-481d-8db0-62c378f784f8';

-- Kanye West (9f4dff1c-9708-4911-a448-49441ec90cb5)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@ye',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@ye'),
    updated_at = NOW()
WHERE id = '9f4dff1c-9708-4911-a448-49441ec90cb5';

-- Kavita Krishnamurthy (6a019834-5a82-41a2-b3c6-4a6093e78bf9)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@kavitaksub',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@kavitaksub'),
    updated_at = NOW()
WHERE id = '6a019834-5a82-41a2-b3c6-4a6093e78bf9';

-- Keri Hilson (b69e2369-13d9-4ed5-8676-d88778448f8d)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@kerihilson',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@kerihilson'),
    updated_at = NOW()
WHERE id = 'b69e2369-13d9-4ed5-8676-d88778448f8d';

-- Khaled (0b04587b-0a36-4c6a-934d-32560d5fcfcb)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@chebkhaledofficial',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@chebkhaledofficial'),
    updated_at = NOW()
WHERE id = '0b04587b-0a36-4c6a-934d-32560d5fcfcb';

-- Kiana Ledé (8b83f189-f0cf-4117-9cb9-db58e8f4af04)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@kianalede',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@kianalede'),
    updated_at = NOW()
WHERE id = '8b83f189-f0cf-4117-9cb9-db58e8f4af04';

-- KISS (d97af54f-ebdb-4708-b809-c0f306ec5143)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@kissonline',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@kissonline'),
    updated_at = NOW()
WHERE id = 'd97af54f-ebdb-4708-b809-c0f306ec5143';

-- Korn (b5b811b6-0e06-4624-8958-09b63cb300bc)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@korn_official',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@korn_official'),
    updated_at = NOW()
WHERE id = 'b5b811b6-0e06-4624-8958-09b63cb300bc';

-- Kumar Vishwas (9ef39fe1-3087-450b-8266-8b8d3813a175)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@kumarvishwas',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@kumarvishwas'),
    updated_at = NOW()
WHERE id = '9ef39fe1-3087-450b-8266-8b8d3813a175';

-- Kurt Cobain (ce3a1c0e-a5ee-41fe-a235-bcd831a6c72a)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@kurtcobain',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@kurtcobain'),
    updated_at = NOW()
WHERE id = 'ce3a1c0e-a5ee-41fe-a235-bcd831a6c72a';

-- Lady Gaga (b316564f-5538-4303-89d8-9cbb05acdd65)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@ladygaga',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@ladygaga'),
    updated_at = NOW()
WHERE id = 'b316564f-5538-4303-89d8-9cbb05acdd65';

-- Led Zeppelin (962ffca8-947e-43dc-bf64-eed11667884d)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@ledzeppelin',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@ledzeppelin'),
    updated_at = NOW()
WHERE id = '962ffca8-947e-43dc-bf64-eed11667884d';

-- Lil Yachty (82f0aab2-ef2c-4773-965b-7cedeab19513)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@lilyachty',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@lilyachty'),
    updated_at = NOW()
WHERE id = '82f0aab2-ef2c-4773-965b-7cedeab19513';

-- Lily Moore (4a570e8a-eed5-4883-bac8-28c602502039)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@lilymooremusic',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@lilymooremusic'),
    updated_at = NOW()
WHERE id = '4a570e8a-eed5-4883-bac8-28c602502039';

-- Lionel Richie (887b9798-0deb-4eac-827b-231fa563e68f)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@lionelrichie',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@lionelrichie'),
    updated_at = NOW()
WHERE id = '887b9798-0deb-4eac-827b-231fa563e68f';

-- Lisa Loeb (1e29a578-3b19-4849-99aa-a6de88acdfae)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@lisaloeb',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@lisaloeb'),
    updated_at = NOW()
WHERE id = '1e29a578-3b19-4849-99aa-a6de88acdfae';

-- Little Mix (d3e0a45c-ee2d-4555-879a-d5c9c29be0e9)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@littlemix',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@littlemix'),
    updated_at = NOW()
WHERE id = 'd3e0a45c-ee2d-4555-879a-d5c9c29be0e9';

-- LMFAO (4cbdc703-6d57-48fc-9bd9-9770cc6aa63f)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@lmfaoofficial',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@lmfaoofficial'),
    updated_at = NOW()
WHERE id = '4cbdc703-6d57-48fc-9bd9-9770cc6aa63f';

-- Ludacris (47c9ae48-131e-49c4-81ba-a8ec4f545ed6)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@ludacris',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@ludacris'),
    updated_at = NOW()
WHERE id = '47c9ae48-131e-49c4-81ba-a8ec4f545ed6';

-- Lynyrd Skynyrd (9c1d24fe-b1c6-4de9-addb-549b2e06ce62)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@skynyrd',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@skynyrd'),
    updated_at = NOW()
WHERE id = '9c1d24fe-b1c6-4de9-addb-549b2e06ce62';

-- Madonna (b840a0b9-224f-4432-ab4d-e03f5e07066a)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@madonna',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@madonna'),
    updated_at = NOW()
WHERE id = 'b840a0b9-224f-4432-ab4d-e03f5e07066a';

-- Martin Garrix (46c9c94b-740d-45e9-802c-694edf878368)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@martingarrix',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@martingarrix'),
    updated_at = NOW()
WHERE id = '46c9c94b-740d-45e9-802c-694edf878368';

-- Matt Nathanson (f4de0374-9f37-4979-949e-4cf845c297b8)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@mattnathanson',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@mattnathanson'),
    updated_at = NOW()
WHERE id = 'f4de0374-9f37-4979-949e-4cf845c297b8';

-- Metro Boomin (7f535bf6-5fc9-4728-814f-9a8d1b264d3b)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@metroboomin',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@metroboomin'),
    updated_at = NOW()
WHERE id = '7f535bf6-5fc9-4728-814f-9a8d1b264d3b';

-- Michael Bolton (b9e1ffdf-775f-4549-8623-778b791049a3)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@michaelbolton',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@michaelbolton'),
    updated_at = NOW()
WHERE id = 'b9e1ffdf-775f-4549-8623-778b791049a3';

-- Michael Jackson (f0560485-f4b8-4273-b63e-c5ccafef57f4)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@michaeljackson',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@michaeljackson'),
    updated_at = NOW()
WHERE id = 'f0560485-f4b8-4273-b63e-c5ccafef57f4';

-- Michael McDonald (bcd9915f-21a9-4c70-a9cf-1dd7698b26a5)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@michaelmcdonaldofficial',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@michaelmcdonaldofficial'),
    updated_at = NOW()
WHERE id = 'bcd9915f-21a9-4c70-a9cf-1dd7698b26a5';

-- Michelle Williams (df5ef588-4a84-4dcc-8196-6493e0b22063)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@michellewilliams',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@michellewilliams'),
    updated_at = NOW()
WHERE id = 'df5ef588-4a84-4dcc-8196-6493e0b22063';

-- Midnight Oil (4d130c36-bfdc-4871-9bbc-a6d1bdb58d44)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@midnightoilband',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@midnightoilband'),
    updated_at = NOW()
WHERE id = '4d130c36-bfdc-4871-9bbc-a6d1bdb58d44';

-- Mika Singh (c59ffdcc-d0d7-4778-b127-e171617dea23)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@mikasingh',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@mikasingh'),
    updated_at = NOW()
WHERE id = 'c59ffdcc-d0d7-4778-b127-e171617dea23';

-- Missy Elliott (edc8e8dc-9f8c-442e-bd82-3cc31a46ee47)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@missyelliott',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@missyelliott'),
    updated_at = NOW()
WHERE id = 'edc8e8dc-9f8c-442e-bd82-3cc31a46ee47';

-- MØ (7f2c87a0-1a43-42a5-896a-5ae6204d025d)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@momomoyouth',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@momomoyouth'),
    updated_at = NOW()
WHERE id = '7f2c87a0-1a43-42a5-896a-5ae6204d025d';

-- Mohammed Irfan (d42d1e57-84cd-49a3-bb07-63f072d7f83a)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@mohammedirfanali',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@mohammedirfanali'),
    updated_at = NOW()
WHERE id = 'd42d1e57-84cd-49a3-bb07-63f072d7f83a';

-- Monica (f31fe225-d056-4c66-89cd-c6117a6e3e28)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@monicadenise',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@monicadenise'),
    updated_at = NOW()
WHERE id = 'f31fe225-d056-4c66-89cd-c6117a6e3e28';

-- Morgan Wallen (6f5a2b71-c0e4-478d-9f38-6cacc8506482)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@morganwallen',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@morganwallen'),
    updated_at = NOW()
WHERE id = '6f5a2b71-c0e4-478d-9f38-6cacc8506482';

-- Muse (9a7bd11d-9f79-40dd-974a-6f72938852f5)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@muse',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@muse'),
    updated_at = NOW()
WHERE id = '9a7bd11d-9f79-40dd-974a-6f72938852f5';

-- Nao (a35f87bf-0952-4155-96dd-24a79968a427)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@thisnao',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@thisnao'),
    updated_at = NOW()
WHERE id = 'a35f87bf-0952-4155-96dd-24a79968a427';

-- Nas (d1b2da1b-bd30-4363-b5c3-1d4185f22d60)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@nas',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@nas'),
    updated_at = NOW()
WHERE id = 'd1b2da1b-bd30-4363-b5c3-1d4185f22d60';

-- Neha Bhasin (e823eaab-1235-475e-b113-15f5c161f3f1)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@nehabhasin4u',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@nehabhasin4u'),
    updated_at = NOW()
WHERE id = 'e823eaab-1235-475e-b113-15f5c161f3f1';

-- Nicki Minaj (d6f177e2-7284-4907-b56c-ecece57e8010)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@nlechoppa',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@nlechoppa'),
    updated_at = NOW()
WHERE id = 'd6f177e2-7284-4907-b56c-ecece57e8010';

-- NLE Choppa (4971d60c-2fd6-4fb4-bef7-8822989165f3)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@nlechoppamusic',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@nlechoppamusic'),
    updated_at = NOW()
WHERE id = '4971d60c-2fd6-4fb4-bef7-8822989165f3';

-- No Doubt (f39672b9-88fa-4cc5-af56-515963c86b77)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@nodoubt',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@nodoubt'),
    updated_at = NOW()
WHERE id = 'f39672b9-88fa-4cc5-af56-515963c86b77';

-- Noah Cyrus (8accc55e-b527-4c33-9794-51230fdf45fd)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@noahcyrus',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@noahcyrus'),
    updated_at = NOW()
WHERE id = '8accc55e-b527-4c33-9794-51230fdf45fd';

-- Noah Kahan (6fda91e4-7665-47d8-9c38-1a1e20686000)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@noahkahanmusic',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@noahkahanmusic'),
    updated_at = NOW()
WHERE id = '6fda91e4-7665-47d8-9c38-1a1e20686000';

-- Norah Jones (0c695c81-9bcb-45a9-8fb2-4770877f62cc)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@norahjones',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@norahjones'),
    updated_at = NOW()
WHERE id = '0c695c81-9bcb-45a9-8fb2-4770877f62cc';

-- NSYNC (cc832461-b3ed-4e71-bf4b-4573978dc83b)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@nsync',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@nsync'),
    updated_at = NOW()
WHERE id = 'cc832461-b3ed-4e71-bf4b-4573978dc83b';

-- Oasis (eff1742a-5258-4a3d-950d-9f21d055aa7d)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@oasis',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@oasis'),
    updated_at = NOW()
WHERE id = 'eff1742a-5258-4a3d-950d-9f21d055aa7d';

-- Of Monsters and Men (1c4385df-5a0c-4917-985e-198782aeaeb4)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@ofmonstersandmen',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@ofmonstersandmen'),
    updated_at = NOW()
WHERE id = '1c4385df-5a0c-4917-985e-198782aeaeb4';

-- Olivia Dean (264e7996-6198-4159-8acb-80a00b1a59a8)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@oliviadeano',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@oliviadeano'),
    updated_at = NOW()
WHERE id = '264e7996-6198-4159-8acb-80a00b1a59a8';

-- Otis Redding (5b043b88-5493-4dc9-b186-6d1a1ab152f5)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@otisredding',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@otisredding'),
    updated_at = NOW()
WHERE id = '5b043b88-5493-4dc9-b186-6d1a1ab152f5';

-- Outkast (15d32540-9b71-49f6-a880-4c03c6150eea)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@outkast',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@outkast'),
    updated_at = NOW()
WHERE id = '15d32540-9b71-49f6-a880-4c03c6150eea';

-- Palak Muchhal (3673ce06-df3f-46cb-af3f-d33041221384)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@palakmuchhal3',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@palakmuchhal3'),
    updated_at = NOW()
WHERE id = '3673ce06-df3f-46cb-af3f-d33041221384';

-- Paolo Nutini (ca34cd1d-75c6-45f1-aa64-5db20d55a0d5)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@paolonutini',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@paolonutini'),
    updated_at = NOW()
WHERE id = 'ca34cd1d-75c6-45f1-aa64-5db20d55a0d5';

-- Paramore (65e96494-7dd6-4bc2-8817-1971e5876a72)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@paramore',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@paramore'),
    updated_at = NOW()
WHERE id = '65e96494-7dd6-4bc2-8817-1971e5876a72';

-- PinkPantheress (7c01fd5a-68bf-4e7b-b5d9-f194115fd93f)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@pinkpantheress',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@pinkpantheress'),
    updated_at = NOW()
WHERE id = '7c01fd5a-68bf-4e7b-b5d9-f194115fd93f';

-- Placebo (e5a9ce0d-307a-4781-9336-7b6fc4643324)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@placeboworld',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@placeboworld'),
    updated_at = NOW()
WHERE id = 'e5a9ce0d-307a-4781-9336-7b6fc4643324';

-- Pretenders (69f98b19-674b-4068-8efc-c73e0a7cfa32)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@thepretendershq',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@thepretendershq'),
    updated_at = NOW()
WHERE id = '69f98b19-674b-4068-8efc-c73e0a7cfa32';

-- Queen (18d3e1fc-1921-4d86-ab2a-d6b89ad916dd)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@queen',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@queen'),
    updated_at = NOW()
WHERE id = '18d3e1fc-1921-4d86-ab2a-d6b89ad916dd';

-- Rachel Chinouriri (634f4cda-ff8a-49be-b6ce-a5fcd2617cc0)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@rachelchinouriri',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@rachelchinouriri'),
    updated_at = NOW()
WHERE id = '634f4cda-ff8a-49be-b6ce-a5fcd2617cc0';

-- Raftaar (2a0be58c-56f1-44d6-945b-3ceec4174410)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@raftaarmusic',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@raftaarmusic'),
    updated_at = NOW()
WHERE id = '2a0be58c-56f1-44d6-945b-3ceec4174410';

-- Rag'n'Bone Man (d35c6681-6a23-4691-9ac2-752bc09e7620)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@ragnboneman',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@ragnboneman'),
    updated_at = NOW()
WHERE id = 'd35c6681-6a23-4691-9ac2-752bc09e7620';

-- Raghav Chaitanya (1ad8ef47-f400-42ee-9f5f-3db60e5d9714)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@raghavchaitanya',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@raghavchaitanya'),
    updated_at = NOW()
WHERE id = '1ad8ef47-f400-42ee-9f5f-3db60e5d9714';

-- Ramones (84f31261-8648-4f8a-98be-bc3309f73297)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@ramones',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@ramones'),
    updated_at = NOW()
WHERE id = '84f31261-8648-4f8a-98be-bc3309f73297';

-- Randy Newman (9dd7feed-dbae-444f-b976-26a17762af92)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@randynewmanofficial',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@randynewmanofficial'),
    updated_at = NOW()
WHERE id = '9dd7feed-dbae-444f-b976-26a17762af92';

-- Ravyn Lenae (2dc2baa1-f687-4bed-a2f2-b927f9f2a229)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@ravynlenae',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@ravynlenae'),
    updated_at = NOW()
WHERE id = '2dc2baa1-f687-4bed-a2f2-b927f9f2a229';

-- Ray Charles (d8a27a4c-989b-4bbc-aa5a-e069c05ae6c0)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@raycharles',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@raycharles'),
    updated_at = NOW()
WHERE id = 'd8a27a4c-989b-4bbc-aa5a-e069c05ae6c0';

-- RAYE (877ebad4-e2b6-43a4-b43b-b9335a097652)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@raye',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@raye'),
    updated_at = NOW()
WHERE id = '877ebad4-e2b6-43a4-b43b-b9335a097652';

-- Red Hot Chili Peppers (edef32a1-3973-4f32-a6a8-988d5baf79ab)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@redhotchilipeppers',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@redhotchilipeppers'),
    updated_at = NOW()
WHERE id = 'edef32a1-3973-4f32-a6a8-988d5baf79ab';

-- Regina Spektor (2ce27b3e-6af8-485e-ba66-f464c50518b2)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@reginaspektor',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@reginaspektor'),
    updated_at = NOW()
WHERE id = '2ce27b3e-6af8-485e-ba66-f464c50518b2';

-- Reneé Rapp (e794c9b3-d884-4fd4-99e5-e949be0278ac)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@reneerapp',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@reneerapp'),
    updated_at = NOW()
WHERE id = 'e794c9b3-d884-4fd4-99e5-e949be0278ac';

-- Rich The Kid (2260e6e9-101f-404a-8137-fa0acb6b1591)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@richthekid',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@richthekid'),
    updated_at = NOW()
WHERE id = '2260e6e9-101f-404a-8137-fa0acb6b1591';

-- Richard Ashcroft (dc0e9efd-0e79-491a-b840-53cfba9ca6ae)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@richashcroft',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@richashcroft'),
    updated_at = NOW()
WHERE id = 'dc0e9efd-0e79-491a-b840-53cfba9ca6ae';

-- Richard Marx (85ec9f20-e992-46cd-b42c-6400edbdc370)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@richardmarx',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@richardmarx'),
    updated_at = NOW()
WHERE id = '85ec9f20-e992-46cd-b42c-6400edbdc370';

-- Robbie Williams (256fd8b5-cec3-4a78-9093-514b991b2c54)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@robbiewilliams',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@robbiewilliams'),
    updated_at = NOW()
WHERE id = '256fd8b5-cec3-4a78-9093-514b991b2c54';

-- Robin Schulz (bd5809a5-7250-4b0f-8da2-d354bf103886)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@robin_schulz',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@robin_schulz'),
    updated_at = NOW()
WHERE id = 'bd5809a5-7250-4b0f-8da2-d354bf103886';

-- Robyn (52384006-e3c8-4035-8169-312dff79693e)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@robynkonichiwa',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@robynkonichiwa'),
    updated_at = NOW()
WHERE id = '52384006-e3c8-4035-8169-312dff79693e';

-- Roddy Ricch (1660f4bd-a18a-41d0-8052-0791665c0099)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@roddyrich',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@roddyrich'),
    updated_at = NOW()
WHERE id = '1660f4bd-a18a-41d0-8052-0791665c0099';

-- ROLE MODEL (cfa14b4e-a490-4e45-bbf7-c64365c5491e)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@rolemodel',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@rolemodel'),
    updated_at = NOW()
WHERE id = 'cfa14b4e-a490-4e45-bbf7-c64365c5491e';

-- Roxette (78d14c02-e5a1-40aa-a60c-a2baccb42a8d)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@roxette',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@roxette'),
    updated_at = NOW()
WHERE id = '78d14c02-e5a1-40aa-a60c-a2baccb42a8d';

-- Rudimental (722aa778-ffe1-468e-afa4-5bb25af03c59)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@rudimentaluk',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@rudimentaluk'),
    updated_at = NOW()
WHERE id = '722aa778-ffe1-468e-afa4-5bb25af03c59';

-- Ruel (77783c3f-5996-470c-8f8a-5ea0567947ab)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@oneruel',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@oneruel'),
    updated_at = NOW()
WHERE id = '77783c3f-5996-470c-8f8a-5ea0567947ab';

-- Ryan Tedder (6af11d0d-9283-4d1d-8c95-59dd7eb7ac4b)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@ryantedder',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@ryantedder'),
    updated_at = NOW()
WHERE id = '6af11d0d-9283-4d1d-8c95-59dd7eb7ac4b';

-- Saaj Bhatt (f5f1d7c3-9d34-4bc9-b821-92cb5579ba28)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@saaj__bhatt',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@saaj__bhatt'),
    updated_at = NOW()
WHERE id = 'f5f1d7c3-9d34-4bc9-b821-92cb5579ba28';

-- Sabrina Carpenter (65531090-76c5-480d-afbb-a74d2bae23cb)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@sabrinacarpenter',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@sabrinacarpenter'),
    updated_at = NOW()
WHERE id = '65531090-76c5-480d-afbb-a74d2bae23cb';

-- Sachin–Jigar (8b65fb71-ec66-44af-bb7c-d570b4407955)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@sachinjigar',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@sachinjigar'),
    updated_at = NOW()
WHERE id = '8b65fb71-ec66-44af-bb7c-d570b4407955';

-- Santana (8af3724f-61c2-4113-9405-c37c83a10c65)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@santana',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@santana'),
    updated_at = NOW()
WHERE id = '8af3724f-61c2-4113-9405-c37c83a10c65';

-- Sarah McLachlan (4c87ee0e-75a9-41c4-9aa8-518107b68268)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@sarahmclachlan',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@sarahmclachlan'),
    updated_at = NOW()
WHERE id = '4c87ee0e-75a9-41c4-9aa8-518107b68268';

-- Savage Garden (b578bfbe-0692-4931-a500-8a2c1fe4d2e5)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@savagegarden',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@savagegarden'),
    updated_at = NOW()
WHERE id = 'b578bfbe-0692-4931-a500-8a2c1fe4d2e5';

-- ScHoolboy Q (640d994a-7ac5-492b-87a6-90126b8a0212)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@groovyq',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@groovyq'),
    updated_at = NOW()
WHERE id = '640d994a-7ac5-492b-87a6-90126b8a0212';

-- Sean Kingston (47737510-9de0-4329-a7a4-0397b6bdabc7)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@seankingston',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@seankingston'),
    updated_at = NOW()
WHERE id = '47737510-9de0-4329-a7a4-0397b6bdabc7';

-- Shaan (829c4c8e-089b-41dc-8d0c-cb6ba11f8f43)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@singer_shaan',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@singer_shaan'),
    updated_at = NOW()
WHERE id = '829c4c8e-089b-41dc-8d0c-cb6ba11f8f43';

-- Shaggy (72b4529e-b116-4dcc-a764-09619c1027c5)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@dutshaggy',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@dutshaggy'),
    updated_at = NOW()
WHERE id = '72b4529e-b116-4dcc-a764-09619c1027c5';

-- Shankar-Ehsaan-Loy (ed7fc07e-e492-4658-81aa-823f8d7d312e)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@shankarehsaanloy',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@shankarehsaanloy'),
    updated_at = NOW()
WHERE id = 'ed7fc07e-e492-4658-81aa-823f8d7d312e';

-- Shawn Mendes (28487b64-265d-4974-8106-729bc197f88d)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@shawnmendes',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@shawnmendes'),
    updated_at = NOW()
WHERE id = '28487b64-265d-4974-8106-729bc197f88d';

-- Shekhar Ravjiani (165ab538-c7f0-49ea-a65c-d05ad94780fb)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@shekharravjiani',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@shekharravjiani'),
    updated_at = NOW()
WHERE id = '165ab538-c7f0-49ea-a65c-d05ad94780fb';

-- Sheppard (6dcba315-2c4b-42d3-8dbc-26521b8b4ef6)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@sheppardband',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@sheppardband'),
    updated_at = NOW()
WHERE id = '6dcba315-2c4b-42d3-8dbc-26521b8b4ef6';

-- Shirley Setia (10f0e388-fc72-4cc2-9f7a-412a2f542355)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@shirleysetia',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@shirleysetia'),
    updated_at = NOW()
WHERE id = '10f0e388-fc72-4cc2-9f7a-412a2f542355';

-- Skillet (95101c0f-bf19-4ac4-a07b-0314727bfad3)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@skilletmusic',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@skilletmusic'),
    updated_at = NOW()
WHERE id = '95101c0f-bf19-4ac4-a07b-0314727bfad3';

-- Skrillex (6492d1aa-0ccf-4f97-9fa1-a1623ad58b5f)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@skrillex',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@skrillex'),
    updated_at = NOW()
WHERE id = '6492d1aa-0ccf-4f97-9fa1-a1623ad58b5f';

-- Snoh Aalegra (82a5109b-13c9-480d-bf21-8745cf5714bc)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@snohaalegra',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@snohaalegra'),
    updated_at = NOW()
WHERE id = '82a5109b-13c9-480d-bf21-8745cf5714bc';

-- Snow Patrol (61724a74-4b54-4ba9-84c7-cd7b8e890e62)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@snowpatrol',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@snowpatrol'),
    updated_at = NOW()
WHERE id = '61724a74-4b54-4ba9-84c7-cd7b8e890e62';

-- Sons of Yusuf (031c3333-ec43-4107-9594-e88b8ecf41e9)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@sonsofyusuf',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@sonsofyusuf'),
    updated_at = NOW()
WHERE id = '031c3333-ec43-4107-9594-e88b8ecf41e9';

-- Soundgarden (01d3cdf9-56a8-43d4-b0a4-4eb0a610945a)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@soundgarden',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@soundgarden'),
    updated_at = NOW()
WHERE id = '01d3cdf9-56a8-43d4-b0a4-4eb0a610945a';

-- Spandau Ballet (f1bc0ae6-7b01-4d25-867d-1a31844d6baf)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@spandau_ballet',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@spandau_ballet'),
    updated_at = NOW()
WHERE id = 'f1bc0ae6-7b01-4d25-867d-1a31844d6baf';

-- Stebin Ben (419afe98-b7d8-4ed2-8c6b-53c7676438ef)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@stebinben',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@stebinben'),
    updated_at = NOW()
WHERE id = '419afe98-b7d8-4ed2-8c6b-53c7676438ef';

-- Stephen Marley (ae358862-7f59-4299-bb02-4addb708ec6e)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@stephenmarley',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@stephenmarley'),
    updated_at = NOW()
WHERE id = 'ae358862-7f59-4299-bb02-4addb708ec6e';

-- Stephen Sanchez (4c850412-92c1-4bb1-ae18-0c9f5c33fb4b)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@stephensanchezofficial',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@stephensanchezofficial'),
    updated_at = NOW()
WHERE id = '4c850412-92c1-4bb1-ae18-0c9f5c33fb4b';

-- Stevie Wonder (f00b1260-14b7-4afe-ac51-344cef47771b)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@steviewonder',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@steviewonder'),
    updated_at = NOW()
WHERE id = 'f00b1260-14b7-4afe-ac51-344cef47771b';

-- Sting (59a092d1-40ee-4fa8-854d-545309433730)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@theofficialsting',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@theofficialsting'),
    updated_at = NOW()
WHERE id = '59a092d1-40ee-4fa8-854d-545309433730';

-- Suede (1d597ff3-eb6a-4d8b-afd8-13be1fefd2d5)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@suedehq',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@suedehq'),
    updated_at = NOW()
WHERE id = '1d597ff3-eb6a-4d8b-afd8-13be1fefd2d5';

-- Swedish House Mafia (4b609406-5d6c-413d-b431-026fe55d5790)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@swedishhousemafia',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@swedishhousemafia'),
    updated_at = NOW()
WHERE id = '4b609406-5d6c-413d-b431-026fe55d5790';

-- SWV (4c0a89a5-8fc2-405f-8766-21a6ce38b52f)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@officialswv',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@officialswv'),
    updated_at = NOW()
WHERE id = '4c0a89a5-8fc2-405f-8766-21a6ce38b52f';

-- T-Pain (6cc05a97-1c02-4546-84a1-70658f6656cf)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@tpain',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@tpain'),
    updated_at = NOW()
WHERE id = '6cc05a97-1c02-4546-84a1-70658f6656cf';

-- T.I. (c986f462-2441-4f59-8bb4-d0c9e87535c1)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@tip',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@tip'),
    updated_at = NOW()
WHERE id = 'c986f462-2441-4f59-8bb4-d0c9e87535c1';

-- Tame Impala (f52adfb4-5ef5-4b9e-b299-520e02206dbf)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@tameimpala',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@tameimpala'),
    updated_at = NOW()
WHERE id = 'f52adfb4-5ef5-4b9e-b299-520e02206dbf';

-- Tate McRae (316d4731-7e82-47c4-bf07-c5942fb49b0c)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@tatemcrae',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@tatemcrae'),
    updated_at = NOW()
WHERE id = '316d4731-7e82-47c4-bf07-c5942fb49b0c';

-- The 1975 (c8aa8a70-dd89-41a1-b13d-9b30d7e13771)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@the1975',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@the1975'),
    updated_at = NOW()
WHERE id = 'c8aa8a70-dd89-41a1-b13d-9b30d7e13771';

-- The Black Crowes (fb777f71-ccce-4de1-8de8-84b9a6c2b4de)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@theblackcrowes',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@theblackcrowes'),
    updated_at = NOW()
WHERE id = 'fb777f71-ccce-4de1-8de8-84b9a6c2b4de';

-- The Cardigans (69adab83-ced3-4010-a429-7557e415532c)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@thecardigansofficial',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@thecardigansofficial'),
    updated_at = NOW()
WHERE id = '69adab83-ced3-4010-a429-7557e415532c';

-- The Cars (defc44c8-0824-409a-b103-d6e4a867939f)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@thecars',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@thecars'),
    updated_at = NOW()
WHERE id = 'defc44c8-0824-409a-b103-d6e4a867939f';

-- The Cranberries (929e6c44-3f6c-485a-95ac-e9da9ccc35fd)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@thecranberries',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@thecranberries'),
    updated_at = NOW()
WHERE id = '929e6c44-3f6c-485a-95ac-e9da9ccc35fd';

-- The Doobie Brothers (d9e6954f-d7c8-424d-ba26-a1105360ea76)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@doobiebrothersofficial',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@doobiebrothersofficial'),
    updated_at = NOW()
WHERE id = 'd9e6954f-d7c8-424d-ba26-a1105360ea76';

-- The Human League (a784a7b1-b0df-475b-8a24-8a2c66cdd95e)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@humanleaguehq',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@humanleaguehq'),
    updated_at = NOW()
WHERE id = 'a784a7b1-b0df-475b-8a24-8a2c66cdd95e';

-- The Killers (fec4535d-93d5-4b9a-a285-e44bf881c80e)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@thekillers',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@thekillers'),
    updated_at = NOW()
WHERE id = 'fec4535d-93d5-4b9a-a285-e44bf881c80e';

-- The Kooks (d094a4f9-e048-440c-a5ca-70e91fedb92a)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@thekooks',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@thekooks'),
    updated_at = NOW()
WHERE id = 'd094a4f9-e048-440c-a5ca-70e91fedb92a';

-- The National (14d73898-ad60-4014-bab5-0dcd496f19d2)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@thenational',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@thenational'),
    updated_at = NOW()
WHERE id = '14d73898-ad60-4014-bab5-0dcd496f19d2';

-- The Smashing Pumpkins (f6fcb626-4bbe-4d9a-bf3e-14a2646e97f6)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@smashingpumpkins',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@smashingpumpkins'),
    updated_at = NOW()
WHERE id = 'f6fcb626-4bbe-4d9a-bf3e-14a2646e97f6';

-- The Vaccines (c4787964-dd88-48b8-a5df-4559ef48af2e)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@thevaccines',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@thevaccines'),
    updated_at = NOW()
WHERE id = 'c4787964-dd88-48b8-a5df-4559ef48af2e';

-- The Veronicas (d0131caa-6017-4dd0-bb80-97a8d72fc622)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@theveronicasmusic',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@theveronicasmusic'),
    updated_at = NOW()
WHERE id = 'd0131caa-6017-4dd0-bb80-97a8d72fc622';

-- The Weeknd (43935a2c-f52f-45d1-8220-e937878719aa)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@theweeknd',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@theweeknd'),
    updated_at = NOW()
WHERE id = '43935a2c-f52f-45d1-8220-e937878719aa';

-- The xx (c493641a-24af-4772-97e0-dbf39a10acc6)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@Thexx',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@Thexx'),
    updated_at = NOW()
WHERE id = 'c493641a-24af-4772-97e0-dbf39a10acc6';

-- Tiësto (e1726f1b-8986-4db1-817a-ee51b9571453)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@tiesto',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@tiesto'),
    updated_at = NOW()
WHERE id = 'e1726f1b-8986-4db1-817a-ee51b9571453';

-- Tinashe (a53e1ea9-167b-4f83-b8b1-d3275fe435a2)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@tinashenow',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@tinashenow'),
    updated_at = NOW()
WHERE id = 'a53e1ea9-167b-4f83-b8b1-d3275fe435a2';

-- Token (2ecef8e8-53bb-4a2e-9f33-76cbd5a5f302)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@tokenhiphop',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@tokenhiphop'),
    updated_at = NOW()
WHERE id = '2ecef8e8-53bb-4a2e-9f33-76cbd5a5f302';

-- Tones And I (f852c0cb-4bd0-4944-b5bc-46d10172c730)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@tonesandi',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@tonesandi'),
    updated_at = NOW()
WHERE id = 'f852c0cb-4bd0-4944-b5bc-46d10172c730';

-- Toni Braxton (ee5182aa-1e22-403b-9898-19140b471db4)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@tonibraxton',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@tonibraxton'),
    updated_at = NOW()
WHERE id = 'ee5182aa-1e22-403b-9898-19140b471db4';

-- Toots & The Maytals (4c3f64d7-b91e-43d9-b928-44417868a3af)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@tootsmaytals',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@tootsmaytals'),
    updated_at = NOW()
WHERE id = '4c3f64d7-b91e-43d9-b928-44417868a3af';

-- TOTO (1885439d-784d-48fd-8dea-9a4b5d5240d5)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@totothemselves',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@totothemselves'),
    updated_at = NOW()
WHERE id = '1885439d-784d-48fd-8dea-9a4b5d5240d5';

-- TV Girl (b725aa44-e4ee-4115-aae1-ee562b939299)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@tvgirl',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@tvgirl'),
    updated_at = NOW()
WHERE id = 'b725aa44-e4ee-4115-aae1-ee562b939299';

-- Vampire Weekend (69483788-ecb2-4105-bb60-609ae741ec55)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@vampireweekend',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@vampireweekend'),
    updated_at = NOW()
WHERE id = '69483788-ecb2-4105-bb60-609ae741ec55';

-- Van Morrison (8a49a5ab-9d9f-44c6-8876-df6c32809fcd)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@vanmorrisonofficial',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@vanmorrisonofficial'),
    updated_at = NOW()
WHERE id = '8a49a5ab-9d9f-44c6-8876-df6c32809fcd';

-- Vance Joy (5bf2cf1f-7090-4abd-bd31-d06ade914044)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@vancejoy',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@vancejoy'),
    updated_at = NOW()
WHERE id = '5bf2cf1f-7090-4abd-bd31-d06ade914044';

-- Vanessa Carlton (35b74440-f0a0-43e2-a688-e4ab3699db28)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@vanessacarltonactual',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@vanessacarltonactual'),
    updated_at = NOW()
WHERE id = '35b74440-f0a0-43e2-a688-e4ab3699db28';

-- Victoria Monét (83b7701d-b303-413a-acbe-ecf34f02fc05)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@VictoriaMonet',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@VictoriaMonet'),
    updated_at = NOW()
WHERE id = '83b7701d-b303-413a-acbe-ecf34f02fc05';

-- Westlife (c9dc4cf4-1c97-42f1-9841-25a80c610018)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@westlife',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@westlife'),
    updated_at = NOW()
WHERE id = 'c9dc4cf4-1c97-42f1-9841-25a80c610018';

-- Wilco (5695383f-9c7c-474c-b750-bbf7af452b58)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@wilco',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@wilco'),
    updated_at = NOW()
WHERE id = '5695383f-9c7c-474c-b750-bbf7af452b58';

-- will.i.am (2209f2f9-9f43-4fd9-ba3e-8f9d0f7ab1a7)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@iamwill',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@iamwill'),
    updated_at = NOW()
WHERE id = '2209f2f9-9f43-4fd9-ba3e-8f9d0f7ab1a7';

-- Wizkid (89282f81-e852-49d1-9bae-5eda914fa810)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@wizkidayo',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@wizkidayo'),
    updated_at = NOW()
WHERE id = '89282f81-e852-49d1-9bae-5eda914fa810';

-- Wu-Tang Clan (ab77829e-58b5-46d2-9f5d-85548a1b8b9b)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@wutangclan',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@wutangclan'),
    updated_at = NOW()
WHERE id = 'ab77829e-58b5-46d2-9f5d-85548a1b8b9b';

-- Yeah Yeah Yeahs (7b89b1f5-96c5-4b0b-9a4a-ffc29757e926)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@yeahyeahyeahs',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@yeahyeahyeahs'),
    updated_at = NOW()
WHERE id = '7b89b1f5-96c5-4b0b-9a4a-ffc29757e926';

-- Yeat (999ba6e3-c180-4136-abd9-ec5cfe93ac68)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@yeat',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@yeat'),
    updated_at = NOW()
WHERE id = '999ba6e3-c180-4136-abd9-ec5cfe93ac68';

-- YG (b7ffe939-b3ea-476e-a7a2-e03eb0ece84e)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@yg',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@yg'),
    updated_at = NOW()
WHERE id = 'b7ffe939-b3ea-476e-a7a2-e03eb0ece84e';

-- Yo Yo Honey Singh (c5b82246-5ab9-48a9-92e0-826acf3decdd)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@yoyohoneysingh',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@yoyohoneysingh'),
    updated_at = NOW()
WHERE id = 'c5b82246-5ab9-48a9-92e0-826acf3decdd';

-- Yusuf / Cat Stevens (26fe3e89-e631-43c2-8e43-156db644563f)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@YusufCatStevens',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@YusufCatStevens'),
    updated_at = NOW()
WHERE id = '26fe3e89-e631-43c2-8e43-156db644563f';

-- Zara Larsson (9a2aaf01-d358-4729-b767-ba7fe2ab83e6)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@zaralarsson',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@zaralarsson'),
    updated_at = NOW()
WHERE id = '9a2aaf01-d358-4729-b767-ba7fe2ab83e6';

-- ZAYN (35be0839-cbb4-40ef-a30b-bae61c20972c)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@zayn',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@zayn'),
    updated_at = NOW()
WHERE id = '35be0839-cbb4-40ef-a30b-bae61c20972c';

-- Zedd (ba668f11-d2c4-45ce-970e-dd58dfdf6f70)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@zedd',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@zedd'),
    updated_at = NOW()
WHERE id = 'ba668f11-d2c4-45ce-970e-dd58dfdf6f70';

-- Ziggy Marley (1fd3411d-96c8-4474-a6ea-c0960527722f)
UPDATE public.artists
SET
    threads_url = 'https://www.threads.net/@ziggymarley',
    social_links = COALESCE(social_links, '{}'::jsonb) || jsonb_build_object('threads', 'https://www.threads.net/@ziggymarley'),
    updated_at = NOW()
WHERE id = '1fd3411d-96c8-4474-a6ea-c0960527722f';

COMMIT;
