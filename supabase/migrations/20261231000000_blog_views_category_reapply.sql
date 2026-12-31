-- Re-apply 20260420000001_blog_views_category. That migration is recorded as
-- applied on the remote, but its columns and RPC were missing, so every post
-- open 404'd on increment_blog_views and the hit counter sat at zero.
-- Idempotent and additive.
ALTER TABLE public.blog_posts ADD COLUMN IF NOT EXISTS views INTEGER DEFAULT 0;
ALTER TABLE public.blog_posts ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'general';

CREATE OR REPLACE FUNCTION public.increment_blog_views(post_id UUID)
RETURNS void AS $$
BEGIN
  UPDATE public.blog_posts SET views = COALESCE(views, 0) + 1 WHERE id = post_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.increment_blog_views(UUID) TO anon, authenticated;
