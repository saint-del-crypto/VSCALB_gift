BEGIN;
CREATE TABLE IF NOT EXISTS gift_private.settings (singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton), active_mode text NOT NULL REFERENCES gift_private.events(mode));
INSERT INTO gift_private.settings(singleton,active_mode) VALUES(true,'test') ON CONFLICT DO NOTHING;
ALTER TABLE gift_private.settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON gift_private.settings FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION public.gift_active_mode() RETURNS text LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$ SELECT active_mode FROM gift_private.settings WHERE singleton AND auth.uid() IS NOT NULL $$;
CREATE OR REPLACE FUNCTION public.gift_set_mode(p_mode text) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ BEGIN PERFORM gift_private.check_admin(); PERFORM gift_private.check_mode(p_mode); UPDATE gift_private.settings SET active_mode=p_mode WHERE singleton; RETURN p_mode; END $$;
CREATE OR REPLACE FUNCTION gift_private.require_active(p_mode text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ DECLARE current_mode text; BEGIN SELECT active_mode INTO current_mode FROM gift_private.settings WHERE singleton FOR SHARE; IF p_mode IS DISTINCT FROM current_mode THEN RAISE EXCEPTION '活動狀態已更新，請重新整理'; END IF; END $$;
-- Wrap existing RPCs so old clients cannot bypass active mode.
DO $$
DECLARE sig text; nm text; src text;
BEGIN
 FOREACH sig IN ARRAY ARRAY['gift_status(text)','gift_mine(text)','gift_submit_full(text,text,text,text)','gift_draw(text)'] LOOP
  nm:=split_part(sig,'(',1);
  SELECT pg_get_functiondef(to_regprocedure('public.'||sig)) INTO src;
  IF src IS NULL THEN RAISE EXCEPTION '請先執行 migration_full_wish.sql'; END IF;
  IF position('PERFORM gift_private.require_active(p_mode);' IN src)=0 THEN
   src:=regexp_replace(src,'(BEGIN[[:space:]]*)','\1PERFORM gift_private.require_active(p_mode); ', 'i');
   EXECUTE src;
  END IF;
 END LOOP;
END $$;
REVOKE EXECUTE ON FUNCTION gift_private.require_active(text) FROM PUBLIC,anon,authenticated;
REVOKE EXECUTE ON FUNCTION public.gift_active_mode(),public.gift_set_mode(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.gift_active_mode(),public.gift_set_mode(text) TO authenticated;
COMMIT;