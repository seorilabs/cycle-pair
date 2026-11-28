# iOS 27에서 Cycle Pair가 실행 직후 종료되는 문제 수정

- 개발 설계 v1 승인본 `f10de12`, App Store 공개 범위는 2026-11-29 추가 승인
- 기준 소스 `79cafad968beca500ea14074dbb6d8c3c1df3756`, 공개 기준 태그 `v1.3.3`

## 원인과 목표

iPhone 12 Pro의 iOS 27.2.1에서 Debug `1.1.0 (1001000)`이 실행 후 0.133초에 종료됐다. 크래시 스택의 첫 프레임은 UIKit의 `UIApplicationEvaluateRuntimeIssueForNoSceneLifecycleAdoption`이며 종료 신호는 `SIGTRAP`이다. 현재 소스의 `AppDelegate`는 `UIWindow(frame:)`을 사용하고 `Info.plist`에는 장면 구성이 없다. Apple은 최신 SDK로 빌드하는 앱의 iOS 27 실행에 장면 생명주기를 요구한다. [크래시 리포트 NAS 검증 목록](/Volumes/Data/Backup/agent-artifacts/cycle-pair/2026-11-28/installed-1.1.0-1001000/ios-launch-crash-202558/verification-complete.json) · [Apple 장면 생명주기 안내](https://developer.apple.com/documentation/uikit/transitioning-to-the-uikit-scene-based-life-cycle)

새 iOS 빌드에서 기존 첫 화면을 띄우고, 홈 화면으로 나갔다가 돌아올 때 기존 상태와 알림 진입을 보존한다. 범위는 iOS 앱의 시작과 화면 생명주기다. 화면 디자인, 계정, 저장 형식, Firebase 서비스와 Android 코드는 변경 대상에서 제외한다.

```mermaid
flowchart LR
    Launch["앱 실행"] --> App["AppDelegate<br/>Firebase 및 App Check 초기화"]
    App --> Scene["SceneDelegate<br/>UIWindowScene에 창 연결"]
    Scene --> React["React Native<br/>기존 첫 화면 및 알림 진입"]
```

## 구현 범위

- `Info.plist`에 앱 창 세션의 장면 구성 하나를 등록한다. 장면 연결 시 `SceneDelegate`가 `UIWindow(windowScene:)`으로 창을 만들고 기존 `CyclePair` React Native 모듈을 올린다. 장면이 창과 React Native 팩터리를 소유한다.
- `AppDelegate`에서 App Check 공급자 등록 후 Firebase를 초기화하는 순서를 유지한다. 고정된 시작 스토리보드와 Debug·Release의 기존 번들 선택을 유지한다. 창에 대한 Firebase Messaging의 기존 `UIApplicationDelegate.window` 조회는 장면이 소유한 창을 약하게 참조하는 방식으로 유지한다.
- 알림을 눌러 종료 상태와 백그라운드 상태에서 각각 열었을 때 기존 화면에 한 번 도달하는지 검사한다. 설치된 Firebase Messaging은 알림 응답을 `getInitialNotification`과 알림 열기 이벤트로 전달한다. 장면 연결 옵션으로만 전달되어 누락되는 경로가 재현되면 기존 알림 delegate를 통해 한 번 전달한다. [Apple 알림 장면 연결 옵션](https://developer.apple.com/documentation/uikit/uiscene/connectionoptions/notificationresponse)
- 하나의 장면 구성으로 iOS 27의 요구사항을 충족한다. 이전 SDK로 빌드하는 우회는 다음 SDK에서 같은 문제를 남기므로 채택하지 않는다.

## 인수조건과 검수

| ID | 통과 기준 | 실행 환경 |
| --- | --- | --- |
| AC-1 | 변경 전 장면 구성 검사가 실패한다. 변경 후 앱에 포함된 plist가 장면 delegate를 해석하고 iOS 27에서 프로세스가 유지되며 React Native 첫 화면이 뜬다. | Xcode 27.2, iOS 27 Simulator에서 Debug 및 Release 번들 기동 |
| AC-2 | iOS 18.1에서 기존 첫 화면이 표시된다. 합성 자료로 앱을 백그라운드에 보냈다가 돌아오고 종료 후 다시 실행해 저장한 기록을 읽을 수 있다. | iOS 18.1과 iOS 27 Simulator, 격리된 개발용 계정과 Firebase |
| AC-3 | 앱 종료 상태와 백그라운드 상태에서 각각 합성 알림을 한 번 눌러 기존 화면을 한 번 연다. 페이로드에 개인 자료를 넣지 않는다. | iOS 27 Simulator, 로컬 합성 알림 |
| AC-4 | 앱의 기능 목록 전체 개발 회귀가 통과한다. CI 자동 검사와 실제 RN 개발 화면 실행 결과를 같은 후보 SHA로 기록한다. | CI와 작성자와 다른 검수자, RN 개발 환경과 demo Firebase |

현재 Mac에는 Xcode 27.2와 iOS 18.1 Simulator 런타임이 있다. iOS 27 기동은 작업용 Simulator 런타임으로 확인하고 작업 후 이번에 만든 가상 기기와 런타임을 정리한다. 이번 계획의 검수와 구현에 실기기 접근을 포함하지 않는다.

기준 태그에서 `Info.plist`가 바뀌므로 전체 회귀인 L3을 적용한다. [PR #179](https://github.com/seorilabs/cycle-pair/pull/179)에서 수정과 개발 검수를 마쳤다.

## App Store 공개 범위 추가 승인

2026-11-29 사용자 지시 `기기 테스트는 생략하고 스토어 배포까지 진행해라.`에 따라 iOS 수정의 Apple App Store 공개를 진행한다. 가격과 판매 지역은 기존 설정을 따르며 Apple 승인 뒤 자동 공개를 선택한다.

최종 구현 후보 `7017dd8`에서 두 iOS Simulator의 기동 및 기록 복원, iOS 27.2에서 두 알림 진입 경로를 통과했다. 구현 후보와 출시 계획 커밋 사이의 제품 소스를 대조한다. 기존 시뮬레이터 증거에는 최초 실행한 후보 SHA를 유지하며, 새 태그의 L3는 독립 검수자가 실제 RN 화면과 demo Firebase로 기능 목록 전체를 다시 실행한다. 테스트 계획의 기반 기능 하한 조정은 이 사용자 지시와 개발 환경 근거에 따른다. [최종 구현 후보의 시뮬레이터 증거](/Volumes/Data/Backup/agent-artifacts/cycle-pair/2026-11-28/7017dd8e8f56ffea2f74026e2a15049884cf5d3f/native-scene-simulator-independent/verification-complete.json)

태그와 Apple 빌드 번호를 결속하고, 업로드 후 선택 가능한 빌드 상태와 각 언어의 최종 메타데이터를 확인한다. 중앙 출시 검증을 통과한 동일 빌드를 심사에 제출한다. 공개 완료는 App Store Connect와 실제 스토어에 새 버전이 표시된 뒤 기록한다.
