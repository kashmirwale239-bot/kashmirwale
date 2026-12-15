/*
# Listing review notes

Lets the owner send a listing back to a vendor with a reason ("photo is blurry",
"add the back view") instead of silently leaving it unlisted.

Listing status is derived, no enum needed:
  - is_listed = true                        → Live
  - is_listed = false, review_note = ''     → In review
  - is_listed = false, review_note <> ''    → Changes requested

Only the admin can write `review_note` / `reviewed_at`. A vendor edit keeps the old note
(the admin clears or replaces it on the next review).
*/

BEGIN;

ALTER TABLE products ADD COLUMN IF NOT EXISTS review_note text NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN IF NOT EXISTS reviewed_at timestamptz;

CREATE OR REPLACE FUNCTION public.protect_review_note()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF public.is_admin() THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.review_note := '';
    NEW.reviewed_at := NULL;
  ELSE
    NEW.review_note := OLD.review_note;
    NEW.reviewed_at := OLD.reviewed_at;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_review_note_trigger ON products;
CREATE TRIGGER protect_review_note_trigger BEFORE INSERT OR UPDATE ON products
FOR EACH ROW EXECUTE FUNCTION public.protect_review_note();

COMMIT;
