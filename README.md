# 헤어 스튜디오 · Hair Studio

미용실 손님이 자기 사진에 헤어스타일을 미리 얹어 보고, AI로 자연스러운 변환 결과를 받아 보는 공개 웹서비스입니다.

- 주소: https://hair.sajangtip.com/
- API: Cloudflare Worker `hair-studio` + D1 (`https://hair-studio.shootjh.workers.dev/api/...`)

정적 페이지는 GitHub Pages, 사진·요청·결과 데이터는 Cloudflare D1에 있습니다. 올린 사진과 결과는 7일 뒤 자동 삭제됩니다.
