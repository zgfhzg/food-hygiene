import Explorer from '../components/Explorer';
import {demoIncidents} from '../lib/demo';
import {publishedIncidents} from '../lib/published-incidents';
import {isDemo} from '../lib/server';
export const dynamic='force-dynamic';
export default function Home(){
 const demo=isDemo();
 const configured=Boolean(process.env.SUPABASE_URL&&process.env.SUPABASE_PUBLISHABLE_KEY);
 return <Explorer demo={demo} initial={demo?demoIncidents():configured?[]:publishedIncidents} geocoder={Boolean(process.env.MAPTILER_GEOCODING_KEY)} configured={configured}/>;
}
