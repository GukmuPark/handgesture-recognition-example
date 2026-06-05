// ===========================================
// 핸드 제스처 인식 메인 JavaScript 파일
// MediaPipe HandLandmarker 사용
// ===========================================

// MediaPipe 모듈들을 전역 변수로 선언
let HandLandmarker;
let FilesetResolver;
let handLandmarker; // 실제 핸드 랜드마커 인스턴스
let runningMode = "VIDEO"; // 비디오 모드로 설정

// HTML 요소들 참조
const videoElement = document.getElementById('webcam');
const canvasElement = document.getElementById('output_canvas');
const canvasCtx = canvasElement.getContext('2d');
const enableWebcamButton = document.getElementById('enable-webcam');

// 상태 표시 요소들
const statusElement = document.getElementById('status');
const gestureElement = document.getElementById('gesture');
const handCountElement = document.getElementById('handCount');

// 웹캠 활성화 상태 추적
let webcamRunning = false;

// ===========================================
// 손 관절 21개 포인트의 연결선 정의
// MediaPipe에서 제공하는 표준 손 구조
// ===========================================
const HAND_CONNECTIONS = [
    [0, 1], [1, 2], [2, 3], [3, 4],         // 엄지
    [0, 5], [5, 6], [6, 7], [7, 8],         // 검지
    [5, 9], [9, 10], [10, 11], [11, 12],    // 중지
    [9, 13], [13, 14], [14, 15], [15, 16],  // 약지
    [13, 17], [17, 18], [18, 19], [19, 20], // 새끼손가락
    [0, 17]                                  // 손바닥 연결
];

// ===========================================
// 페이지 로드 완료 시 초기화 시작
// ===========================================
window.addEventListener('DOMContentLoaded', async () => {
    console.log('페이지 로드 완료, MediaPipe 초기화 시작...');
    statusElement.textContent = 'MediaPipe 라이브러리 로드 중...';

    try {
        await initializeMediaPipe();
        statusElement.textContent = '준비 완료 - 웹캠 시작 버튼을 클릭하세요';
        enableWebcamButton.disabled = false;
    } catch (error) {
        console.error('초기화 실패:', error);
        statusElement.textContent = '초기화 실패: ' + error.message;
    }
});

// ===========================================
// MediaPipe HandLandmarker 초기화 함수
// ===========================================
async function initializeMediaPipe() {
    console.log('MediaPipe 초기화 중...');

    try {
        // MediaPipe 모듈이 로드될 때까지 대기
        let attempts = 0;
        const maxAttempts = 100; // 10초 대기

        while (!window.MediaPipeTasksVision && attempts < maxAttempts) {
            console.log(`MediaPipe 라이브러리 로드 대기 중... (${attempts + 1}/${maxAttempts})`);
            await new Promise(resolve => setTimeout(resolve, 100));
            attempts++;
        }

        if (!window.MediaPipeTasksVision) {
            throw new Error('MediaPipe 라이브러리를 로드할 수 없습니다. 페이지를 새로고침해주세요.');
        }

        // MediaPipe 모듈들 가져오기
        const { HandLandmarker: MPHandLandmarker, FilesetResolver: MPFilesetResolver } = window.MediaPipeTasksVision;
        HandLandmarker = MPHandLandmarker;
        FilesetResolver = MPFilesetResolver;

        console.log('MediaPipe 모듈 로드 완료');
        statusElement.textContent = 'AI 모델 다운로드 중...';

        // Wasm 파일셋 해결하기
        const filesetResolver = await FilesetResolver.forVisionTasks(
            "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
        );

        // HandLandmarker 생성 및 설정
        handLandmarker = await HandLandmarker.createFromOptions(filesetResolver, {
            baseOptions: {
                modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
                delegate: "GPU" // GPU 가속 사용 (가능한 경우)
            },
            runningMode: runningMode,
            numHands: 2 // 최대 2개 손 감지
        });

        console.log('HandLandmarker 초기화 완료');
        statusElement.textContent = '초기화 완료 - 웹캠을 시작할 준비가 되었습니다';

    } catch (error) {
        console.error('MediaPipe 초기화 오류:', error);
        statusElement.textContent = `초기화 실패: ${error.message}`;
        throw new Error('MediaPipe 초기화 실패: ' + error.message);
    }
}

// ===========================================
// 웹캠 활성화/비활성화 함수
// ===========================================
function enableWebcam() {
    if (!handLandmarker) {
        console.log('HandLandmarker가 아직 로드되지 않았습니다');
        alert('AI 모델이 아직 로드되지 않았습니다. 잠시 기다려주세요.');
        return;
    }

    if (webcamRunning === true) {
        // 웹캠 중지
        webcamRunning = false;
        enableWebcamButton.textContent = '웹캠 시작';
        statusElement.textContent = '웹캠 중지됨';

        // 비디오 스트림 중지
        if (videoElement.srcObject) {
            videoElement.srcObject.getTracks().forEach(track => track.stop());
            videoElement.srcObject = null;
        }

        // 캔버스 초기화
        canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
        gestureElement.textContent = '없음';
        handCountElement.textContent = '0';

    } else {
        // 웹캠 시작
        webcamRunning = true;
        enableWebcamButton.textContent = '웹캠 중지';
        statusElement.textContent = '웹캠 시작 중...';

        // 사용자 미디어 액세스 요청
        navigator.mediaDevices.getUserMedia({
            video: {
                width: 640,
                height: 480,
                facingMode: 'user' // 전면 카메라 사용
            }
        }).then(function (stream) {
            videoElement.srcObject = stream;
            videoElement.addEventListener('loadeddata', predictWebcam);
            statusElement.textContent = '웹캠 활성화됨 - 손을 카메라에 보여주세요';
        }).catch(function (error) {
            console.error('웹캠 액세스 오류:', error);
            alert('웹캠에 접근할 수 없습니다: ' + error.message);
            webcamRunning = false;
            enableWebcamButton.textContent = '웹캠 시작';
            statusElement.textContent = '웹캠 접근 실패';
        });
    }
}

// ===========================================
// 웹캠 예측 및 시각화 메인 루프
// ===========================================
async function predictWebcam() {
    // 캔버스 크기를 비디오 크기에 맞춤
    canvasElement.width = videoElement.videoWidth;
    canvasElement.height = videoElement.videoHeight;

    let startTimeMs = performance.now();

    try {
        // 손 랜드마크 감지 수행
        const results = handLandmarker.detectForVideo(videoElement, startTimeMs);

        // 캔버스 지우기
        canvasCtx.save();
        canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);

        // 비디오 프레임을 캔버스에 그리기
        canvasCtx.drawImage(videoElement, 0, 0, canvasElement.width, canvasElement.height);

        // 감지된 손의 개수 업데이트
        const handCount = results.landmarks.length;
        handCountElement.textContent = handCount.toString();

        // 각 손에 대해 랜드마크와 연결선 그리기
        if (results.landmarks && results.landmarks.length > 0) {
            for (let i = 0; i < results.landmarks.length; i++) {
                const landmarks = results.landmarks[i];

                // 손 관절 포인트들 그리기
                drawHandLandmarks(landmarks);

                // 손 연결선 그리기
                drawHandConnections(landmarks);

                // 핀치 제스처 감지
                detectPinchGesture(landmarks);
            }
        } else {
            // 손이 감지되지 않은 경우
            gestureElement.textContent = '없음';
            gestureElement.classList.remove('pinch');
        }

        canvasCtx.restore();

    } catch (error) {
        console.error('예측 오류:', error);
    }

    // 웹캠이 실행 중이면 다음 프레임 요청
    if (webcamRunning === true) {
        window.requestAnimationFrame(predictWebcam);
    }
}

// ===========================================
// 손 관절 포인트 그리기 함수
// ===========================================
function drawHandLandmarks(landmarks) {
    // 각 랜드마크 포인트를 원으로 그리기
    for (let i = 0; i < landmarks.length; i++) {
        const landmark = landmarks[i];

        // 정규화된 좌표를 캔버스 좌표로 변환
        const x = landmark.x * canvasElement.width;
        const y = landmark.y * canvasElement.height;

        // 관절 포인트 그리기
        canvasCtx.beginPath();
        canvasCtx.arc(x, y, 8, 0, 2 * Math.PI); // 반지름 8픽셀의 원

        // 중요 포인트(엄지 끝, 검지 끝)는 다른 색으로 표시
        if (i === 4 || i === 8) {
            canvasCtx.fillStyle = '#FF6B6B'; // 빨간색 (엄지/검지 끝)
        } else {
            canvasCtx.fillStyle = '#4ECDC4'; // 청록색 (일반 관절)
        }

        canvasCtx.fill();

        // 테두리 그리기
        canvasCtx.strokeStyle = '#FFFFFF';
        canvasCtx.lineWidth = 2;
        canvasCtx.stroke();

        // 포인트 번호 표시 (디버깅용 - 작은 텍스트)
        canvasCtx.fillStyle = '#000000';
        canvasCtx.font = '10px Arial';
        canvasCtx.fillText(i.toString(), x + 10, y - 10);
    }
}

// ===========================================
// 손 연결선 그리기 함수
// ===========================================
function drawHandConnections(landmarks) {
    canvasCtx.strokeStyle = '#00D4AA'; // 연결선 색상 (초록색)
    canvasCtx.lineWidth = 3;

    // 미리 정의된 연결선을 그리기
    for (const connection of HAND_CONNECTIONS) {
        const startIdx = connection[0];
        const endIdx = connection[1];

        // 시작점과 끝점 좌표 계산
        const startX = landmarks[startIdx].x * canvasElement.width;
        const startY = landmarks[startIdx].y * canvasElement.height;
        const endX = landmarks[endIdx].x * canvasElement.width;
        const endY = landmarks[endIdx].y * canvasElement.height;

        // 연결선 그리기
        canvasCtx.beginPath();
        canvasCtx.moveTo(startX, startY);
        canvasCtx.lineTo(endX, endY);
        canvasCtx.stroke();
    }
}

// ===========================================
// 핀치 제스처 감지 함수
// ===========================================
function detectPinchGesture(landmarks) {
    // 엄지 끝 (인덱스 4)과 검지 끝 (인덱스 8) 좌표 가져오기
    const thumbTip = landmarks[4];
    const indexTip = landmarks[8];

    // 두 점 사이의 유클리드 거리 계산
    const distance = Math.sqrt(
        Math.pow(thumbTip.x - indexTip.x, 2) +
        Math.pow(thumbTip.y - indexTip.y, 2)
    );

    // 거리 임계값 (정규화된 좌표 기준으로 0.05는 약간 가까운 거리)
    const pinchThreshold = 0.05;

    if (distance < pinchThreshold) {
        // 핀치 제스처 감지됨
        gestureElement.textContent = 'Pinch! 🤏';
        gestureElement.classList.add('pinch');

        // 핀치 포인트에 특별한 표시 그리기
        const centerX = ((thumbTip.x + indexTip.x) / 2) * canvasElement.width;
        const centerY = ((thumbTip.y + indexTip.y) / 2) * canvasElement.height;

        // 핀치 효과 원 그리기
        canvasCtx.beginPath();
        canvasCtx.arc(centerX, centerY, 20, 0, 2 * Math.PI);
        canvasCtx.strokeStyle = '#FF1744';
        canvasCtx.lineWidth = 4;
        canvasCtx.stroke();

        // 내부 원 그리기
        canvasCtx.beginPath();
        canvasCtx.arc(centerX, centerY, 10, 0, 2 * Math.PI);
        canvasCtx.fillStyle = 'rgba(255, 23, 68, 0.3)';
        canvasCtx.fill();

        console.log(`핀치 감지! 거리: ${distance.toFixed(3)}`);
    } else {
        // 핀치 제스처 없음
        gestureElement.textContent = '없음';
        gestureElement.classList.remove('pinch');
    }

    // 거리 정보를 콘솔에 표시 (디버깅용)
    // console.log(`엄지-검지 거리: ${distance.toFixed(3)}`);
}

// ===========================================
// 이벤트 리스너 등록
// ===========================================

// 웹캠 버튼 클릭 이벤트
enableWebcamButton.addEventListener('click', enableWebcam);

// 페이지를 벗어날 때 웹캠 정리
window.addEventListener('beforeunload', () => {
    if (webcamRunning && videoElement.srcObject) {
        videoElement.srcObject.getTracks().forEach(track => track.stop());
    }
});

// 키보드 단축키 (스페이스바로 웹캠 토글)
document.addEventListener('keydown', (event) => {
    if (event.code === 'Space' && !event.target.matches('input, textarea')) {
        event.preventDefault();
        enableWebcam();
    }
});

// ===========================================
// 초기화 완료 메시지
// ===========================================
console.log('핸드 제스처 인식 프로그램이 로드되었습니다.');
console.log('사용 방법:');
console.log('1. "웹캠 시작" 버튼을 클릭하세요');
console.log('2. 카메라 권한을 허용하세요');
console.log('3. 손을 카메라에 보여주세요');
console.log('4. 엄지와 검지를 가까이 모으면 핀치 제스처가 감지됩니다');
console.log('5. 스페이스바를 눌러서도 웹캠을 시작/중지할 수 있습니다');