import {createClient} from '@supabase/supabase-js';
import {cookies} from 'next/headers';
export const isDemo=()=>process.env.APP_MODE==='demo'||(!process.env.APP_MODE&&process.env.NODE_ENV==='development');
export function db(service=false){
 const url=process.env.SUPABASE_URL;
 const key=service?process.env.SUPABASE_SERVICE_ROLE_KEY:process.env.SUPABASE_PUBLISHABLE_KEY;
 return url&&key?createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}}):null;
}
export async function viewer(){
 const token=(await cookies()).get('jfw-session')?.value;
 const client=db();
 if(!token||!client)return null;
 const {data}=await client.auth.getUser(token);
 return data.user;
}
export async function administrator(){
 const user=await viewer();
 return user?.app_metadata?.role==='admin'?user:null;
}
