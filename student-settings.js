/* 학생 로그인·기록 동기화 서버(Cloudflare Worker homework-db, 12/3부터). sets는 DB 셋트를 받는 주소(실패하면 셋트 파일).
   옛 Apps Script 서버로 되돌리려면 url을 https://script.google.com/macros/s/AKfycbwcN0kld7uOoMUJZ4P5NIso8VaN-J_ykiYwrdpxhI5g1jaflhOE_SsffaYhL8-Gv26h/exec 로 바꾸고 sets를 지운다.
   답변 줄은 sheet-settings.js의 시트로도 계속 보낸다(백업). */
window.HOMEWORK_STUDENT={url:'https://homework-db.truenorthj.workers.dev/',sets:'https://homework-db.truenorthj.workers.dev',student:{id:'IQ0VMU',name:'이지우'}};
