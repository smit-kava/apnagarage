import { useState } from 'react';
import { Alert, Box, Button, Card, Chip, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material';
import { EngineeringOutlined, PrecisionManufacturingOutlined, AssignmentOutlined, PendingActionsOutlined } from '@mui/icons-material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { workshopApi } from '../../services/garageApi';
import { useWorkshopText, type WorkshopKey } from '../../i18n/workshop';
import { useAuth } from '../../app/providers/AuthProvider';
import { useLanguage } from '../../i18n/LanguageProvider';
import type { Job, Machine, Mechanic, DirectoryUser } from './types';
import { MechanicDashboard } from './MechanicDashboard';
import { WorkshopOverview } from './WorkshopOverview';

export function WorkshopPage({ section = 'overview' }: { section?: 'overview'|'mechanics'|'machines'|'jobs' }) {
  const w=useWorkshopText(); const {user}=useAuth(); const admin=user?.role==='OWNER'; const client=useQueryClient();
  const {t}=useLanguage();
  const mechanics=useQuery({queryKey:['mechanics'],queryFn:workshopApi.listMechanics,enabled:admin});
  const machines=useQuery({queryKey:['machines'],queryFn:workshopApi.listMachines,enabled:admin});
  const jobs=useQuery({queryKey:['jobs'],queryFn:workshopApi.listJobs});
  const directory=useQuery({queryKey:['directory'],queryFn:workshopApi.listDirectory,enabled:admin});
  const [mechanic,setMechanic]=useState<Mechanic|null>(null);
  const [machine,setMachine]=useState<Machine|null>(null);
  const [dialog,setDialog]=useState<'mechanic'|'machine'|'delete'|'assign'|null>(null);
  const [mf,setMf]=useState({name:'',code:'',condition:'AVAILABLE' as Machine['condition'],notes:''});
  const [jf,setJf]=useState({mechanicId:'',machineId:'',title:''});
  const [error,setError]=useState(false);
  const refresh=()=>Promise.all(['mechanics','machines','jobs'].map(key=>client.invalidateQueries({queryKey:[key]})));
  const mutation=useMutation({
    mutationFn:async (action:()=>Promise<unknown>)=>action(),
    onSuccess:async()=>{setDialog(null);setError(false);await refresh();},
    onError:()=>setError(true),
  });
  const run=(action:()=>Promise<unknown>)=>{setError(false);mutation.mutate(action);};
  const openMachine=(m:Machine|null)=>{
    setMachine(m);setMf(m ? {name:m.name,code:m.code,condition:m.condition,notes:m.notes} : {name:'',code:'',condition:'AVAILABLE',notes:''});
    setError(false);setDialog('machine');
  };
  const jobLabel=(s:Job['status']):WorkshopKey=>s==='WORKING'?'working':s==='COMPLETED'?'completed':'assigned';
  const conditionLabel=(s:Machine['condition']):WorkshopKey=>s==='IN_USE'?'inUse':s==='MAINTENANCE'?'maintenance':'available';
  const cards=[
    {label:'activeMechanics' as const,value:mechanics.data?.filter(m=>m.is_active).length,icon:EngineeringOutlined},
    {label:'pendingAccounts' as const,value:mechanics.data?.filter(m=>!m.is_active).length,icon:PendingActionsOutlined},
    {label:'machineCount' as const,value:machines.data?.length,icon:PrecisionManufacturingOutlined},
    {label:'workingJobs' as const,value:jobs.data?.filter(j=>j.status==='WORKING').length,icon:AssignmentOutlined},
  ];
  const loading=(admin && (mechanics.isLoading || machines.isLoading)) || jobs.isLoading;
  const failed=(admin && (mechanics.isError || machines.isError)) || jobs.isError;
  if(section==='overview' && admin) return <WorkshopOverview mechanics={mechanics.data || []} machines={machines.data || []} jobs={jobs.data || []} customers={directory.data?.filter(u=>u.kind==='CUSTOMER').length || 0} failed={failed || directory.isError} />;
  if(section==='overview' && !admin) return <MechanicDashboard />;
  return <Stack spacing={3}>
    <Box sx={{background:'linear-gradient(115deg,#153b35,#276858)',color:'#fff',borderRadius:3,p: {xs:3,md:4}}}>
      <Typography fontSize={11} fontWeight={800} letterSpacing={2} color="#edc982">{w(admin?'admin':'jobs')}</Typography>
      <Typography variant="h1" sx={{fontSize:{xs:'2rem',md:'2.65rem'},mt:1}}>{w(section==='overview'?'overview':section)}</Typography>
      {section==='overview' && <Typography sx={{color:'#d3e4db',mt:1}}>{w('welcome')}</Typography>}
    </Box>
    {admin && <Stack direction="row" gap={1} flexWrap="wrap">
      {(['overview','mechanics','machines','jobs'] as const).map(s=><Button key={s} component={Link} to={s==='overview'?'/':'/workshop/'+s}
        variant={section===s?'contained':'outlined'}>{w(s)}</Button>)}
    </Stack>}
    {loading && <Typography>{w('working')}…</Typography>}
    {(failed || error) && <Alert severity="error">{t('error')}</Alert>}
    {section==='overview' && admin && <Box sx={{display:'grid',gridTemplateColumns:{xs:'repeat(2,1fr)',lg:'repeat(4,1fr)'},gap:2}}>
      {cards.map(({label,value,icon:Icon})=><Card key={label} sx={{p:2.5}}>
        <Box sx={{width:42,height:42,bgcolor:'#e0efe8',borderRadius:2,display:'grid',placeItems:'center',color:'primary.main'}}><Icon /></Box>
        <Typography variant="h2" mt={1.5}>{value ?? '—'}</Typography><Typography color="text.secondary">{w(label)}</Typography>
      </Card>)}
    </Box>}
    {section==='mechanics' && admin && <Stack spacing={2}>
      {mechanics.data?.length===0 && <Alert severity="info">{w('noData')}</Alert>}
      {mechanics.data?.map(m=><Paper key={m.user_id} sx={{p:2.5}}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1}>
          <Typography variant="h3">{m.full_name}</Typography><Chip color={m.is_active?'success':'warning'} label={w(m.is_active?'active':'pending')} />
        </Stack>
        <Typography color="text.secondary">{m.username || '—'} · {m.mobile} · {m.specialization || '—'}</Typography>
        <Typography variant="body2" mt={1}>{w('working')}: {m.working} · {w('completed')}: {m.completed}</Typography>
        <Stack direction="row" spacing={1} mt={2}>
          {!m.is_active && <Button variant="contained" onClick={()=>run(()=>workshopApi.updateMechanic(m.user_id,{fullName:m.full_name,username:m.username || '',mobile:m.mobile,specialization:m.specialization,isActive:true}))}>{w('approve')}</Button>}
          <Button onClick={()=>{setMechanic({...m});setError(false);setDialog('mechanic');}}>{w('edit')}</Button>
        </Stack>
      </Paper>)}
    </Stack>}
    {section==='machines' && admin && <Stack spacing={2}>
      <Button variant="contained" sx={{alignSelf:'flex-start'}} onClick={()=>openMachine(null)}>{w('add')}</Button>
      {machines.data?.length===0 && <Alert severity="info">{w('noData')}</Alert>}
      {machines.data?.map(m=><Paper key={m.machine_id} sx={{p:2.5}}>
        <Stack direction="row" justifyContent="space-between" gap={1}><Typography variant="h3">{m.name}</Typography><Chip label={w(conditionLabel(m.condition))} /></Stack>
        <Typography color="text.secondary">{m.code} · {m.notes}</Typography>
        <Stack direction="row" spacing={1} mt={2}><Button onClick={()=>openMachine(m)}>{w('edit')}</Button>
          <Button color="error" onClick={()=>{setMachine(m);setError(false);setDialog('delete');}}>{w('remove')}</Button></Stack>
      </Paper>)}
    </Stack>}
    {(section==='jobs' || section==='overview') && <Stack spacing={2}>
      <Stack direction="row" alignItems="center" justifyContent="space-between"><Typography variant="h3">{w(section==='overview'?'recent':'jobs')}</Typography>
        {admin && section==='jobs' && <Button variant="contained" onClick={()=>{setJf({mechanicId:'',machineId:'',title:''});setError(false);setDialog('assign');}}>{w('assign')}</Button>}
      </Stack>
      {jobs.data?.length===0 && <Alert severity="info">{w('noData')}</Alert>}
      {jobs.data?.slice(0,section==='overview'?5:200).map(j=><Paper key={j.job_id} sx={{p:2.5}}>
        <Stack direction="row" justifyContent="space-between" gap={1}><Typography fontWeight={700}>{j.title}</Typography><Chip label={w(jobLabel(j.status))} color={j.status==='WORKING'?'primary':'default'} /></Stack>
        <Typography color="text.secondary">{j.full_name} · {j.machine_name || '—'}</Typography>
        {j.status!=='COMPLETED' && <Button sx={{mt:1}} onClick={()=>run(()=>workshopApi.updateJobStatus(j.job_id,j.status==='ASSIGNED'?'WORKING':'COMPLETED'))}>{w(j.status==='ASSIGNED'?'start':'complete')}</Button>}
      </Paper>)}
    </Stack>}
    <Dialog open={dialog!==null} onClose={()=>setDialog(null)} fullScreen>
      <DialogTitle>{w(dialog==='delete'?'remove':dialog==='assign'?'assign':dialog==='mechanic'?'edit':'machine')}</DialogTitle>
      <DialogContent><Stack spacing={2} sx={{pt:1}}>
        {dialog==='delete' && <Typography>{w('deleteConfirm')} {machine?.name}</Typography>}
        {dialog==='machine' && <>
          {(['name','code','notes'] as const).map(k=><TextField key={k} label={w(k)} required={k!=='notes'} value={mf[k]} onChange={e=>setMf(v=>({...v,[k]:e.target.value}))} />)}
          <TextField select label={w('condition')} value={mf.condition} onChange={e=>setMf(v=>({...v,condition:e.target.value as Machine['condition']}))}>
            {(['AVAILABLE','IN_USE','MAINTENANCE'] as const).map(c=><MenuItem key={c} value={c}>{w(conditionLabel(c))}</MenuItem>)}
          </TextField>
        </>}
        {dialog==='mechanic' && mechanic && <>
          {([['full_name','fullName'],['username','username'],['mobile','mobile'],['specialization','specialization']] as const).map(([k,l])=>
            <TextField key={k} label={w(l)} value={mechanic[k] || ''} onChange={e=>setMechanic(v=>v?{...v,[k]:e.target.value}:v)} />)}
          <TextField select label={w('condition')} value={String(mechanic.is_active)} onChange={e=>setMechanic(v=>v?{...v,is_active:e.target.value==='true'}:v)}>
            <MenuItem value="true">{w('active')}</MenuItem><MenuItem value="false">{w('disabled')}</MenuItem>
          </TextField>
        </>}
        {dialog==='assign' && <>
          <TextField select label={w('mechanic')} value={jf.mechanicId} onChange={e=>setJf(v=>({...v,mechanicId:e.target.value}))}>
            {mechanics.data?.filter(m=>m.is_active).map(m=><MenuItem key={m.user_id} value={m.user_id}>{m.full_name}</MenuItem>)}
          </TextField>
          <TextField select label={w('machine')} value={jf.machineId} onChange={e=>setJf(v=>({...v,machineId:e.target.value}))}>
            <MenuItem value="">—</MenuItem>{machines.data?.filter(m=>m.condition!=='MAINTENANCE').map(m=><MenuItem key={m.machine_id} value={m.machine_id}>{m.name}</MenuItem>)}
          </TextField>
          <TextField label={w('title')} value={jf.title} onChange={e=>setJf(v=>({...v,title:e.target.value}))} />
        </>}
        {error && <Alert severity="error">{t('error')}</Alert>}
      </Stack></DialogContent>
      <DialogActions><Button onClick={()=>setDialog(null)}>{w('cancel')}</Button>
        <Button disabled={mutation.isPending} variant="contained" color={dialog==='delete'?'error':'primary'} onClick={()=>{
          if(dialog==='delete' && machine)run(()=>workshopApi.deleteMachine(machine.machine_id));
          if(dialog==='machine')run(()=>workshopApi.saveMachine(machine?machine.machine_id:null,mf));
          if(dialog==='mechanic' && mechanic)run(()=>workshopApi.updateMechanic(mechanic.user_id,{fullName:mechanic.full_name,username:mechanic.username || '',mobile:mechanic.mobile,specialization:mechanic.specialization,isActive:mechanic.is_active}));
          if(dialog==='assign')run(()=>workshopApi.assignJob({mechanicId:Number(jf.mechanicId),machineId:jf.machineId?Number(jf.machineId):null,title:jf.title}));
        }}>{w(dialog==='delete'?'remove':'save')}</Button>
      </DialogActions>
    </Dialog>
  </Stack>;
}
