import { Alert, Avatar, Box, Button, Card, Chip, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material';
import { EngineeringOutlined, PersonAddAltOutlined, PrecisionManufacturingOutlined, AssignmentOutlined, ArrowForward, AccessTime } from '@mui/icons-material';
import { Link } from 'react-router-dom';
import { useWorkshopText, type WorkshopKey } from '../../i18n/workshop';
import { useLanguage } from '../../i18n/LanguageProvider';
import { useAuth } from '../../app/providers/AuthProvider';
import type { Job, Machine, Mechanic } from './types';

export function WorkshopOverview({mechanics,machines,jobs,customers,failed}:{mechanics:Mechanic[];machines:Machine[];jobs:Job[];customers:number;failed:boolean}) {
  const w=useWorkshopText(); const {t,language}=useLanguage(); const {user}=useAuth();
  const date=new Intl.DateTimeFormat(language==='gu'?'gu-IN':language==='hi'?'hi-IN':'en-IN',{weekday:'short',day:'numeric',month:'short',year:'numeric'}).format(new Date());
  const metrics=[
    {label:'totalCustomers' as const,value:customers,icon:EngineeringOutlined,color:'#365d93',bg:'#e8effa'},
    {label:'activeMechanics' as const,value:mechanics.filter(m=>m.is_active).length,icon:EngineeringOutlined,color:'#216b60',bg:'#e4f2ed'},
    {label:'pendingAccounts' as const,value:mechanics.filter(m=>!m.is_active).length,icon:PersonAddAltOutlined,color:'#98621b',bg:'#fff0d6'},
    {label:'machineCount' as const,value:machines.length,icon:PrecisionManufacturingOutlined,color:'#365d93',bg:'#e8effa'},
    {label:'workingJobs' as const,value:jobs.filter(j=>j.status==='WORKING').length,icon:AssignmentOutlined,color:'#685394',bg:'#f0eafa'},
  ];
  const status=(s:Job['status']):WorkshopKey=>s==='WORKING'?'working':s==='COMPLETED'?'completed':'assigned';
  return <Stack spacing={3}>
    <Stack direction={{xs:'column',sm:'row'}} alignItems={{sm:'center'}} justifyContent="space-between" gap={2}>
      <Box>
        <Typography fontSize={11} letterSpacing=".16em" fontWeight={800} color="primary.main">{w('admin').toUpperCase()}</Typography>
        <Typography variant="h1" sx={{fontSize:{xs:'2rem',md:'2.5rem'},mt:0.5}}>{w('overview')}</Typography>
        <Typography color="text.secondary" mt={0.75}>{w('welcome')}</Typography>
      </Box>
      <Stack direction="row" alignItems="center" spacing={1} sx={{color:'text.secondary',whiteSpace:'nowrap'}}>
        <AccessTime fontSize="small" /><Typography variant="body2" fontWeight={600}>{date}</Typography>
      </Stack>
    </Stack>
    {failed && <Alert severity="error">{t('error')}</Alert>}
    <Box sx={{display:'grid',gridTemplateColumns:{xs:'repeat(2,minmax(0,1fr))',lg:'repeat(5,minmax(0,1fr))'},gap:2}}>
      {metrics.map(({label,value,icon:Icon,color,bg})=><Card key={label} sx={{p:{xs:2,md:2.5},borderRadius:2.5}}>
        <Stack direction="row" justifyContent="space-between" alignItems="start">
          <Box sx={{width:43,height:43,bgcolor:bg,color,borderRadius:2,display:'grid',placeItems:'center'}}><Icon /></Box>
          <Box sx={{width:7,height:7,borderRadius:'50%',bgcolor:color,opacity:.7}} />
        </Stack>
        <Typography sx={{fontSize:34,lineHeight:1.2,fontWeight:800,letterSpacing:'-.05em',mt:2}}>{value}</Typography>
        <Typography color="text.secondary" fontSize={14} fontWeight={600}>{w(label)}</Typography>
      </Card>)}
    </Box>
    <Box sx={{display:'grid',gridTemplateColumns:{xs:'1fr',xl:'minmax(0,1.75fr) minmax(280px,1fr)'},gap:2.5,alignItems:'start'}}>
      <Paper sx={{border:'1px solid #dce3e7',overflow:'hidden',borderRadius:2.5}}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1} sx={{p:2.5}}>
          <Typography variant="h3">{w('recent')}</Typography>
          <Button component={Link} to="/workshop/jobs" size="small" endIcon={<ArrowForward />}>{w('all')}</Button>
        </Stack>
        {jobs.length===0 ? <Box sx={{p:2.5}}><Alert severity="info">{w('noData')}</Alert></Box> :
          <TableContainer><Table size="small">
            <TableHead><TableRow sx={{bgcolor:'#f5f7f8'}}>
              <TableCell>{w('title')}</TableCell><TableCell>{w('mechanic')}</TableCell><TableCell>{t('status')}</TableCell>
            </TableRow></TableHead>
            <TableBody>{jobs.slice(0,6).map(j=><TableRow key={j.job_id} sx={{'&:last-child td':{border:0}}}>
              <TableCell sx={{py:2}}><Typography fontWeight={700} fontSize={14}>{j.title}</Typography>
                <Typography variant="caption" color="text.secondary">{j.machine_name || '—'}</Typography></TableCell>
              <TableCell><Stack direction="row" alignItems="center" spacing={1}>
                <Avatar sx={{width:28,height:28,fontSize:12,bgcolor:'#e3ebe9',color:'#34534d'}}>{j.full_name.charAt(0)}</Avatar>
                <Typography fontSize={13}>{j.full_name}</Typography>
              </Stack></TableCell>
              <TableCell><Chip size="small" label={w(status(j.status))} sx={{fontWeight:700,bgcolor:j.status==='WORKING'?'#e1f1eb':j.status==='ASSIGNED'?'#fff0d6':'#e9edf1',color:j.status==='WORKING'?'#22664f':j.status==='ASSIGNED'?'#895714':'#52616e'}} /></TableCell>
            </TableRow>)}</TableBody>
          </Table></TableContainer>}
      </Paper>
      <Stack spacing={2}>
        <Paper sx={{p:2.5,border:'1px solid #dce3e7',borderRadius:2.5}}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
            <Typography variant="h3">{w('machines')}</Typography>
            <Button component={Link} to="/workshop/machines" size="small" endIcon={<ArrowForward />}>{t('overview')}</Button>
          </Stack>
          {machines.length===0 && <Typography color="text.secondary">{w('noData')}</Typography>}
          {machines.map(m=><Stack key={m.machine_id} direction="row" alignItems="center" spacing={1.5} sx={{py:1.25,borderTop:'1px solid #edf0f2'}}>
            <Box sx={{width:35,height:35,bgcolor:'#edf2f5',color:'#4b6273',display:'grid',placeItems:'center',borderRadius:1.5}}><PrecisionManufacturingOutlined fontSize="small" /></Box>
            <Box sx={{flex:1,minWidth:0}}><Typography fontSize={14} fontWeight={700}>{m.name}</Typography>
              <Typography variant="caption" color="text.secondary">{m.code}</Typography></Box>
            <Box title={w(m.condition==='IN_USE'?'inUse':m.condition==='MAINTENANCE'?'maintenance':'available')} sx={{width:10,height:10,borderRadius:'50%',bgcolor:m.condition==='IN_USE'?'#418f75':m.condition==='MAINTENANCE'?'#d18a30':'#8b9ba8'}} />
          </Stack>)}
        </Paper>
        <Paper sx={{p:2.5,border:'1px solid #e7d5b1',bgcolor:'#fff8e9',borderRadius:2.5}}>
          <Typography fontWeight={750}>{w('pendingAccounts')} · {mechanics.filter(m=>!m.is_active).length}</Typography>
          {mechanics.filter(m=>!m.is_active).map(m=><Typography key={m.user_id} variant="body2" color="text.secondary" mt={0.75}>{m.full_name}</Typography>)}
          <Button component={Link} to="/workshop/mechanics" size="small" sx={{mt:1}} endIcon={<ArrowForward />}>{w('mechanics')}</Button>
        </Paper>
      </Stack>
    </Box>
    <Typography variant="caption" color="text.secondary">{user?.fullName} · Apna Garage</Typography>
  </Stack>;
}
