import Explorer from '../components/Explorer';
import {demoIncidents} from '../lib/demo';
export const dynamic='force-dynamic';
export default function Home(){
 const demo=process.env.APP_MODE==='demo'||(!process.env.APP_MODE&&process.env.NODE_ENV==='development');
 return <Explorer demo={demo} initial={demo?demoIncidents():[]} geocoder={Boolean(process.env.MAPTILER_GEOCODING_KEY)} configured={Boolean(process.env.SUPABASE_URL&&process.env.SUPABASE_PUBLISHABLE_KEY)}/>;
}
