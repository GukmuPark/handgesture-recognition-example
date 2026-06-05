// ===========================================
// 간단한 핸드 제스처 감지 JavaScript
// MediaPipe 없이 웹캠과 Canvas로 동작
// ===========================================

// HTML 요소들 참조
const videoElement = document.getElementById('webcam');
const enableWebcamButton = document.getElementById('enable-webcam');
const takePhotoButton = document.getElementById('take-photo');
const statusElement = document.getElementById('status');
const gestureElement = document.getElementById('gesture');
const brightnessElement = document.getElementById('brightness');
const capturedPhotoDiv = document.getElementById('captured-photo');
const cameraSelect = document.getElementById('cameraSelect');
const refreshCamerasButton = document.getElementById('refreshCameras');

// 웹캠 상태 추적
let webcamRunning = false;
let previousImageData = null;
let canvas = null;
let ctx = null;
let availableCameras = [];

// ===========================================
// 페이지 로드 완료 시 초기화
// ===========================================
window.addEventListener('DOMContentLoaded', async () => {
    console.log('간단한 핸드 제스처 인식 프로그램이 로드되었습니다.');
    statusElement.textContent = '카메라 목록 로드 중...';

    // Canvas 생성 (숨김용)
    canvas = document.createElement('canvas');
    ctx = canvas.getContext('2d');

    // 카메라 목록 로드
    await loadCameraList();

    // 버튼 이벤트 리스너
    enableWebcamButton.addEventListener('click', toggleWebcam);
    takePhotoButton.addEventListener('click', takePhoto);
    refreshCamerasButton.addEventListener('click', loadCameraList);

    statusElement.textContent = '✅ 준비됨 - 카메라를 선택하고 웹캠을 시작하세요';

    console.log('💡 이 버전은 MediaPipe 없이 기본 웹 기술로 동작합니다');
    console.log('👋 손 움직임과 밝기 변화를 감지할 수 있습니다');
});

// ===========================================
// 카메라 목록 로드 함수
// ===========================================
async function loadCameraList() {
    try {
        console.log('카메라 목록 로드 중...');

        // 카메라 권한 요청 (목록을 가져오기 위해 필요)
        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoDevices = devices.filter(device => device.kind === 'videoinput');
        availableCameras = videoDevices;

        // 선택 박스 업데이트
        cameraSelect.innerHTML = '<option value="">카메라를 선택하세요...</option>';

        videoDevices.forEach((device, index) => {
            const label = device.label || `카메라 ${index + 1}`;
            console.log(`발견된 카메라 ${index + 1}: ${label}`);

            // 추천 카메라 판별 (LG Camera 또는 가상 카메라가 아닌 것)
            const isRecommended = label.includes('LG Camera') ||
                                (!label.includes('가상') &&
                                 !label.includes('Virtual') &&
                                 !label.includes('OBS') &&
                                 !label.includes('Windows'));

            const option = document.createElement('option');
            option.value = device.deviceId;
            option.textContent = `${label}${isRecommended ? ' ⭐ (추천)' : ''}`;
            cameraSelect.appendChild(option);

            // 첫 번째 추천 카메라를 자동 선택
            if (isRecommended && cameraSelect.value === '') {
                cameraSelect.value = device.deviceId;
                console.log(`✅ 추천 카메라 자동 선택: ${label}`);
            }
        });

        console.log(`✅ ${videoDevices.length}개의 카메라를 발견했습니다`);

    } catch (error) {
        console.error('카메라 목록 로드 실패:', error);
        statusElement.textContent = '카메라 목록을 가져올 수 없습니다';
    }
}

// ===========================================
// 웹캠 활성화/비활성화 함수
// ===========================================
function toggleWebcam() {
    if (webcamRunning) {
        // 웹캠 중지
        stopWebcam();
    } else {
        // 웹캠 시작
        startWebcam();
    }
}

// ===========================================
// 웹캠 시작 함수
// ===========================================
async function startWebcam() {
    try {
        statusElement.textContent = '웹캠 권한 요청 중...';
        gestureElement.textContent = '브라우저에서 카메라 권한을 허용해주세요';

        // 웹캠 지원 여부 확인
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            throw new Error('이 브라우저는 웹캠을 지원하지 않습니다');
        }

        console.log('웹캠 스트림 요청 중...');

        // 카메라 제약 조건 설정
        const constraints = {
            video: {
                width: { ideal: 640 },
                height: { ideal: 480 }
            }
        };

        // 선택된 카메라 사용
        if (cameraSelect.value) {
            constraints.video.deviceId = { exact: cameraSelect.value };
            console.log(`선택된 카메라 사용: ${cameraSelect.value}`);

            // 선택된 카메라 이름 찾기
            const selectedCamera = availableCameras.find(cam => cam.deviceId === cameraSelect.value);
            if (selectedCamera) {
                console.log(`카메라 이름: ${selectedCamera.label}`);
            }
        } else {
            // 기본 전면 카메라 시도
            constraints.video.facingMode = 'user';
            console.log('기본 전면 카메라 시도 (카메라를 선택하는 것을 권장합니다)');
            alert('카메라를 먼저 선택하는 것을 권장합니다!');
        }

        // 사용자 미디어 액세스 요청
        const stream = await navigator.mediaDevices.getUserMedia(constraints);

        console.log('✅ 웹캠 스트림 획득 성공');

        videoElement.srcObject = stream;
        webcamRunning = true;
        enableWebcamButton.textContent = '웹캠 중지';
        takePhotoButton.disabled = false;

        // 실제 사용 중인 카메라 정보 확인
        const videoTrack = stream.getVideoTracks()[0];
        if (videoTrack) {
            const settings = videoTrack.getSettings();
            console.log(`✅ 사용 중인 카메라: ${settings.deviceId}`);
            console.log(`해상도: ${settings.width}x${settings.height}`);

            // 카메라 선택 박스 업데이트
            if (settings.deviceId && cameraSelect.value !== settings.deviceId) {
                cameraSelect.value = settings.deviceId;
                console.log('선택 박스를 실제 사용 중인 카메라로 업데이트했습니다');
            }
        }

        // 비디오 로드 완료 시 분석 시작
        videoElement.addEventListener('loadedmetadata', () => {
            console.log(`비디오 해상도: ${videoElement.videoWidth}x${videoElement.videoHeight}`);
            canvas.width = videoElement.videoWidth;
            canvas.height = videoElement.videoHeight;
            statusElement.textContent = '✅ 웹캠 활성화됨 - 손을 움직여보세요!';
            gestureElement.textContent = '움직임 감지 시작...';
            startGestureDetection();
        });

        // 비디오 재생 시작 확인
        videoElement.addEventListener('playing', () => {
            console.log('✅ 비디오 재생 시작됨');
        });

        console.log('✅ 웹캠이 성공적으로 시작되었습니다');

    } catch (error) {
        console.error('웹캠 접근 오류:', error);

        let errorMessage = '';
        if (error.name === 'NotAllowedError') {
            errorMessage = '카메라 권한이 거부되었습니다. 브라우저 설정에서 카메라 권한을 허용하세요.';
        } else if (error.name === 'NotFoundError') {
            errorMessage = '웹캠을 찾을 수 없습니다. 카메라가 연결되어 있는지 확인하세요.';
        } else if (error.name === 'NotReadableError') {
            errorMessage = '웹캠이 다른 프로그램에서 사용 중입니다. 다른 프로그램을 종료하고 다시 시도하세요.';
        } else {
            errorMessage = error.message;
        }

        statusElement.textContent = '❌ 웹캠 접근 실패: ' + errorMessage;
        gestureElement.textContent = '웹캠을 시작할 수 없습니다';

        alert('웹캠에 접근할 수 없습니다:\n\n' + errorMessage + '\n\n해결 방법:\n1. 주소창 왼쪽 카메라 아이콘을 클릭하여 권한 허용\n2. 다른 프로그램에서 카메라 사용 종료\n3. 페이지 새로고침 후 다시 시도');
    }
}

// ===========================================
// 웹캠 중지 함수
// ===========================================
function stopWebcam() {
    if (videoElement.srcObject) {
        videoElement.srcObject.getTracks().forEach(track => track.stop());
        videoElement.srcObject = null;
    }

    webcamRunning = false;
    enableWebcamButton.textContent = '웹캠 시작';
    takePhotoButton.disabled = true;
    statusElement.textContent = '웹캠 중지됨';
    gestureElement.textContent = '웹캠을 시작하세요';
    brightnessElement.textContent = '0';

    console.log('⏹️ 웹캠이 중지되었습니다');
}

// ===========================================
// 제스처 감지 시작 함수
// ===========================================
function startGestureDetection() {
    // 주기적으로 프레임 분석 (1초에 5번)
    setInterval(() => {
        if (webcamRunning && videoElement.videoWidth > 0) {
            analyzeFrame();
        }
    }, 200); // 200ms마다 분석
}

// ===========================================
// 프레임 분석 함수
// ===========================================
function analyzeFrame() {
    // 현재 프레임을 Canvas에 그리기
    ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height);

    // 이미지 데이터 가져오기
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;

    // 1. 평균 밝기 계산
    const brightness = calculateAverageBrightness(data);
    brightnessElement.textContent = brightness;

    // 2. 움직임 감지
    if (previousImageData) {
        const movement = detectMovement(data, previousImageData);
        updateGestureStatus(movement, brightness);
    }

    // 현재 프레임을 이전 프레임으로 저장
    previousImageData = new Uint8ClampedArray(data);
}

// ===========================================
// 평균 밝기 계산 함수
// ===========================================
function calculateAverageBrightness(data) {
    let totalBrightness = 0;
    const pixelCount = data.length / 4; // RGBA 형식이므로 4로 나눔

    for (let i = 0; i < data.length; i += 4) {
        // RGB 평균을 밝기로 계산
        const brightness = (data[i] + data[i + 1] + data[i + 2]) / 3;
        totalBrightness += brightness;
    }

    return Math.round(totalBrightness / pixelCount);
}

// ===========================================
// 움직임 감지 함수
// ===========================================
function detectMovement(currentData, previousData) {
    let totalDifference = 0;
    const threshold = 30; // 변화 감지 임계값
    let changedPixels = 0;

    for (let i = 0; i < currentData.length; i += 4) {
        // 현재와 이전 픽셀의 밝기 차이 계산
        const currentBrightness = (currentData[i] + currentData[i + 1] + currentData[i + 2]) / 3;
        const previousBrightness = (previousData[i] + previousData[i + 1] + previousData[i + 2]) / 3;

        const difference = Math.abs(currentBrightness - previousBrightness);

        if (difference > threshold) {
            changedPixels++;
            totalDifference += difference;
        }
    }

    // 변화된 픽셀의 비율 계산
    const changeRatio = changedPixels / (currentData.length / 4);

    return {
        totalDifference,
        changedPixels,
        changeRatio,
        intensity: totalDifference / Math.max(changedPixels, 1)
    };
}

// ===========================================
// 제스처 상태 업데이트 함수
// ===========================================
function updateGestureStatus(movement, brightness) {
    const { changeRatio, intensity } = movement;

    // 제스처 분류
    if (changeRatio > 0.1 && intensity > 50) {
        // 큰 움직임 감지
        gestureElement.textContent = '🔥 큰 움직임 감지!';
        gestureElement.className = 'pinch'; // CSS 애니메이션 적용
    } else if (changeRatio > 0.05 && intensity > 30) {
        // 중간 움직임 감지
        gestureElement.textContent = '👋 손 움직임 감지';
        gestureElement.className = '';
    } else if (brightness > 150) {
        // 밝은 영역 (손이 가까이 온 경우)
        gestureElement.textContent = '✋ 밝은 영역 감지 (손이 가까움)';
        gestureElement.className = '';
    } else if (brightness < 100) {
        // 어두운 영역
        gestureElement.textContent = '🌙 어두운 영역';
        gestureElement.className = '';
    } else {
        // 정상 상태
        gestureElement.textContent = '😴 움직임 없음';
        gestureElement.className = '';
    }

    // 디버깅 정보 (콘솔)
    if (changeRatio > 0.01) {
        console.log(`움직임: ${(changeRatio * 100).toFixed(2)}%, 강도: ${intensity.toFixed(1)}, 밝기: ${brightness}`);
    }
}

// ===========================================
// 사진 촬영 함수
// ===========================================
function takePhoto() {
    if (!webcamRunning) {
        alert('웹캠을 먼저 시작해주세요!');
        return;
    }

    // 캡처용 캔버스 생성
    const captureCanvas = document.createElement('canvas');
    const captureCtx = captureCanvas.getContext('2d');

    captureCanvas.width = videoElement.videoWidth;
    captureCanvas.height = videoElement.videoHeight;

    // 현재 비디오 프레임을 캔버스에 그리기
    captureCtx.drawImage(videoElement, 0, 0);

    // 이미지 URL 생성
    const imageURL = captureCanvas.toDataURL('image/png');

    // 촬영된 이미지 표시
    capturedPhotoDiv.innerHTML = `
        <h3>📸 촬영된 사진</h3>
        <img src="${imageURL}" style="max-width: 100%; border-radius: 10px; box-shadow: 0 5px 15px rgba(0,0,0,0.2);">
        <br><br>
        <button onclick="downloadPhoto('${imageURL}')" class="btn" style="font-size: 0.9em;">이미지 다운로드</button>
    `;

    console.log('📸 사진이 촬영되었습니다!');
    gestureElement.textContent = '📸 사진 촬영 완료!';

    // 3초 후 제스처 감지 재개
    setTimeout(() => {
        if (webcamRunning) {
            gestureElement.textContent = '움직임 감지 재개...';
        }
    }, 3000);
}

// ===========================================
// 사진 다운로드 함수
// ===========================================
function downloadPhoto(imageURL) {
    const link = document.createElement('a');
    link.href = imageURL;
    link.download = `hand_gesture_photo_${new Date().getTime()}.png`;
    link.click();

    console.log('💾 사진이 다운로드되었습니다!');
}

// ===========================================
// 키보드 단축키
// ===========================================
document.addEventListener('keydown', (event) => {
    if (event.target.matches('input, textarea')) return;

    switch (event.code) {
        case 'Space':
            event.preventDefault();
            toggleWebcam();
            break;
        case 'KeyP':
            event.preventDefault();
            if (webcamRunning) takePhoto();
            break;
    }
});

// ===========================================
// 페이지 정리
// ===========================================
window.addEventListener('beforeunload', () => {
    if (webcamRunning) {
        stopWebcam();
    }
});

console.log('🎉 간단한 핸드 제스처 인식 프로그램 로드 완료!');
console.log('⌨️ 단축키: Space(웹캠 토글), P(사진촬영)');
console.log('💡 이 버전은 MediaPipe 없이 기본 기능으로 동작합니다');