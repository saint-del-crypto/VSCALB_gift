import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { pinyin } from 'https://esm.sh/pinyin-pro@3';
const url='https://nvtbiqphiaeraithijmj.supabase.co', key='sb_publishable_F55iX1i1yBgq4bcq4Vf5AA_R6-OQMo1';
const db=createClient(url,key,{auth:{storageKey:'vsclab-participant'}}), admin=createClient(url,key,{auth:{storageKey:'vsclab-admin'}});
const $=s=>document.querySelector(s), notice=$('#notice'); let mode=null;
function msg(s){notice.textContent=s;notice.hidden=false;notice.scrollIntoView({behavior:'smooth',block:'nearest'})}
function el(tag,text,cls){const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e}
function box(label,value,cls){const b=el('div','','result-box');b.append(el('small',label),el('div',value,cls));return b}
async function check(res){if(res.error)throw res.error;return res.data}
async function init(){let s=await check(await db.auth.getSession());if(!s.session)await check(await db.auth.signInAnonymously());await refresh();let a=await check(await admin.auth.getSession());adminState(!!a.session)}
const hintInput=$('#hint');
hintInput.readOnly=false;hintInput.placeholder='例如：吸塵器';hintInput.removeAttribute('maxlength');
document.querySelector('label[for="hint"]').textContent='你的中文願望';
document.querySelector('.card .muted').textContent='姓名及完整願望將儲存於資料庫，其他參加者僅能查看抽中的注音線索。';
document.querySelector('.section-title p').textContent='輸入中文願望，系統自動產生注音線索。';
document.querySelector('.intro p').textContent='';
$('#hintHelp').textContent='僅限 1～30 個中文字，不接受空格、英文、數字或符號。';
const preview=el('p','','muted');preview.setAttribute('aria-live','polite');
document.querySelector('.bopomofo').replaceWith(preview);
const initials={b:'ㄅ',p:'ㄆ',m:'ㄇ',f:'ㄈ',d:'ㄉ',t:'ㄊ',n:'ㄋ',l:'ㄌ',g:'ㄍ',k:'ㄎ',h:'ㄏ',j:'ㄐ',q:'ㄑ',x:'ㄒ',zh:'ㄓ',ch:'ㄔ',sh:'ㄕ',r:'ㄖ',z:'ㄗ',c:'ㄘ',s:'ㄙ',a:'ㄚ',o:'ㄛ',e:'ㄜ',i:'ㄧ',u:'ㄨ',v:'ㄩ','ü':'ㄩ',y:'ㄧ',w:'ㄨ'};
function convertWish(value){
 const chars=Array.from(value);
 if(chars.length<1||chars.length>30||!/^[一-龯㐀-䶿𠀀-𪛟]+$/u.test(value))throw new Error('請輸入 1～30 個純中文字，不可包含其他字元。');
 const syllables=pinyin(value,{toneType:'none',type:'array'});
 if(syllables.length!==chars.length)throw new Error('部分中文字無法辨識，請更換用字。');
 return syllables.map(raw=>{
 const x=raw.toLowerCase();
 if(!/^[a-züv]+$/.test(x))throw new Error('部分中文字無法辨識，請更換用字。');
 if(x.startsWith('yu'))return 'ㄩ';
 if(x.startsWith('ai'))return 'ㄞ';if(x.startsWith('ei'))return 'ㄟ';if(x.startsWith('ao'))return 'ㄠ';if(x.startsWith('ou'))return 'ㄡ';
 if(x.startsWith('ang'))return 'ㄤ';if(x.startsWith('eng'))return 'ㄥ';if(x.startsWith('an'))return 'ㄢ';if(x.startsWith('en'))return 'ㄣ';if(x==='er')return 'ㄦ';
 const b=initials[x.slice(0,2)]||initials[x[0]];if(!b)throw new Error('無法轉換注音');return b;
 }).join('');
}
let composing=false;
function syncHint(){hintInput.setCustomValidity('');if(!hintInput.value){preview.textContent='';return}try{preview.textContent='自動轉換：'+convertWish(hintInput.value)}catch(e){preview.textContent=e.message;hintInput.setCustomValidity(e.message)}}
hintInput.addEventListener('compositionstart',()=>{composing=true;hintInput.setCustomValidity('')});
hintInput.addEventListener('compositionend',()=>{composing=false;syncHint()});
hintInput.addEventListener('input',e=>{if(!composing&&!e.isComposing)syncHint()});
function setKeyboardLocked(locked){$('#saveWish').disabled=locked;hintInput.disabled=locked;$('#nickname').disabled=locked}
async function refresh(){setKeyboardLocked(true);mode=await check(await db.rpc('gift_active_mode'));if(!['test','live'].includes(mode))throw new Error('活動尚未設定');$('#mode').value=mode;$('#adminMode').textContent='目前操作：'+(mode==='test'?'測試模式':'正式模式');$('#resetTest').hidden=mode!=='test';const status=await check(await db.rpc('gift_status',{p_mode:mode})), mine=await check(await db.rpc('gift_mine',{p_mode:mode}));$('#statusText').textContent=`已有 ${status.count} 人完成填寫`;$('#statusBadge').textContent=status.drawn?'抽籤已完成':'願望收集中';const out=$('#resultContent');out.replaceChildren();if(!mine){$('#nickname').value='';$('#hint').value='';syncHint();setKeyboardLocked(status.drawn);out.append(el('p','填寫願望後，等待管理員開始抽籤。','muted'));return}$('#nickname').value=mine.nickname;$('#hint').value=mine.my_wish||'';syncHint();preview.textContent='已儲存線索：'+mine.my_hint;setKeyboardLocked(status.drawn);if(!status.drawn){out.append(box('你的收禮編號',mine.receive_code,'code'),el('p','請妥善保存這個編號，尾牙時憑它領取禮物。','muted'));return}out.append(box('你抽到的注音線索',mine.send_hint,'hint'),box('請貼在送出禮物上的編號',mine.send_code,'code'),box('你自己的收禮編號',mine.receive_code,'code'))}
$('#wishForm').addEventListener('submit',async e=>{e.preventDefault();try{if(composing||!mode)return;const hint=convertWish(hintInput.value);await check(await db.rpc('gift_submit_full',{p_mode:mode,p_name:$('#nickname').value,p_hint:hint,p_wish:hintInput.value}));await refresh();msg('資料已儲存。')}catch(e){msg(e.message)}});
$('#refresh').onclick=()=>refresh().catch(e=>msg(e.message));$('#adminOpen').onclick=()=>{$('#adminDialog').showModal();if(!$('#adminActions').hidden)loadAdminData();};$('#closeDialog').onclick=()=>$('#adminDialog').close();$('#closeAdmin').onclick=()=>$('#adminDialog').close();
function adminState(on){$('#adminMode').textContent='目前操作：'+(mode==='test'?'測試模式':'正式模式');$('#adminForm').hidden=on;$('#adminActions').hidden=!on;$('#adminPassword').value=''}
$('#adminForm').onsubmit=async e=>{e.preventDefault();try{await check(await admin.auth.signInWithPassword({email:$('#adminEmail').value,password:$('#adminPassword').value}));adminState(true);$('#dataMode').value=mode||'test';await loadAdminData()}catch(e){msg('管理員登入失敗：'+e.message)}};
$('#signout').onclick=async()=>{await admin.auth.signOut();clearAdminData();$('#adminEmail').value='';adminState(false)};
$('#draw').onclick=async()=>{if(!confirm(`確定要對「${mode==='test'?'測試模式':'正式模式'}」開始抽籤？抽籤後會鎖定，不能重抽。`))return;try{let r=await check(await admin.rpc('gift_draw',{p_mode:mode}));$('#adminDialog').close();await refresh();msg(`抽籤完成，共 ${r.count} 人。`);await loadAdminData()}catch(e){msg('無法抽籤：'+e.message)}};
setKeyboardLocked(true);init().catch(e=>msg('連線或登入失敗：'+e.message+'。請確認已完成資料庫設定並啟用匿名登入。'));

$('#mode').onchange=async e=>{const next=e.target.value;if(!confirm('確定切換全站活動模式？所有參加者重新整理後將使用新模式。')){e.target.value=mode;return}try{await check(await admin.rpc('gift_set_mode',{p_mode:next}));await refresh();msg('活動模式已更新。');$('#dataMode').value=mode;await loadAdminData()}catch(e){e.target.value=mode;msg(e.message)}};
$('#resetTest').onclick=async()=>{if(!confirm('確定刪除所有測試資料？正式資料不受影響。'))return;try{await check(await admin.rpc('gift_reset_test'));await refresh();msg('測試資料已清除。');await loadAdminData()}catch(e){msg(e.message)}};

let adminRows=[], dataRequest=0;
const dataFields=['name','wish','hint','receive_code','recipient_name','recipient_wish','send_code'];
function clearAdminData(){dataRequest++;adminRows=[];$('#dataTable tbody').replaceChildren();$('#dataSummary').textContent='';$('#exportData').disabled=true}
function filteredRows(){const q=$('#dataSearch').value.trim().toLowerCase();return adminRows.filter(r=>dataFields.some(k=>String(r[k]??'').toLowerCase().includes(q)))}
function renderAdminData(){
 const rows=filteredRows(), body=$('#dataTable tbody');body.replaceChildren();
 const counts=new Map();for(const r of adminRows){const k=r.name.trim();counts.set(k,(counts.get(k)||0)+1)}
 for(const r of rows){const tr=el('tr','');for(const k of dataFields){const td=el('td',r[k]??'—');if(k==='name'&&counts.get(r.name.trim())>1){td.textContent+='（重複）';td.className='data-warning'}tr.append(td)}body.append(tr)}
 const paired=adminRows.filter(r=>r.send_code).length;
 const duplicateNames=[...counts.values()].filter(n=>n>1).length;
 const invalid=adminRows.filter(r=>r.self_match||!r.wish||!/^(?!000)[0-9]{3}$/.test(r.receive_code)).length;
 const duplicateTargets=paired-new Set(adminRows.filter(r=>r.send_code).map(r=>r.send_code)).size;
 $('#dataSummary').textContent='登記 '+adminRows.length+'｜配對 '+paired+'｜顯示 '+rows.length+'｜重複姓名 '+duplicateNames+' 組｜缺願望／編號異常／自配 '+invalid+' 筆｜重複配對 '+duplicateTargets;
 $('#exportData').disabled=rows.length===0;
}
async function loadAdminData(){
 clearAdminData();const req=dataRequest;$('#dataSummary').textContent='載入中…';
 try{const rows=await check(await admin.rpc('gift_admin_entries',{p_mode:$('#dataMode').value}));if(req!==dataRequest||$('#adminActions').hidden)return;adminRows=rows||[];renderAdminData()}catch(e){if(req===dataRequest)$('#dataSummary').textContent='無法載入：'+e.message}
}
$('#loadData').onclick=loadAdminData;$('#dataMode').onchange=loadAdminData;$('#dataSearch').oninput=renderAdminData;
$('#exportData').onclick=()=>{
 if($('#adminActions').hidden)return;
 const cell=v=>{let x=String(v??'');if(/^[\s]*[=+\-@\t\r\n]/.test(x))x="'"+x;return '"'+x.replace(/"/g,'""')+'"'};
 const lines=[['姓名','完整願望','注音','收禮編號','送禮對象','對方願望','送禮編號'].map(cell).join(','),...filteredRows().map(r=>dataFields.map(k=>cell(r[k])).join(','))];
 const blob=new Blob(['\ufeff'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'}), url=URL.createObjectURL(blob), a=document.createElement('a');a.href=url;a.download='VSCLAB-'+$('#dataMode').value+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
$('#adminDialog').addEventListener('close',clearAdminData);
