import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const url='https://nvtbiqphiaeraithijmj.supabase.co', key='sb_publishable_F55iX1i1yBgq4bcq4Vf5AA_R6-OQMo1';
const db=createClient(url,key,{auth:{storageKey:'vsclab-participant'}}), admin=createClient(url,key,{auth:{storageKey:'vsclab-admin'}});
const $=s=>document.querySelector(s), notice=$('#notice'); let mode='test';
function msg(s){notice.textContent=s;notice.hidden=false;notice.scrollIntoView({behavior:'smooth',block:'nearest'})}
function el(tag,text,cls){const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e}
function box(label,value,cls){const b=el('div','','result-box');b.append(el('small',label),el('div',value,cls));return b}
async function check(res){if(res.error)throw res.error;return res.data}
async function init(){let s=await check(await db.auth.getSession());if(!s.session)await check(await db.auth.signInAnonymously());await refresh();let a=await check(await admin.auth.getSession());adminState(!!a.session)}
function syncHint(){ $('#hintCount').textContent=`${$('#hint').value.length} / 30` }
function setKeyboardLocked(locked){$('#saveWish').disabled=locked;document.querySelectorAll('.bopomofo button').forEach(b=>b.disabled=locked)}
const symbols='ㄅㄆㄇㄈㄉㄊㄋㄌㄍㄎㄏㄐㄑㄒㄓㄔㄕㄖㄗㄘㄙㄧㄨㄩㄚㄛㄜㄝㄞㄟㄠㄡㄢㄣㄤㄥㄦ';
for(const symbol of symbols){const b=el('button',symbol);b.type='button';b.setAttribute('aria-label','輸入 '+symbol);b.onclick=()=>{if($('#hint').value.length<30){$('#hint').value+=symbol;$('#hint').setCustomValidity('');syncHint()}};$('#keys').append(b)}
$('#backspace').onclick=()=>{$('#hint').value=$('#hint').value.slice(0,-1);syncHint()};$('#clearHint').onclick=()=>{$('#hint').value='';syncHint()};
async function refresh(){const status=await check(await db.rpc('gift_status',{p_mode:mode})), mine=await check(await db.rpc('gift_mine',{p_mode:mode}));$('#statusText').textContent=`已有 ${status.count} 人完成填寫`;$('#statusBadge').textContent=status.drawn?'抽籤已完成':'願望收集中';const out=$('#resultContent');out.replaceChildren();if(!mine){$('#nickname').value='';$('#hint').value='';syncHint();setKeyboardLocked(status.drawn);out.append(el('div','✧','empty'),el('p','填寫願望後，等待管理員開始抽籤。','muted'));return}$('#nickname').value=mine.nickname;$('#hint').value=mine.my_hint;syncHint();setKeyboardLocked(status.drawn);if(!status.drawn){out.append(box('你的收禮編號',mine.receive_code,'code'),el('p','請妥善保存這個編號，尾牙時憑它領取禮物。','muted'));return}out.append(box('你抽到的注音線索',mine.send_hint,'hint'),box('請貼在送出禮物上的編號',mine.send_code,'code'),box('你自己的收禮編號',mine.receive_code,'code'))}
$('#wishForm').addEventListener('submit',async e=>{e.preventDefault();try{const hint=$('#hint').value.replace(/\s/g,'');if(!hint){$('#hint').setCustomValidity('請使用注音鍵盤輸入願望線索');$('#hint').reportValidity();return}await check(await db.rpc('gift_submit',{p_mode:mode,p_name:$('#nickname').value,p_hint:hint}));await refresh();msg('願望已儲存，請保留目前的瀏覽器資料。')}catch(e){msg(e.message)}});
$('#refresh').onclick=()=>refresh().catch(e=>msg(e.message));$('#adminOpen').onclick=()=>$('#adminDialog').showModal();$('#closeDialog').onclick=()=>$('#adminDialog').close();$('#closeAdmin').onclick=()=>$('#adminDialog').close();
function adminState(on){$('#adminMode').textContent='目前操作：'+(mode==='test'?'測試模式':'正式模式');$('#adminForm').hidden=on;$('#adminActions').hidden=!on;$('#adminPassword').value=''}
$('#adminForm').onsubmit=async e=>{e.preventDefault();try{await check(await admin.auth.signInWithPassword({email:$('#adminEmail').value,password:$('#adminPassword').value}));adminState(true)}catch(e){msg('管理員登入失敗：'+e.message)}};
$('#signout').onclick=async()=>{await admin.auth.signOut();adminState(false)};
$('#draw').onclick=async()=>{if(!confirm(`確定要對「${mode==='test'?'測試模式':'正式模式'}」開始抽籤？抽籤後會鎖定，不能重抽。`))return;try{let r=await check(await admin.rpc('gift_draw',{p_mode:mode}));$('#adminDialog').close();await refresh();msg(`抽籤完成，共 ${r.count} 人。`)}catch(e){msg('無法抽籤：'+e.message)}};
init().catch(e=>msg('連線或登入失敗：'+e.message+'。請確認已完成資料庫設定並啟用匿名登入。'));

$('#mode').onchange=async e=>{mode=e.target.value;$('#modeLabel').textContent=mode==='test'?'測試模式':'正式模式';$('#adminMode').textContent='目前操作：'+(mode==='test'?'測試模式':'正式模式');$('#resetTest').hidden=mode!=='test';try{await refresh()}catch(e){msg(e.message)}};
$('#resetTest').onclick=async()=>{if(!confirm('確定刪除所有測試資料？正式資料不受影響。'))return;try{await check(await admin.rpc('gift_reset_test'));await refresh();msg('測試資料已清除。')}catch(e){msg(e.message)}};
