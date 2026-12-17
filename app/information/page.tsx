import {notice} from '../../lib/catalog';
import CollectionStatus from "./status";
export const dynamic="force-dynamic";
export default function Information(){
 return <main className="info-page break-words"><a href="/">← Japan Food Watch</a><h1>서비스 안내</h1><p>{notice[0]}</p>
 <h2>데이터 수집 기준</h2><p>일본 정부와 지방자치단체, 기업 공식 발표, 검증 가능한 언론 보도를 검토합니다. SNS와 사용자 제보는 비공개 검수 자료입니다.</p>
 <CollectionStatus/><h2>정보 검증 정책</h2><p>사건의 지점, 위치, 사건·발표일, 원문 출처를 확인합니다. 행정처분 종료와 개선 확인은 별도로 기록합니다. 집계 값은 등록 자료의 범위를 반영합니다.</p>
 <h2 id="privacy">개인정보 처리방침</h2><p>제보 처리에 필요한 입력과 선택 연락처, 첨부 사진을 관리자 검수용으로 저장합니다. 사진은 위치 메타데이터를 제거해 비공개 저장합니다. 즐겨찾기와 설정은 이용 중인 브라우저에 저장됩니다. 현재 위치는 브라우저 권한 허용 시 기기에서 계산에 사용됩니다.</p>
 <h2>이용약관</h2><p>공개 자료와 서비스 안내를 함께 확인해 주세요. 제보 시 사실에 기반한 정보와 공유 권한이 있는 자료를 제출하고 개인정보를 가려 주세요.</p>
 <h2>정정, 삭제 요청 및 문의</h2><p>설정의 정정 및 삭제 요청에서 대상 음식점과 관련 자료를 제출할 수 있습니다. 제보와 정정 요청은 관리자가 비공개로 검토합니다.</p><a href="/">지도 및 설정으로 이동</a></main>;
}
