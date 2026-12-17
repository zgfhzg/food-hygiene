'use server';
import {cookies} from 'next/headers';
import {redirect} from 'next/navigation';
import {createClient} from '@supabase/supabase-js';
import {db,isDemo} from '../../lib/server';
import {z} from 'zod';

async function session(token:string,expires:number){
 (await cookies()).set('jfw-session',token,{httpOnly:true,sameSite:'lax',secure:process.env.APP_ORIGIN?.startsWith('https://')??process.env.NODE_ENV==='production',path:'/',maxAge:expires});
}
export async function sendCode(form:FormData){
 const email=z.email().safeParse(form.get('email')),client=db();
 if(!email.success||!client||isDemo())redirect('/auth?state=unavailable');
 const {error}=await client.auth.signInWithOtp({email:email.data});
 redirect(error?'/auth?state=error':'/auth?state=sent');
}
export async function verifyCode(form:FormData){
 const email=z.email().safeParse(form.get('email')),code=z.string().regex(/^\d{6,8}$/).safeParse(form.get('code')),client=db();
 if(!email.success||!code.success||!client||isDemo())redirect('/auth?state=unavailable');
 const {data,error}=await client.auth.verifyOtp({email:email.data,token:code.data,type:'email'});
 if(error||!data.session)redirect('/auth?state=error');
 await session(data.session.access_token,data.session.expires_in);
 redirect('/auth');
}
async function oauthClient(){
 const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_PUBLISHABLE_KEY,origin=process.env.APP_ORIGIN;
 if(!url||!key||!origin||isDemo()||process.env.GOOGLE_LOGIN_ENABLED!=='true')return null;
 const jar=await cookies();
 return createClient(url,key,{auth:{flowType:'pkce',autoRefreshToken:false,persistSession:true,detectSessionInUrl:false,storage:{
  getItem:k=>k.endsWith('code-verifier')?jar.get('jfw-pkce')?.value??null:null,
  setItem:(k,v)=>{if(k.endsWith('code-verifier'))jar.set('jfw-pkce',v,{httpOnly:true,sameSite:'lax',secure:origin.startsWith('https://'),maxAge:600,path:'/auth'});},
  removeItem:k=>{if(k.endsWith('code-verifier'))jar.set('jfw-pkce','',{path:'/auth',maxAge:0});},
 }}});
}
export async function googleLogin(){
 const client=await oauthClient();
 if(!client)redirect('/auth?state=unavailable');
 const {data}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:process.env.APP_ORIGIN+'/auth/callback',skipBrowserRedirect:true}});
 if(!data.url)redirect('/auth?state=error');
 redirect(data.url);
}
export async function completeGoogle(code:string){
 const client=await oauthClient();
 const result=client&&await client.auth.exchangeCodeForSession(code);
 if(!result?.data.session)return false;
 await session(result.data.session.access_token,result.data.session.expires_in);
 return true;
}
export async function signOut(){
 (await cookies()).delete('jfw-session');
 redirect('/');
}
