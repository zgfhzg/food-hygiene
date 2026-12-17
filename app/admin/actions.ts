'use server';
import {redirect} from 'next/navigation';
import {z} from 'zod';
import {administrator,db,isDemo} from '../../lib/server';
const tables=['restaurants','incidents','incident_types','incident_type_links','sources','reports','correction_requests','collection_sources','collection_candidates'] as const;
const idKeys={restaurants:'id',incidents:'id',incident_types:'id',incident_type_links:'incident_id',sources:'id',reports:'id',correction_requests:'id',collection_sources:'id',collection_candidates:'id'} as const;
const allowed:Record<typeof tables[number],string[]>={
 restaurants:'id name_ja name_ko name_en brand branch_name category_id address prefecture city latitude longitude location_verified hidden'.split(' '),
 incidents:'id restaurant_id title title_ko title_en description_ja description_ko description_en incident_date published_date verification_status administrative_action action_details action_start_date action_end_date improvement_status improvement_details visibility historic last_verified_at'.split(' '),
 incident_types:['id','name','icon','color'],incident_type_links:['incident_id','incident_type_id'],
 sources:['id','incident_id','source_name','source_url','source_type','published_at'],
 reports:['status'],correction_requests:['status'],collection_sources:['id','name','url','adapter','enabled'],collection_candidates:['status'],
};
export async function administer(form:FormData){
 const admin=await administrator(),client=db(true);
 if(!admin||!client||isDemo())redirect('/auth');
 const table=z.enum(tables).safeParse(form.get('table'));
 const operation=form.get('operation'),id=String(form.get('id')??'');
 if(!table.success||id.length>100)redirect('/admin?state=invalid');
 let payload:Record<string,unknown>={};
 try{
  const raw=String(form.get('payload')??'{}');
  if(raw.length>18000)throw Error();
  payload=z.record(z.string(),z.unknown()).parse(JSON.parse(raw));
  if(Object.keys(payload).some(key=>!allowed[table.data].includes(key)))throw Error();
 }catch{redirect('/admin?state=invalid');}
 const name=table.data;
 let result;
 if(operation==='merge'&&name==='incidents'&&z.uuid().safeParse(id).success&&z.uuid().safeParse(payload.id).success){
  result=await client.rpc('merge_incidents',{keep_id:id,discard_id:payload.id});
 }else if(operation==='update'&&id&&name!=='incident_type_links'&&Object.keys(payload).length&&!Object.hasOwn(payload,'id')){
  result=await client.from(name).update(payload).eq(idKeys[name],id).select(idKeys[name]).single();
 }else if(operation==='create'&&!['reports','correction_requests','collection_candidates'].includes(name)&&Object.keys(payload).length){
  result=await client.from(name).insert(payload);
 }else if(operation==='withdraw'&&name==='incidents'&&z.uuid().safeParse(id).success){
  result=await client.from(name).update({visibility:'private',verification_status:'withdrawn'}).eq('id',id).select('id').single();
 }else{
  redirect('/admin?state=invalid');
 }
 if(result.error)redirect('/admin?state=error');
 await client.from('audit_logs').insert({actor:admin.id,table_name:name,operation:String(operation),after_data:{record:id||payload.id||null}});
 redirect('/admin?state=ok');
}
