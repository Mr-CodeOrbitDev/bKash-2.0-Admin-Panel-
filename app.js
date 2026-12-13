const API=(window.ADMIN_CONFIG?.API_BASE_URL||'').trim().replace(/\/$/,'');
let token=sessionStorage.getItem('adminToken')||'';
const $=id=>document.getElementById(id);
const headers=()=>({'Content-Type':'application/json','Authorization':`Bearer ${token}`});
function ensureApiConfigured(){
  if(!API||API.includes('YOUR-BACKEND')) throw new Error('Backend URL is not configured. Set API_BASE_URL in config.js after backend deployment.');
}
function showDashboard(on){
  $('login').classList.toggle('hidden',on);
  $('dashboard').classList.toggle('hidden',!on);
}
function clearSession(){
  token='';
  sessionStorage.removeItem('adminToken');
  showDashboard(false);
}
async function request(path,options={}){
  ensureApiConfigured();
  const response=await fetch(API+path,{...options,headers:{...headers(),...(options.headers||{})}});
  const data=await response.json().catch(()=>({}));
  if(response.status===401){
    clearSession();
    throw new Error('Admin session expired. Please sign in again.');
  }
  if(!response.ok) throw new Error(data.message||'Request failed');
  return data;
}
$('loginForm').addEventListener('submit',async e=>{
  e.preventDefault();
  $('loginError').textContent='';
  const submit=e.currentTarget.querySelector('button[type="submit"],button:not([type])');
  const form=new FormData(e.currentTarget);
  if(submit) submit.disabled=true;
  try{
    ensureApiConfigured();
    const response=await fetch(API+'/api/v1/admin/login',{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({email:form.get('email'),password:form.get('password')})
    });
    const data=await response.json().catch(()=>({}));
    if(!response.ok) throw new Error(data.message||'Sign in failed');
    if(!data.token) throw new Error('The server did not return an admin session token.');
    token=data.token;
    sessionStorage.setItem('adminToken',token);
    showDashboard(true);
    await loadAccounts();
  }catch(err){
    $('loginError').textContent=err.message||'Unable to sign in.';
  }finally{
    if(submit) submit.disabled=false;
  }
});
async function loadAccounts(){
  const target=$('accounts');
  target.textContent='Loading…';
  try{
    const data=await request('/api/v1/admin/users');
    target.replaceChildren();
    if(!Array.isArray(data.users)||data.users.length===0){
      target.textContent='No accounts created yet.';
      return;
    }
    for(const user of data.users){
      const row=document.createElement('div');
      row.className='account';
      const info=document.createElement('div');
      const name=document.createElement('strong');
      name.textContent=user.display_name||'Sandbox account';
      const phone=document.createElement('small');
      phone.textContent=`${user.phone_number} · ${user.is_active?'Active':'Disabled'}`;
      info.append(name,phone);
      const actions=document.createElement('div');
      actions.className='actions';
      const reset=document.createElement('button');
      reset.type='button';
      reset.textContent='Reset PIN';
      reset.onclick=async()=>{
        const pin=prompt('Enter a new 6-digit app PIN');
        if(pin===null)return;
        if(!/^\d{6}$/.test(pin)){
          alert('PIN must be exactly 6 digits');
          return;
        }
        reset.disabled=true;
        try{
          await request(`/api/v1/admin/users/${encodeURIComponent(user.id)}`,{
            method:'PATCH',
            body:JSON.stringify({pin})
          });
          alert('PIN updated successfully.');
          await loadAccounts();
        }catch(err){
          alert(err.message);
        }finally{
          reset.disabled=false;
        }
      };
      const toggle=document.createElement('button');
      toggle.type='button';
      toggle.className='secondary';
      toggle.textContent=user.is_active?'Disable':'Enable';
      toggle.onclick=async()=>{
        toggle.disabled=true;
        try{
          await request(`/api/v1/admin/users/${encodeURIComponent(user.id)}`,{
            method:'PATCH',
            body:JSON.stringify({isActive:!user.is_active})
          });
          await loadAccounts();
        }catch(err){
          alert(err.message);
        }finally{
          toggle.disabled=false;
        }
      };
      actions.append(reset,toggle);
      row.append(info,actions);
      target.append(row);
    }
  }catch(err){
    target.textContent=err.message;
  }
}
$('createForm').addEventListener('submit',async e=>{
  e.preventDefault();
  $('createError').textContent='';
  const createForm=e.currentTarget;
  const form=new FormData(createForm);
  const submit=createForm.querySelector('button[type="submit"],button:not([type])');
  if(submit)submit.disabled=true;
  try{
    await request('/api/v1/admin/users',{
      method:'POST',
      body:JSON.stringify({
        phoneNumber:String(form.get('phoneNumber')||'').trim(),
        pin:String(form.get('pin')||''),
        displayName:String(form.get('displayName')||'').trim()
      })
    });
    createForm.reset();
    await loadAccounts();
  }catch(err){
    $('createError').textContent=err.message;
  }finally{
    if(submit)submit.disabled=false;
  }
});
$('refresh').onclick=loadAccounts;
$('logout').onclick=clearSession;
if(token){
  showDashboard(true);
  loadAccounts();
}else{
  showDashboard(false);
}
