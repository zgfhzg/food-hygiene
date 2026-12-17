import type {Metadata} from 'next';
import "pretendard/dist/web/variable/pretendardvariable.css";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-700.css";
import "@fontsource/noto-sans-jp/400.css";
import 'maplibre-gl/dist/maplibre-gl.css';
import './globals.css';
export const metadata:Metadata={title:'Japan Food Watch | 일본 음식점 위생지도',description:'일본 여행, 식사 전 확인하는 위생 정보'};
export default function RootLayout({children}:{children:React.ReactNode}){
 return <html lang="ko"><body>{children}</body></html>;
}
