import {NextRequest} from 'next/server';
import {administrator,db,isDemo} from '../../../lib/server';
export async function GET(req:NextRequest){
 const table=req.nextUrl.searchParams.get('table')??'';
 const format=req.nextUrl.searchParams.get('format');
 if(!await administrator()||isDemo())return new Response(null,{status:403});
 if(!['incidents','restaurants','sources'].includes(table)||!['csv','json'].includes(format??''))return new Response(null,{status:400});
 const client=db(true);
 if(!client)return new Response(null,{status:503});
 const rows:Record<string,unknown>[]=[];
 for(let offset=0;;offset+=500){
  const {data,error}=await client.from(table).select('*').order('id').range(offset,offset+499);
  if(error)return new Response(null,{status:503});
  rows.push(...data);
  if(data.length<500)break;
 }
 const cell=(value:unknown)=>{
  let s=typeof value==='object'&&value!==null?JSON.stringify(value):String(value??'');
  if(/^[\s]*[=+@-]/.test(s))s="'"+s;
  return '"'+s.replaceAll('"','""')+'"';
 };
 const cols=Object.keys(rows[0]??{});
 const body=format==='csv'?[cols.map(cell).join(','),...rows.map(r=>cols.map(k=>cell(r[k])).join(','))].join('\r\n'):JSON.stringify(rows);
 return new Response(body,{headers:{'Content-Type':format==='csv'?'text/csv; charset=utf-8':'application/json; charset=utf-8','Content-Disposition':`attachment; filename="${table}.${format}"`,'Cache-Control':'no-store'}});
}
