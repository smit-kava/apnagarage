import { useState } from 'react';
import { Avatar, Box, Button, Chip, Paper, Stack, TextField, Typography } from '@mui/material';
import { Add, EditOutlined, PeopleAltOutlined } from '@mui/icons-material';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { workshopApi } from '../../services/garageApi';
import { useLanguage } from '../../i18n/LanguageProvider';
import { useWorkshopText } from '../../i18n/workshop';
import { Feedback } from '../../components/common/Page';
import type { DirectoryUser } from './types';
export default function DirectoryPage() {
  const w=useWorkshopText(); const {t}=useLanguage(); const [search,setSearch]=useState(''); const [filter,setFilter]=useState('ALL');
  const q=useQuery({queryKey:['directory'],queryFn:workshopApi.listDirectory});
  const users=q.data || []; const shown=users.filter(u=>(filter==='ALL' || u.kind===filter) && (u.name+' '+u.mobile+' '+(u.username||'')).toLowerCase().includes(search.toLowerCase()));
  return <Stack spacing={3}>
    <Stack direction={{xs:'column',sm:'row'}} justifyContent="space-between" alignItems={{sm:'center'}} gap={2}>
      <Box><Typography fontSize={11} fontWeight={800} letterSpacing={2} color="primary.main">{w('admin').toUpperCase()}</Typography>
        <Typography variant="h2">{w('userDirectory')}</Typography></Box>
      <Button component={Link} to="/users/new" variant="contained" startIcon={<Add />}>{w('addUser')}</Button>
    </Stack>
    <Box sx={{display:'grid',gridTemplateColumns:{xs:'repeat(2,1fr)',md:'repeat(3,1fr)'},gap:2}}>
      {[[w('totalUsers'),users.length],[t('customers'),users.filter(u=>u.kind==='CUSTOMER').length],[w('mechanics'),users.filter(u=>u.kind==='MECHANIC').length]].map(([label,n])=>
        <Paper key={label} sx={{p:2.5,border:'1px solid #dce3e7'}}><PeopleAltOutlined color="primary" />
          <Typography variant="h2" mt={1}>{n}</Typography><Typography color="text.secondary">{label}</Typography></Paper>)}
    </Box>
    <Stack direction={{xs:'column',sm:'row'}} spacing={2}>
      <TextField label={t('search')} value={search} onChange={e=>setSearch(e.target.value)} />
      <Stack direction="row" spacing={1} alignItems="center">
        {[['ALL',w('all')],['MECHANIC',w('mechanics')],['CUSTOMER',t('customers')]].map(([v,l])=>
          <Button key={v} variant={filter===v?'contained':'outlined'} onClick={()=>setFilter(v)}>{l}</Button>)}
      </Stack>
    </Stack>
    <Feedback loading={q.isLoading} error={q.isError} empty={q.isSuccess && !shown.length} />
    <Box sx={{display:'grid',gridTemplateColumns:{xs:'1fr',sm:'repeat(2,minmax(0,1fr))',xl:'repeat(3,minmax(0,1fr))'},gap:2}}>
      {shown.map(u=><Paper key={u.kind+u.id} sx={{p:2.5,border:'1px solid #dce3e7'}}>
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <Avatar sx={{bgcolor:'#e5edf2',color:'#304f60'}}>{u.name.charAt(0)}</Avatar>
          <Box sx={{flex:1,minWidth:0}}><Typography fontWeight={700}>{u.name}</Typography>
            <Typography variant="body2" color="text.secondary">{u.mobile}</Typography></Box>
        </Stack>
        <Stack direction="row" gap={1} mt={2} flexWrap="wrap"><Chip size="small" label={u.kind==='MECHANIC'?w('mechanic'):t('customer')} />
          <Chip size="small" color={u.active?'success':'warning'} label={w(u.active?'active':'pending')} />
          {u.kind==='CUSTOMER' && u.mechanic_name && <Chip size="small" variant="outlined" label={`${w('mechanic')}: ${u.mechanic_name}`} />}</Stack>
        <Typography variant="body2" color="text.secondary" mt={1.5}>{u.kind==='MECHANIC'?u.specialization:u.address || '—'}</Typography>
        <Button component={Link} to={'/users/'+u.kind+'/'+u.id+'/edit'} startIcon={<EditOutlined />} sx={{mt:1}}>{w('edit')}</Button>
      </Paper>)}
    </Box>
  </Stack>;
}
