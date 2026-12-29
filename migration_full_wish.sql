BEGIN;
ALTER TABLE gift_private.entries ADD COLUMN IF NOT EXISTS wish_text text;
ALTER TABLE gift_private.entries DROP CONSTRAINT IF EXISTS wish_text_valid;
ALTER TABLE gift_private.entries ADD CONSTRAINT wish_text_valid CHECK (wish_text IS NULL OR (char_length(wish_text) BETWEEN 1 AND 30 AND wish_text ~ '^[一-龯㐀-䶿𠀀-𪛟]+$' AND char_length(wish_text)=char_length(hint)));
CREATE OR REPLACE FUNCTION public.gift_submit_full(p_mode text,p_name text,p_hint text,p_wish text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); locked boolean; new_code text;
BEGIN
 PERFORM gift_private.check_mode(p_mode);
 IF u IS NULL THEN RAISE EXCEPTION '請先登入'; END IF;
 IF p_name IS NULL OR char_length(trim(p_name)) NOT BETWEEN 1 AND 30 THEN RAISE EXCEPTION '請輸入姓名'; END IF;
 IF p_wish IS NULL OR char_length(p_wish) NOT BETWEEN 1 AND 30 OR p_wish !~ '^[一-龯㐀-䶿𠀀-𪛟]+$' OR p_hint IS NULL OR p_hint !~ '^[ㄅ-ㄩ]{1,30}$' OR char_length(p_hint)<>char_length(p_wish) THEN RAISE EXCEPTION '中文願望或注音格式錯誤'; END IF;
 SELECT drawn INTO locked FROM gift_private.events WHERE mode=p_mode FOR UPDATE;
 IF locked THEN RAISE EXCEPTION '抽籤已完成，無法修改'; END IF;
 SELECT gift_code INTO new_code FROM gift_private.entries WHERE mode=p_mode AND uid=u;
 IF new_code IS NULL THEN
 SELECT lpad(n::text,3,'0') INTO new_code FROM generate_series(1,999) g(n) WHERE NOT EXISTS (SELECT 1 FROM gift_private.entries a WHERE a.mode=p_mode AND a.gift_code=lpad(n::text,3,'0')) ORDER BY random() LIMIT 1;
 IF new_code IS NULL THEN RAISE EXCEPTION '編號已用完'; END IF;
 END IF;
 INSERT INTO gift_private.entries(mode,uid,nickname,hint,gift_code,wish_text) VALUES(p_mode,u,trim(p_name),p_hint,new_code,p_wish) ON CONFLICT(mode,uid) DO UPDATE SET nickname=excluded.nickname,hint=excluded.hint,wish_text=excluded.wish_text;
 RETURN public.gift_mine(p_mode);
END $$;
CREATE OR REPLACE FUNCTION public.gift_mine(p_mode text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ BEGIN PERFORM gift_private.check_mode(p_mode); IF auth.uid() IS NULL THEN RAISE EXCEPTION '請先登入'; END IF; RETURN (SELECT jsonb_build_object('nickname',a.nickname,'my_hint',a.hint,'my_wish',a.wish_text,'receive_code',a.gift_code,'drawn',e.drawn,'send_hint',CASE WHEN e.drawn THEN b.hint END,'send_code',CASE WHEN e.drawn THEN b.gift_code END) FROM gift_private.entries a JOIN gift_private.events e ON e.mode=a.mode LEFT JOIN gift_private.entries b ON b.mode=a.mode AND b.uid=a.recipient WHERE a.uid=auth.uid() AND a.mode=p_mode); END $$;
REVOKE EXECUTE ON FUNCTION public.gift_submit(text,text,text) FROM PUBLIC,anon,authenticated;
REVOKE EXECUTE ON FUNCTION public.gift_submit_full(text,text,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.gift_submit_full(text,text,text,text) TO authenticated;
COMMIT;
