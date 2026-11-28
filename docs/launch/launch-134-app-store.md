# Cycle Pair 1.3.4 App Store 출시

iOS 27에서 앱을 열면 즉시 종료되는 문제와 앱이 닫힌 상태에서 알림을 눌렀을 때 캘린더가 열리지 않는 문제를 수정했다. 제품 변경 사항은 [수정 PR #179](https://github.com/seorilabs/cycle-pair/pull/179)에 있고, Apple App Store 공개까지의 범위와 실기기 검수 생략은 [승인 기록 PR #180](https://github.com/seorilabs/cycle-pair/pull/180)에 기록했다.

| 항목 | 확인 결과 |
| --- | --- |
| 후보 | [v1.3.4](https://github.com/seorilabs/cycle-pair/releases/tag/v1.3.4), `cab01c83505e8e060ddea498e890e40860503e59` |
| iOS 빌드 | `1003004`, `com.seorilabs.cyclepair`. [아카이브 및 업로드 성공](https://github.com/seorilabs/cycle-pair/actions/runs/46160902608), App Store Connect 처리 완료 `VALID` |
| 내부 배포 | TestFlight `서리랩스 내부테스터` 그룹에서 같은 빌드 ID `2029e5a4-f84e-423b-b706-753446fc4b84` 확인 |
| Apple 심사 | 2026-11-29 01:09 KST 제출. 접수 ID `e08b1c0e-b46f-4a07-95bd-8f87a4a086e9`, 상태 `WAITING_FOR_REVIEW` |
| 공개 | 승인 후 자동 공개 `AFTER_APPROVAL`. 2026-11-29 01:11 KST에 한국과 미국 앱 목록을 조회했고 두 지역 모두 1.3.3이 표시됐다. |

같은 후보에서 독립 개발 검수로 React Native 웹과 격리 Firebase를 실행해 10개 기능, 16개 단계, 83개 검증 항목을 통과했다. 제품 소스가 동일한 구현 후보 `7017dd8`에서 이미 실행한 iOS 시뮬레이터 검수의 범위는 시작과 알림 진입 경로다. 이번 출시에서는 실기기 검수를 생략했다. [후보 CI](https://github.com/seorilabs/cycle-pair/actions/runs/46160322156)와 중앙 빌드·배포·제출 직전 검증을 통과했다.

App Store Connect에서 한국어와 영어 출시 문구, 언어별 스크린샷 4장, 기존 심사 접근 정보, 무료 가격과 배포 지역 175곳을 확인했다. 승인, 공개, 공개 스토어 재조회는 원장에 미완료로 기록했다. 검수와 제출 근거는 NAS1dual의 `/Volumes/Data/Backup/agent-artifacts/cycle-pair/2026-11-29/cab01c83505e8e060ddea498e890e40860503e59/` 아래 `independent-rn-store134-003731`과 `app-store-134-release`에 있다.
