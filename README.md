# 🤏 Hand Gesture Recognition Example

JavaScript, HTML, CSS 기반의 핸드 제스처 인식 예제 프로그램

## ✨ 주요 기능

### 🎯 **Simple Version** (추천)
- ✅ **실시간 웹캠 스트림** - 브라우저에서 바로 실행
- ✅ **카메라 선택 기능** - 여러 카메라 중 원하는 것 선택
- ✅ **움직임 감지** - 손의 움직임을 실시간으로 감지
- ✅ **밝기 변화 감지** - 손이 가까이 올 때 감지
- ✅ **사진 촬영** - 현재 화면을 이미지로 저장
- ✅ **키보드 단축키** - Space(웹캠 토글), P(사진 촬영)

### 🧠 **MediaPipe Version** (고급)
- ✅ **21개 손 관절 추적** - MediaPipe HandLandmarker 사용
- ✅ **핀치 제스처 감지** - 엄지와 검지 끝 거리 측정
- ✅ **손 뼈대 시각화** - 관절 포인트와 연결선 표시
- ✅ **실시간 손 개수 표시** - 최대 2개 손 동시 감지

## 🚀 실행 방법

### 로컬 서버 실행 (필수)
```bash
# Python 3
python -m http.server 8000

# Node.js
npx http-server

# VS Code Live Server 확장프로그램 사용
```

### 브라우저에서 실행
```
http://localhost:8000/simple_version.html    (추천)
http://localhost:8000/index.html             (MediaPipe 버전)
http://localhost:8000/webcam_test.html       (웹캠 테스트)
```

## 📁 파일 구조

```
📦 handgesture_example/
├── 🎯 simple_version.html      # 간단 버전 (추천)
├── 🤖 simple_gesture.js        # 간단 버전 JavaScript
├── 🧠 index.html               # MediaPipe 버전
├── ⚙️ main.js                  # MediaPipe JavaScript
├── 🎨 style.css                # 공통 스타일시트
├── 🔧 webcam_test.html         # 웹캠 테스트 도구
├── 💾 index_backup.html        # 백업 버전
└── 📖 README.md                # 프로젝트 설명
```

## 🎮 사용법

### 1. **Simple Version 사용** (권장)
1. `simple_version.html` 파일 실행
2. 카메라 선택 (LG Camera 추천)
3. "웹캠 시작" 버튼 클릭
4. 손을 움직여서 제스처 감지 확인

### 2. **MediaPipe Version 사용**
1. `index.html` 파일 실행
2. MediaPipe 라이브러리 로드 대기
3. "웹캠 시작" 버튼 클릭
4. 엄지와 검지를 가까이 모으면 "Pinch!" 감지

## 🛠️ 기술 스택

- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **WebRTC**: getUserMedia API for webcam access
- **Computer Vision**: 
  - MediaPipe HandLandmarker (고급 버전)
  - Canvas 2D API (간단 버전)
- **Gesture Detection**: 
  - Euclidean distance calculation (Pinch gesture)
  - Pixel difference analysis (Motion detection)

## 📋 브라우저 호환성

| 브라우저 | 호환성 | 비고 |
|----------|--------|------|
| Chrome   | ✅ 완전 지원 | 권장 |
| Edge     | ✅ 완전 지원 | 권장 |
| Firefox  | ⚠️ 부분 지원 | MediaPipe 제한 |
| Safari   | ⚠️ 부분 지원 | WebRTC 제한 |

## 🔧 문제 해결

### 웹캠이 작동하지 않는 경우
1. **권한 확인**: 브라우저 주소창 왼쪽 카메라 아이콘 클릭
2. **카메라 선택**: 가상 카메라 대신 실제 카메라 선택
3. **브라우저 변경**: Chrome 또는 Edge 사용
4. **로컬 서버**: file:// 프로토콜 대신 http:// 사용

### MediaPipe 로드 실패
1. **인터넷 연결** 확인
2. **Simple Version 사용** (MediaPipe 없이 동작)
3. **브라우저 캐시 삭제** (Ctrl + Shift + Delete)

## 📝 라이선스

MIT License - 자유롭게 사용하세요!

## 👨‍💻 개발자

**GukmuPark** - [GitHub](https://github.com/GukmuPark)

---

## 🎉 즐거운 핸드 제스처 인식을 경험해보세요! 👋