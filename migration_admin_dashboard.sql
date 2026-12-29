BEGIN;
CREATE OR REPLACE FUNCTION public.gift_admin_entries(p_mode text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 PERFORM gift_private.check_admin();
 PERFORM gift_private.check_mode(p_mode);
 RETURN (SELECT coalesce(jsonb_agg(jsonb_build_object('name',a.nickname,'wish',a.wish_text,'hint',a.hint,'receive_code',a.gift_code,'recipient_name',b.nickname,'recipient_wish',b.wish_text,'send_code',b.gift_code,'self_match',a.uid=a.recipient) ORDER BY a.nickname,a.gift_code),'[]'::jsonb) FROM gift_private.entries a LEFT JOIN gift_private.entries b ON a.mode=b.mode AND a.recipient=b.uid WHERE a.mode=p_mode);
END $$;
REVOKE EXECUTE ON FUNCTION public.gift_admin_entries(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.gift_admin_entries(text) TO authenticated;
COMMIT;