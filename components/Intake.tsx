'use client';
import {useEffect,useRef,useState} from 'react';
import dynamic from 'next/dynamic';
import {X} from 'lucide-react';
import {issues,type Lang,type Place} from '../lib/catalog';
const LocationPicker=dynamic(()=>import('./LocationPicker'),{ssr:false});
export default function Intake({kind,demo,lang,selected,onClose}:{kind:'report'|'correction';demo:boolean;lang:Lang;selected?:Place;onClose:()=>void}){
 const modal=useRef<HTMLDialogElement>(null);
 const [picker,setPicker]=useState(false),[lat,setLat]=useState(selected?.lat?.toString()??''),[lng,setLng]=useState(selected?.lng?.toString()??'');
 const [busy,setBusy]=useState(false),[result,setResult]=useState('');
 const t=(ko:string,ja:string,en:string)=>[ko,ja,en][lang];
 useEffect(()=>{modal.current?.showModal();},[]);
 return <dialog ref={modal} className="intake" aria-labelledby="intake-title" onCancel={onClose}>
  <button className="square close-detail" onClick={onClose} aria-label={t('닫기','閉じる','Close')}><X size={19}/></button>
  <h2 id="intake-title">{kind==='report'?t('위생 문제 제보','衛生問題の情報提供','Report a hygiene issue'):t('정정 및 삭제 요청','訂正・削除依頼','Request a correction')}</h2>
  {demo&&<p>{t('시연 모드에서는 입력을 확인할 수 있으며, 제보는 저장되지 않습니다.','デモでは入力を確認できますが、送信内容は保存されません。','You can try the form in demo mode. Submissions are not stored.')}</p>}
  <form onSubmit={async e=>{
   e.preventDefault();
   if(demo){setResult(t('시연 입력을 확인했습니다.','デモ入力を確認しました。','Demo submission checked.'));return;}
   setBusy(true);setResult('');
   try{
    const response=await fetch('/api/intake',{method:'POST',body:new FormData(e.currentTarget)});
    const data=await response.json();
    if(response.ok)setResult(t('접수되었습니다. 접수 번호 ','受け付けました。受付番号 ','Received. Reference ')+data.id);
    else if(response.status===429)setResult(t('오늘의 제보 횟수를 초과했습니다.','本日の送信上限に達しました。','Daily submission limit reached.'));
    else if(data.error==='duplicate')setResult(t('동일한 제보가 접수되어 있습니다.','同じ内容が受け付け済みです。','This submission is already on file.'));
    else if(data.error==='unconfigured')setResult(t('이 환경에서는 접수가 아직 설정되지 않았습니다.','この環境の受付設定が完了していません。','Submissions are not configured in this environment.'));
    else setResult(t('접수에 실패했습니다. 입력값과 첨부 파일을 확인해 주세요.','入力内容と添付ファイルをご確認ください。','Check your input and attachment, then try again.'));
   }catch{setResult(t('네트워크 연결을 확인해 주세요.','ネットワーク接続をご確認ください。','Check your network connection.'));}
   finally{setBusy(false);}
  }}>
   <input name="kind" type="hidden" value={kind}/><input name="website" hidden tabIndex={-1} autoComplete="off"/>
   <div className="form-grid"><label>{t('음식점 이름','店舗名','Restaurant name')}<input required minLength={2} maxLength={200} name="restaurant" defaultValue={selected?.name[1]}/></label><label>{t('지점명','支店名','Branch')}<input name="branch" maxLength={160} defaultValue={selected?.branch}/></label></div>
   <label>{t('주소','住所','Address')}<input name="address" required={kind==='report'} maxLength={300} defaultValue={selected?.address}/></label>
   <div className="form-grid"><label>{t('위도','緯度','Latitude')}<input name="lat" type="number" min="-90" max="90" step="any" value={lat} onChange={e=>setLat(e.target.value)}/></label><label>{t('경도','経度','Longitude')}<input name="lng" type="number" min="-180" max="180" step="any" value={lng} onChange={e=>setLng(e.target.value)}/></label></div>
   {kind==='report'&&<><button type="button" className="subtle" aria-expanded={picker} onClick={()=>setPicker(!picker)}>{t('지도에서 위치 선택','地図で位置を選択','Pick a location on the map')}</button>{picker&&<LocationPicker center={lng&&lat?[+lng,+lat]:undefined} onPick={([x,y])=>{setLng(String(x));setLat(String(y));}} label={t('제보 위치 선택','位置を選択','Select report location')}/>}</>}
   <div className="form-grid"><label>{t('발생 날짜','発生日','Incident date')}<input name="date" type="date" required={kind==='report'} max={new Date().toISOString().slice(0,10)}/></label><label>{t('문제 유형','問題の種類','Issue type')}<select name="issue" defaultValue="other">{Object.entries(issues).map(([id,label])=><option key={id} value={id}>{label[lang]}</option>)}</select></label></div>
   <label>{t('상세 내용','詳細','Details')}<textarea name="details" required minLength={12} maxLength={4000}/></label>
   <label>{t('증빙 URL','証拠 URL','Evidence URL')}<input name="evidence" type="url" maxLength={1000} placeholder="https://"/></label>
   {kind==='report'&&<label>{t('사진 첨부 (3 MB 이하, 얼굴·개인정보 가림)','画像（3 MB以下、顔・個人情報を隠す）','Photo (up to 3 MB, redact faces and personal data)')}<input name="photo" type="file" accept="image/png,image/jpeg,image/webp"/></label>}
   <label>{t('연락처 (선택)','連絡先（任意）','Contact (optional)')}<input name="contact" maxLength={200}/></label>
   <label className="consent"><input type="checkbox" name="consent" required/>{t('개인정보 처리에 동의합니다.','個人情報の取り扱いに同意します。','I consent to personal data processing.')} <a className="subtle" href="/information#privacy">{t('정책','ポリシー','Policy')}</a></label>
   <button className="report-button" disabled={busy}>{busy?t('전송 중','送信中','Sending'):t('접수하기','送信する','Submit')}</button>
   {result&&<p role="status">{result}</p>}
  </form>
 </dialog>;
}
