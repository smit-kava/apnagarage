import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import type { Job, Machine, Mechanic, DirectoryUser } from '../features/workshop/types';

export const DEMO_PASSWORD = 'Garage@12345!';
export const demoEnabled = import.meta.env.DEV;
const storageKey = 'apna_workshop_demo_v1';
type DemoData = { mechanics: Mechanic[]; machines: Machine[]; jobs: Job[]; customers?: DirectoryUser[] };
const initial: DemoData = {
  customers: [
    {id:'101',name:'Jay Mehta',username:null,mobile:'9825012345',kind:'CUSTOMER',active:true,specialization:'',address:'Ahmedabad'},
    {id:'102',name:'Pooja Shah',username:null,mobile:'9825012346',kind:'CUSTOMER',active:true,specialization:'',address:'Surat'},
    {id:'103',name:'Amit Parmar',username:null,mobile:'9825012347',kind:'CUSTOMER',active:true,specialization:'',address:'Vadodara'},
  ],
  mechanics: [
    { user_id:'11',username:'ravi',full_name:'Ravi Patel',mobile:'9876543210',is_active:true,specialization:'Engine diagnostics',working:1,completed:24 },
    { user_id:'12',username:'imran',full_name:'Imran Shaikh',mobile:'9876543211',is_active:true,specialization:'Electrical systems',working:1,completed:18 },
    { user_id:'13',username:'neha',full_name:'Neha Chauhan',mobile:'9876543212',is_active:true,specialization:'Wheel alignment',working:0,completed:12 },
    { user_id:'14',username:'aman',full_name:'Aman Desai',mobile:'9876543213',is_active:false,specialization:'General service',working:0,completed:0 },
  ],
  machines: [
    { machine_id:'21',name:'Hydraulic lift',code:'LFT-01',condition:'IN_USE',notes:'Service bay 1' },
    { machine_id:'22',name:'Diagnostic scanner',code:'DIA-02',condition:'IN_USE',notes:'Diagnostics bay' },
    { machine_id:'23',name:'Wheel balancer',code:'WBL-03',condition:'AVAILABLE',notes:'Service bay 2' },
    { machine_id:'24',name:'Air compressor',code:'CMP-04',condition:'MAINTENANCE',notes:'Utility room' },
  ],
  jobs: [
    { job_id:'31',mechanic_id:'11',full_name:'Ravi Patel',machine_name:'Hydraulic lift',title:'Engine inspection',status:'WORKING',created_at:new Date().toISOString() },
    { job_id:'32',mechanic_id:'12',full_name:'Imran Shaikh',machine_name:'Diagnostic scanner',title:'Electrical diagnostics',status:'WORKING',created_at:new Date().toISOString() },
    { job_id:'33',mechanic_id:'13',full_name:'Neha Chauhan',machine_name:'Wheel balancer',title:'Wheel alignment',status:'ASSIGNED',created_at:new Date().toISOString() },
    { job_id:'34',mechanic_id:'11',full_name:'Ravi Patel',machine_name:'Hydraulic lift',title:'Scheduled oil service',status:'COMPLETED',created_at:new Date().toISOString() },
  ],
};
function read(): DemoData {
  try { const stored=localStorage.getItem(storageKey); if(stored)return JSON.parse(stored) as DemoData; } catch { /* use initial data */ }
  return structuredClone(initial);
}
export function resetDemo() { localStorage.removeItem(storageKey); }
export function demoUser(identifier: string, password: string) {
  if (!demoEnabled || password!==DEMO_PASSWORD) return null;
  const id=identifier.trim().toLowerCase();
  if (id==='admin' || id==='9638986705') return {userId:1,garageId:1,fullName:'Demo Admin',role:'OWNER'};
  const mechanic=read().mechanics.find(m=>m.is_active && (m.username?.toLowerCase()===id || m.mobile===id));
  return mechanic ? {userId:Number(mechanic.user_id),garageId:1,fullName:mechanic.full_name,role:'STAFF'} : null;
}
export const demoAdapter: AxiosAdapter = async (config: InternalAxiosRequestConfig) => {
  if (!demoEnabled) throw new Error('Demo is unavailable');
  const data=read(); const path=config.url || ''; const method=config.method?.toUpperCase();
  const body=typeof config.data==='string' ? JSON.parse(config.data) : config.data || {};
  const user=JSON.parse(localStorage.getItem('apna_user') || '{}') as {userId:number;role:string};
  const owner=user.role==='OWNER';
  let result: unknown; let status=200;
  const fail=()=>{status=400;result=null;};
  if(path==='/workshop/directory' && method==='GET' && owner) result=[
    ...data.mechanics.map(m=>({id:m.user_id,name:m.full_name,username:m.username,mobile:m.mobile,kind:'MECHANIC',active:m.is_active,specialization:m.specialization,address:''})),
    ...(data.customers || initial.customers || []),
  ];
  else if(path==='/workshop/directory' && method==='POST' && owner) {
    if(!body.name || !/^[6-9]\d{9}$/.test(body.mobile) || (body.kind==='MECHANIC' && (!body.username || String(body.password).length<12)))fail();
    else if(body.kind==='MECHANIC') {
      if(data.mechanics.some(m=>m.mobile===body.mobile || m.username===body.username))fail();
      else {const m:Mechanic={user_id:String(Date.now()),full_name:body.name,username:body.username,mobile:body.mobile,is_active:true,specialization:body.specialization||'',working:0,completed:0};data.mechanics.push(m);result=m;}
    } else {
      data.customers=data.customers || structuredClone(initial.customers || []);
      if(data.customers.some(c=>c.mobile===body.mobile))fail();
      else {const c:DirectoryUser={id:String(Date.now()),name:body.name,username:null,mobile:body.mobile,kind:'CUSTOMER',active:true,specialization:'',address:body.address||''};data.customers.push(c);result=c;}
    }
  } else if(path.startsWith('/workshop/directory/customers/') && method==='PATCH' && owner) {
    data.customers=data.customers || structuredClone(initial.customers || []);
    const c=data.customers.find(x=>x.id===path.split('/').pop());
    if(!c || !body.name || !/^[6-9]\d{9}$/.test(body.mobile))fail();
    else {Object.assign(c,{name:body.name,mobile:body.mobile,address:body.address||''});result=c;}
  }
  else if(path==='/workshop/mechanics' && method==='GET' && owner) result=data.mechanics.map(m=>({...m,working:data.jobs.filter(j=>j.mechanic_id===m.user_id && j.status==='WORKING').length}));
  else if(path.startsWith('/workshop/mechanics/') && method==='PATCH' && owner) {
    const m=data.mechanics.find(x=>x.user_id===path.split('/').pop());
    if(!m || !body.fullName || !body.username || !/^[6-9]\d{9}$/.test(body.mobile)) fail();
    else { Object.assign(m,{full_name:body.fullName,username:body.username,mobile:body.mobile,specialization:body.specialization,is_active:body.isActive}); result=m; }
  } else if(path==='/workshop/machines' && method==='GET' && owner) result=data.machines;
  else if(path==='/workshop/machines' && method==='POST' && owner) {
    if(!body.name || !body.code || data.machines.some(m=>m.code.toLowerCase()===String(body.code).toLowerCase())) fail();
    else { const m={...body,machine_id:String(Date.now())} as Machine; data.machines.push(m);result=m; }
  } else if(path.startsWith('/workshop/machines/') && owner) {
    const id=path.split('/').pop(); const m=data.machines.find(x=>x.machine_id===id);
    if(!m)fail();
    else if(method==='DELETE'){data.machines=data.machines.filter(x=>x!==m);result={};}
    else if(method==='PATCH' && body.name && body.code){Object.assign(m,body);result=m;} else fail();
  } else if(path==='/workshop/jobs' && method==='GET') result=owner?data.jobs:data.jobs.filter(j=>Number(j.mechanic_id)===user.userId);
  else if(path==='/workshop/jobs' && method==='POST' && owner) {
    const m=data.mechanics.find(x=>x.user_id===String(body.mechanicId) && x.is_active);
    const machine=data.machines.find(x=>x.machine_id===String(body.machineId));
    if(!m || !body.title || (body.machineId && (!machine || machine.condition==='MAINTENANCE')))fail();
    else { const job:Job={job_id:String(Date.now()),mechanic_id:m.user_id,full_name:m.full_name,machine_name:machine?.name || null,title:body.title,status:'ASSIGNED',created_at:new Date().toISOString()};data.jobs.unshift(job);result=job; }
  } else if(path.startsWith('/workshop/jobs/') && method==='PATCH') {
    const j=data.jobs.find(x=>x.job_id===path.split('/').pop());
    if(!j || (!owner && Number(j.mechanic_id)!==user.userId) || !((j.status==='ASSIGNED' && body.status==='WORKING') || (j.status==='WORKING' && body.status==='COMPLETED')))fail();
    else {j.status=body.status;result=j;}
  } else { status=404;result=null; }
  if(status===200 && method!=='GET')localStorage.setItem(storageKey,JSON.stringify(data));
  const response:AxiosResponse={data:{success:status===200,message:status===200?'OK':'Demo operation unavailable',data:result},status,statusText:String(status),headers:{},config};
  if(status!==200){ const { AxiosError }=await import('axios');throw new AxiosError('Demo operation unavailable',String(status),config,undefined,response); }
  return response;
};
