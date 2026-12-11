# 헤어 스튜디오 · Hair Studio

미용실 손님이 자기 사진에 헤어스타일을 미리 얹어 보고, AI로 자연스러운 변환 결과를 받아 보는 공개 웹서비스입니다.

- 주소: https://hair.sajangtip.com/
- API: Cloudflare Worker `hair-studio` + D1 (`https://hair-studio.shootjh.workers.dev/api/...`)

정적 페이지는 GitHub Pages, 사진·요청·결과 데이터는 Cloudflare D1에 있습니다. 올린 사진과 결과는 7일 뒤 자동 삭제됩니다.

---

## 📲 기기에 설치하는 앱 (PWA)

같은 주소에서 **손님용 앱**과 **디자이너용 앱**을 각각 따로 설치할 수 있습니다. 두 앱은 매니페스트(`id`)가 달라 홈 화면에 별개 아이콘 두 개로 설치됩니다.

| 앱 | 페이지 | 매니페스트 | 아이콘 | 이름 |
|---|---|---|---|---|
| 손님용 | `/` (index.html) | `manifest-client.json` | `icons/client-*.png` | 주노헤어 스타일 |
| 디자이너용 | `/color.html` | `manifest-admin.json` | `icons/admin-*.png` | 주노헤어 디자이너 |

설치 방법은 화면 오른쪽 위 **📲 앱 설치** 버튼을 누르면 됩니다. Chrome·Edge는 브라우저 기본 설치 창이 뜨고, iOS Safari처럼 설치 창이 없는 브라우저는 "공유 → 홈 화면에 추가" 안내가 뜹니다. 이미 홈 화면 앱으로 열려 있으면 버튼은 자동으로 숨습니다.

## ❓ 사용법 (도움말 모달)

두 페이지 모두 상단에 **❓ 사용법** 버튼이 있습니다. 누르면 단계별 안내가 뜨고 ✕·**확인**·바깥 영역 클릭·ESC로 닫힙니다. 560px 이하 좁은 화면에서는 글자 없이 **❓** 아이콘만 남아 다른 버튼과 겹치지 않습니다.

- 손님용(`index.html`): 사진 올리기 → 스타일·모델 사진 → 염색 컬러 → AI 정밀 변환 → 디자이너에게 보내기
- 디자이너용(`color.html`): 상담 불러오기 → 스포이드 진단 → 목표 색·배합 → 저울·기록·재고 → 응대 완료

안내 문구는 각 페이지의 `#helpModal` 안에 있으며, 본문은 `.help-scroll` 영역에서 스크롤되고 **확인** 버튼은 항상 보입니다.

### 파일 지도

| 파일 | 역할 |
|---|---|
| `manifest-client.json` · `manifest-admin.json` | 손님용·디자이너용 앱 정보(이름, 시작 주소, 아이콘, 테마색) |
| `sw.js` | 서비스 워커. HTML·JS는 네트워크 우선, 아이콘·사진만 캐시 보조(stale-while-revalidate), API 요청은 건드리지 않음 |
| `icons/` | 홈 화면 아이콘 (교체할 때는 **이 폴더의 파일만 덮어쓰면** 됩니다) |
| `stores.json` | 매장 레지스트리 (지점명·브랜드·아이콘·매니페스트·상담 접두어) |
| `store-config.js` | `stores.json`을 읽어 `?store=<매장ID>`에 맞게 화면 브랜딩을 바꾸는 로더 |
| `pwa-install.js` | 📲 앱 설치 버튼 동작 + 서비스 워커 등록 + iOS 설치 안내 |
| `tools/make-icons.py` | 원본 이미지 한 장 → 192·512 아이콘 생성기 (Pillow) |

### 아이콘 바꾸기

1. 새 원본 PNG를 준비합니다(1024×1024 권장, 가운데에 그림).
2. 아래를 실행하면 `icons/client-192.png` · `icons/client-512.png`가 새로 만들어집니다.

```bash
python3 tools/make-icons.py <원본.png> icons/client   # 손님용
python3 tools/make-icons.py <원본.png> icons/admin    # 디자이너용
```

3. `sw.js` 맨 위 `VERSION` 값을 오늘 날짜 등으로 **한 번 올려야** 예전 아이콘 캐시가 지워집니다. (예: `hs-2026-12-11-1` → `hs-2026-12-11-2`)

---

## 🏪 지점(매장) 늘리기 — 프랜차이즈·다중매장

지점 정보는 전부 `stores.json` 한 곳에 있습니다. 화면 주소에 `?store=<지점ID>`를 붙이면 그 지점 설정으로 열립니다. (`?store=`가 없으면 `default` 값 = `juno`)

```json
{
  "version": 1,
  "default": "juno",
  "stores": {
    "juno": {
      "id": "juno",
      "name": "주노헤어",              // 화면 상호
      "brand": "JUNO HAIR",           // 영문 브랜드 표기
      "clientTitle": "주노헤어 스타일", // 손님용 앱·문서 제목
      "adminTitle": "주노헤어 디자이너", // 디자이너용 앱·문서 제목
      "accent": "#B9925F",            // 포인트 색(--store-accent)
      "theme": "#F6F1E7",
      "clientIcon": "icons/client-512.png",
      "adminIcon": "icons/admin-512.png",
      "clientManifest": "manifest-client.json",
      "adminManifest": "manifest-admin.json",
      "consultPrefix": "JN",          // 상담 번호 접두어(추후 다지점 코드 분리용, 지금은 표시용)
      "phone": "",
      "address": "",
      "active": true
    }
  }
}
```

**두 번째 지점(`gangnam`) 추가 예시**

1. `stores.json`의 `stores`에 `gangnam` 항목을 복사해 넣고 `name`·`brand`·`accent`·`clientTitle`·`adminTitle`을 바꿉니다.
2. 아이콘을 `icons/gangnam-client-192.png` 처럼 만듭니다.
3. 매니페스트 두 개를 복사해 이름·시작 주소만 바꿉니다.
   - `manifest-client-gangnam.json` → `"id": "/client-gangnam"`, `"start_url": "/?store=gangnam"`, 아이콘 경로 교체
   - `manifest-admin-gangnam.json` → `"id": "/admin-gangnam"`, `"start_url": "/color.html?store=gangnam"`, `"scope": "/color.html"`, 아이콘 경로 교체
4. `stores.json`의 `clientManifest`·`adminManifest`에 위 파일명을 적습니다. (`store-config.js`가 화면의 매니페스트 링크를 자동으로 그 파일로 바꿔 줍니다)
5. 주소는 `https://hair.sajangtip.com/?store=gangnam`, `https://hair.sajangtip.com/color.html?store=gangnam`.

지점별로 **도메인을 따로** 쓰고 싶다면 `CNAME`을 지점별 브랜치·저장소로 나누는 편이 깔끔합니다. (파일 구조는 그대로 재사용)

### 상담 데이터의 지점 표시

상담은 `consults.store_id` 로 지점별로 저장·분리됩니다(`POST /api/consult` 의 `store_id`, `GET /api/consults?store=<지점ID>`). 매장 정보·관리자 코드는 D1 `store_profiles` 에 있습니다.

### 👑 총괄 관리자 페이지 (`master.html`)

주소: **https://hair.sajangtip.com/master.html** (마스터 코드로 입장)

- **새 매장 오픈**: 매장 ID · 매장명 · 매장 확인 코드(자동 생성) · 만료일(`+1개월`/`+3개월`/`+1년`/`무제한`/직접 입력) · 구독 메모 → 바로 손님 화면이 열립니다.
- **등록된 매장 목록**: 상태 배지(이용 중 / 만료됨 / 일시정지), 만료일 D-day, 누적 상담 수, 매장 확인 코드, 손님용 링크 · QR · 복사, 매장 관리자 링크, **+1개월 연장 / 일시정지↔다시 열기 / 만료일 변경 / 삭제**.
- **자동 잠금**: 만료일이 지나면(다음 날 0시, KST) 손님 화면과 매장 관리자 화면이 잠기고 상담 접수·조회가 `403 store_expired` 로 막힙니다. `active=0` 이면 `403 store_suspended`.

마스터 API (마스터 코드 또는 `X-Worker-Key` 만):

| 메서드 | 경로 | 하는 일 |
|---|---|---|
| `GET` | `/api/master/stores` | 전체 매장 + 상태·상담 수·관리자 코드 |
| `POST` | `/api/master/store` | 매장 신규 오픈·수정 (`store_id`, `name`, `admin_code`, `active`, `expires_at`, `plan_note`) |
| `DELETE` | `/api/master/store?store=<id>` | 테스트 매장 삭제 (`juno` 는 삭제 불가) |
