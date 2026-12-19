# Nectra Forma Studio 0.21
음악 분석 및 제너레이티브 시각예술 편집기. Windows 우선 개발 중인 독립 프로젝트입니다. 기존 Oto의 코드나 인터페이스, 그래픽을 복제하지 않았습니다.

## 실행
- 전체 ZIP 압축 해제 → Start-Windows.bat. Desktop/NectraForma.exe가 없으면 기본 브라우저로 엽니다(Edge/Chrome 권장).
- 데모 음원 또는 원하는 음원을 열고 분석을 기다린 뒤 재생합니다.
- 왼쪽에서 Motion/Artwork를 선택합니다. 선택한 프리셋은 현재 선택된 레이어에 적용됩니다.
- Layers의 추가 또는 복제로 최대 8개의 레이어를 만들고, 레이어 선택 후 위치, 크기, 회전, 불투명도 및 혼합 모드를 조절합니다. 목록 상단이 맨 앞 레이어입니다.
- 화면 중앙 템플릿 메뉴에서 Single / Square cover / A3 art poster / Dual visual / Vertical reel을 선택할 수 있습니다. 템플릿 변경은 기존 레이어 구성을 교체합니다. 필요한 경우 먼저 프로젝트를 저장해주세요.
- 우측 Appearance에서 팔레트, 제목, 부제목, 글자 크기, 타이포그래피 및 테두리를 조절합니다.
- 프로젝트 저장은 .forma JSON 파일입니다. 원본 오디오를 포함하지 않으므로 다시 열 때 음원을 별도로 불러오세요.
- PNG, PDF 또는 WebM으로 내보내세요. PDF는 이미지 기반 단면 포스터이며, 긴 변 420mm, A-series 화면비에서는 A3에 근접한 크기입니다. 고품질 인쇄는 4K 또는 8K 선택을 권장합니다.

## Windows 앱 (선택 사항)
기존 UI를 담는 WPF + WebView2 데스크톱 호스트 소스를 포함했습니다. .NET 8 SDK와 Microsoft Edge WebView2 Runtime이 설치된 Windows에서 Build-Windows-App.bat 실행. 최초 NuGet 복원은 인터넷이 필요합니다. 빌드되면 Desktop/NectraForma.exe를 실행할 수 있습니다. 실행 파일은 이번 배포에 포함하지 않습니다. 현재 실행 환경에는 .NET SDK/Windows가 없어 빌드하지 못했습니다. 브라우저 실행은 별도 설치가 필요하지 않습니다.

## 기능
- 60개 시각화: Motion 30, Artwork 30. Visual-Library.jpg 참조.
- 여러 레이어의 Canvas 2D 합성, Normal/Multiply/Screen/Overlay/Add 혼합.
- 실험적 WebGL2 미리보기 합성 옵션(Normal 모드 전용). 개별 프리셋은 여전히 Canvas 2D로 그립니다. 지원되지 않거나 다른 혼합 모드가 포함되면 Canvas 2D로 대체합니다. 출력 파일은 일관성을 위해 Canvas 2D 사용.
- 7종 UI 테마와 15종 기본 아트워크 팔레트 및 사용자 편집 색상, 별도 로컬 설정 기억(브라우저 정책에 따름).
- FFT 전체 트랙 분석, 48개 로그 주파수 밴드, RMS, 피크, 템포 및 조성 추정.
- PNG(긴 변 최대 7680px, 알파 옵션), 비디오 WebM(최대 3840px, 30fps 요청, 오디오 포함, 실시간 녹화), 이미지 기반 PDF.
- 비율: 16:9, 9:16, 1:1, 4:5, 3:4, A-series 가로/세로.
- 원본 음원/프로젝트 데이터는 외부 서버에 업로드되지 않습니다.
- Samples 폴더: 합성 테스트 음원 기반의 인쇄/합성 샘플(원본 음악이나 UI 캡처가 아님).

## 검증
- JS 문법 검사, 60개 렌더링의 서로 다른 PNG 결과, 15개 팔레트, FFT, 5개 레이아웃, 레이어 복제/순서, 프로젝트 복원/잘못된 입력 차단, PDF 직렬화 테스트를 완료했습니다.
- PDF는 pdfinfo에서 1페이지 PDF 1.4, A3로 확인했습니다.
- 테스트 실행: npm install --no-save @napi-rs/canvas 후 node tests/core.cjs. 일반 실행에는 설치 불필요.
- 실제 브라우저/Windows WPF 빌드, WebGL2 실행, MediaRecorder 녹화 및 8K 실기 성능은 현재 환경에서 미검증입니다. PDF는 벡터 PDF가 아니라 JPEG가 포함된 래스터 PDF입니다.
- 실시간 녹화는 프레임 손실 가능성이 있고 재생 시간만큼 기다려야 합니다. 녹화 중 모니터 음소거, 녹음에는 오디오가 들어갑니다.
- 템포·키는 추정치이며 RMS는 LUFS가 아닙니다. 매우 긴 곡은 분석 시간과 메모리가 증가합니다.
- 완전 네이티브 GPU 렌더링 엔진과 직접 WASAPI 루프백은 향후 구현 예정입니다. v0.5는 로컬 FFmpeg와 브라우저 공유 오디오를 지원합니다.


## v0.4 · Music Intelligence

### MIDI / Nectra Score 연동
1. 원본 음원을 먼저 엽니다.
2. Nectra Score 또는 다른 DAW에서 내보낸 Standard MIDI .mid/.midi 파일을 **MIDI 열기**로 불러옵니다.
3. Piano Roll, Falling Notes, Note Orbit, Pitch Trail, Score Tapestry 등 MIDI 기반 프리셋을 선택합니다.
4. 채널 선택과 오프셋(초)으로 음원 동기화를 조절합니다. 양의 오프셋은 MIDI가 늦게 표시되도록 합니다.
- MIDI format 0/1, PPQN, 템포 변화, 노트 on/off, running status, 채널, velocity, sustain pedal 이벤트를 파싱합니다. SMPTE 방식과 format 2는 미지원.
- MIDI 단독 재생은 v0.4.1부터 내장 간이 합성기로 지원합니다. 자동 채보는 지원하지 않습니다. 피아노 키는 시각화 범위 C2~B6의 5옥타브이며, 파일의 음정은 변환하지 않습니다.
- 내장 데모는 3개 합성 스텀 및 MIDI 시각화를 함께 생성합니다. Samples/Signal-Bloom-demo.mid는 별도 샘플입니다.
- 프로젝트에는 MIDI·스텀의 원본 데이터가 포함되지 않습니다. 다시 열 때 원곡 → MIDI/스텀 → 프로젝트 순서로 복원하세요.

### 스텀 반응
- 같은 원곡에서 분리한 vocals.wav, drums.wav, bass.wav, other.wav 등 해당 이름이 포함된 파일을 Music sources → 스텀 열기에서 동시에 선택합니다.
- 각 레이어의 반응 음원에서 Master mix / Vocals / Drums / Bass / Other를 선택합니다. 등록하지 않은 스텀은 무음 데이터로 처리합니다. 스텀 미리보기에는 Stem Meters, Stem Atlas를 사용합니다.
- 원곡 길이와 0.5초 이상 차이 나는 스텀은 제외합니다. 시작 시간과 지연은 사용자가 미리 맞춰야 합니다.
- 스텀은 분석/비주얼용이고 재생 및 WebM 내보내기에는 선택한 원본 오디오 또는 MIDI 합성음이 사용됩니다.

### 선택 사항: 실제 AI 스텀 분리
- Python 3.11이 설치된 Windows에서 Setup-AI-Windows.bat을 실행하면 전용 가상환경에 Demucs 4.0.1 및 PyTorch 2.5.1 CUDA 12.4 패키지를 설치합니다. 사용자 PC의 RTX 4070 Ti Super를 활용하는 목표 구성입니다. 초기 설치/모델 다운로드에는 인터넷 및 수 GB 디스크가 필요합니다.
- Separate-Stems.bat 위에 원본 WAV/MP3 파일을 드래그합니다. 모델은 htdemucs이며 CUDA가 사용 가능하면 GPU, 아니면 CPU를 선택합니다. FFmpeg가 필요한 포맷은 PATH에 FFmpeg를 설치해야 할 수 있습니다.
- 분리가 끝나면 Stems/htdemucs/곡 이름/의 4개 WAV를 Forma에서 불러옵니다.
- 명령형 인터페이스: AI/.venv/Scripts/python.exe AI/separate.py "음원경로.wav" --device cuda --output Stems. --device cpu 및 --dry-run도 지원합니다.
- 참조: https://github.com/facebookresearch/demucs 및 https://pytorch.org/get-started/previous-versions/
- 이번 실행 환경에 torch/Demucs 및 모델이 없으므로 실제 분리 작업/품질/CUDA 호환성은 검증하지 않았습니다. 호출 명령의 dry-run만 확인했습니다. 앱에서 분리를 직접 시작하는 완전 통합 형태는 아닙니다.

### 자동 장면 전환
분석된 RMS 변화와 onset을 기준으로 목표 길이(4/8/16초) 주변에서 전환 시점을 검색합니다. Auto scenes를 체크하면 첫 구간은 원래 레이어 프리셋을 유지하고 그 이후 각 레이어 유형의 기본 시각화 목록을 순환합니다. 하드 컷 방식으로 전환되며 곡의 구조/후렴을 학습하는 AI는 아닙니다.
Structure Map을 선택하면 검출 구간과 에너지 분포를 볼 수 있습니다.

### v0.4 추가 검증
- MIDI running status 및 템포 변화, 손상된 MIDI 거부, 샘플 MIDI 110 음표, 채널별 노트 조회, 누락 스텀의 무음 처리, 자동 장면 전환, 60종 고유 렌더링, v0.2~0.3 편집/출력 회귀 테스트.
- 브라우저 MIDI 파일 선택, WebView2/MediaRecorder 및 GPU 데스크톱 실기 검증은 하지 못했습니다.

## v0.4.1 · 사용성 수정
- Source → 삭제: 원본 오디오와 원본에 종속된 스텀 데이터만 제거합니다. MIDI는 유지하며, 남아 있는 MIDI가 있으면 합성 재생으로 전환합니다. 파일 자체를 디스크에서 지우지 않습니다.
- Music sources → MIDI 열기: 원본 없이 MIDI만 열면 내부 합성기를 사용해 PCM 버퍼를 만들고, 재생 버튼 및 타임라인이 활성화됩니다. 원본과 MIDI를 둘 다 불러오면 재생 음원에서 선택할 수 있습니다. MIDI 삭제 시 원본이 남아 있으면 원본으로 전환합니다.
- MIDI 합성기는 22.05kHz 모노 기반의 간이 additive synth입니다. 멜로디와 드럼 채널을 간단하게 합성하며, GM 사운드폰트/실제 악기 음원을 재현하는 엔진은 아닙니다. MIDI 채널 필터는 그래픽 표시용이고 합성음은 전체 채널입니다. MIDI 오프셋은 원본 재생과 동기화할 때만 사용합니다. 합성은 곡 길이 20분 및 총 연산량 한도가 적용됩니다.
- Motion은 재생 위치에 따라 움직이는 영상용 그래픽입니다. Artwork는 곡 전체 데이터를 한 번에 나타내는 정적 포스터/앨범 커버용 시각화입니다. 두 유형 모두 PNG/PDF 및 영상 합성에서 사용할 수 있습니다.
- Appearance → 출력물에 표시할 정보: 제목, 부제목, Tempo, Key, 재생 길이의 각 체크박스를 끄면 출력물의 해당 텍스트가 사라집니다. 분석 자체는 계속 수행되고 우측 분석 패널에 남습니다. 전부 해제하면 아트워크에 텍스트가 표시되지 않습니다(사용자가 선택한 계측 프리셋 내부의 자체 라벨 제외).
- .forma 프로젝트 형식 v3에 각 메타데이터 표시 설정을 저장합니다. v1/v2는 읽을 수 있습니다.
- 검증: 60개 렌더링 및 기존 회귀 테스트, MIDI 단독 PCM 버퍼 생성, 재생/일시정지 모의 오디오 컨텍스트, 원본/MIDI 전환 및 삭제, 메타데이터 표시별 저장·복원 통과. 실제 Windows 브라우저 출력 소리와 WebM 통합 녹화는 미검증입니다.


## v0.5 · Production
### 실행 (중요)
- Start-Windows.bat: 기존 오프라인 UI를 바로 실행. WebM / PNG / PDF 및 MIDI 등 기존 기능은 이용 가능합니다.
- **Start-Local-Studio.bat**: Python 3가 설치된 Windows에서 실행. 브라우저가 127.0.0.1의 로컬 앱을 열며, FFmpeg 및 AI 분리를 UI에서 사용할 수 있습니다. 별도의 클라우드 서버를 사용하지 않습니다. 작업이 끝날 때까지 검은 콘솔 창을 닫지 마세요.
- MP4 출력: FFmpeg를 PATH에 설치하거나 프로젝트의 Tools/ffmpeg.exe에 놓으세요. FFmpeg 실행 파일은 포함하지 않습니다.
- AI 분리: 기존 Setup-AI-Windows.bat을 먼저 실행해 Demucs 환경을 설치합니다. 이후 Local Studio에서 실제 원본 음원 파일을 열고 **AI 스텀 분리**를 누르면 로컬 Demucs의 결과를 가져오고 분석합니다. 모델 최초 다운로드는 인터넷이 필요합니다.
- 로컬 서버는 루프백에만 바인딩하며 토큰 기반 작업 요청, 허용된 입력 포맷 및 제한 크기를 검사합니다. 한 번에 한 작업을 처리하고 임시 결과는 다운로드 후 정리합니다. 브라우저를 닫아도 콘솔은 유지됩니다. 서버를 종료할 때 Ctrl+C를 누르세요.

### 재생 시간 / 장면 전환
- Appearance → 현재 / 전체 시간 체크 시 01:30 / 03:30 형태로 표시합니다. 재생 또는 탐색 중에는 실제 타임라인을 사용하고, 영상 녹화 프레임과 PNG/PDF 출력에도 해당 시점의 시간을 포함합니다. 정적 Artwork는 시간 글자가 바뀔 때만 갱신합니다(자동 장면 모드 제외).
- Auto scenes → 장면 전환 효과에서 Cut 또는 0.35/0.75/1.5초 크로스페이드를 선택합니다. 레이어별 이전/다음 프리셋 불투명도에 smoothstep 가중치를 적용합니다. 믹스 모드와 그래픽 겹침에 따라 보이는 밝기는 달라질 수 있습니다.
- 프로젝트 파일 v4에 전환 시간을 저장합니다. 이전 v1~v3 파일을 읽을 수 있습니다.

### 영상 출력
- WebM: 화면과 오디오를 실시간 녹화.
- MP4 H.264 / HEVC / AV1: 먼저 WebM을 녹화한 후 로컬 FFmpeg로 변환합니다. 24/30/60 fps를 선택할 수 있으며 실제 녹화 프레임은 PC 성능에 따라 누락될 수 있습니다. 변환에서 출력 fps를 맞추지만 새 움직임을 보간하지 않습니다.
- Encoder Auto는 먼저 각 코덱의 NVENC를 시도하고 실패하면 CPU(libx264, libx265, libsvtav1)로 재시도합니다. NVENC/CPU 강제 선택도 가능합니다. 실패하면 원래 WebM을 저장합니다. 이 환경에는 NVIDIA GPU가 없으므로 CPU 변환 및 NVENC 실패 후 fallback만 검증했습니다.
- MP4 변환은 오디오 AAC, yuv420p의 일반 재생 호환성 목표이며 무손실/투명 MP4는 지원하지 않습니다.

### 시스템 오디오 (실험적)
- Local Studio를 Chrome 또는 Edge로 열어 시스템 오디오를 누르고, 브라우저 공유 창에서 시스템 오디오를 포함한 화면/탭 공유를 선택합니다. 화면 자체는 저장하거나 시각화에 사용하지 않으며 오디오 트랙만 분석합니다. 중지를 누르면 공유 트랙을 해제합니다.
- 선택한 공유 대상 및 브라우저 지원 여부에 따라 오디오 트랙이 제공되지 않을 수 있습니다. 직접 WASAPI 네이티브 루프백은 아직 구현하지 않았습니다.
- 실시간 주파수, RMS, 피크, 라이브 시간 및 Motion 미리보기만 지원하며 LIVE 영상 녹화는 아직 비활성입니다. 라이브 위상은 모노 분석입니다. 저장한 원곡과 MIDI의 재생은 공유 종료 후 다시 가능합니다.

### v0.5 검증 및 샘플
- 60개 고유 이미지 렌더링, 시간 01:30 / 03:30 → 01:31 / 03:30, 전환 가중치, v0.4.1 회귀 테스트를 완료했습니다.
- tests/local_helper.py로 실제 loopback HTTP API를 사용해 H.264(libx264, NVENC 자동 실패 fallback), HEVC(libx265), AV1(libsvtav1) MP4를 만들고 FFprobe에서 영상 및 AAC 스트림을 확인했습니다.
- Samples/Clock-Crossfade-Sample.mp4: 6초 960×540 24fps, 실제 렌더 엔진 프레임 및 합성 원본 오디오의 H.264/AAC 샘플입니다. 브라우저 MediaRecorder 녹화가 아니라 테스트 코드로 프레임을 생성하여 FFmpeg로 인코딩했습니다.
- Windows 실제 오디오 공유, 브라우저 MediaRecorder, WPF 빌드, AI 모델 추론 및 NVENC 성공 경로는 실기 검증이 필요합니다.

## v0.6 · Expressive
- 60종 프리셋 개수는 그대로 유지합니다. Expressive 엔진에서 Particle Drift, Harmonic Ribbons, Petal Bloom, Aurora Curtain, Prism Array, Ink Topography, Petri Atlas, Time Rosette, Groove Fossil, Topo Lines를 다시 디자인했습니다. 나머지 50종은 기존 방식으로 그립니다.
- Graphic engine: 레이어별 Classic/Expressive, 선 두께, 흐름 속도, 텍스처, seed 조절. 설정에 따라 일부 파라미터만 적용되는 프리셋이 있습니다. Seed는 해당 프리셋에서 난수/형상 변형을 제어합니다. 프로젝트 v5에 저장되며 v1~v4는 Classic으로 복원합니다.
- Artwork 진행률에 따라 드러내기: 전체 곡 데이터를 그림으로 만든 다음 재생 위치에 비례하여 왼쪽에서 오른쪽으로 표시합니다. 정지/탐색/재생 및 이미지 출력에도 동일한 시점을 적용합니다. 이것은 전체 Artwork의 시간 기반 마스크로, 실제 입력 데이터가 그리는 순서는 프리셋마다 다를 수 있습니다. 완성된 그림을 내보내려면 체크를 해제하거나 곡 끝으로 탐색하세요.
- 오프라인 MP4 렌더: Start-Local-Studio.bat로 실행하고 FFmpeg를 설치하세요. 원하는 음원을 열고 Export에서 해상도(최대 긴 변 3840), 길이(현재 위치부터 최대 20분), fps(24/30/60), 코덱/인코더를 선택한 뒤 **오프라인 MP4 렌더**를 누릅니다. WebM 선택 시 이 버튼은 H.264 MP4로 출력합니다. 기존 영상 녹화 버튼은 실시간 방식 그대로입니다.
- 오프라인 방식은 음원을 실제로 재생하지 않고 각 프레임의 정확한 타임스탬프에서 Canvas 2D 장면을 그려 PNG로 로컬 서버에 전달한 후 WAV와 결합합니다. 따라서 재생 속도나 화면 프레임 손실에 종속되지 않지만, 렌더 시간이 곡 길이보다 길어질 수 있습니다. 프레임 임시 파일 최대 16 GiB, 디스크 여유공간 256 MiB 조건이 적용됩니다. 4K/60fps의 긴 곡은 이 제한에 걸릴 수 있으니 짧은 구간부터 시작하세요. 프레임 생성 중 취소 가능, 인코딩 중에는 취소 버튼이 비활성화됩니다.
- 0.6 그래픽은 Canvas 2D 절차적 렌더링이며 GPU 가속 셰이더나 물리적 유체 시뮬레이션은 아닙니다. 실제 Windows 브라우저 4K60 출력 성능, WebView2 실행, NVENC 성공은 검증하지 않았습니다.
- tests/offline_helper.py (Pillow, FFmpeg, FFprobe 필요): 로컬 HTTP를 통해 PNG 24프레임, 고정 24fps/H.264+AAC, 잘못된 프레임 순서 및 미완성 작업 취소를 확인합니다.
- Samples/Expressive-Gallery.jpg와 갱신된 Visual-Library.jpg: 테스트 렌더러에서 실제 생성한 프리셋 이미지입니다. Samples/Expressive-Sample.mp4: 960×540 24fps, 6초, Particle Drift/Ink Topography 및 Petal Bloom/Time Rosette 조합의 예시입니다. 합성 데모 음원과 테스트 코드로 직접 계산한 프레임을 FFmpeg로 인코딩했습니다.

## v0.7 · Shader & Animation
- **63종 프리셋** (Motion 33, Artwork 30). 이전 60종과 0.6 Expressive/Classic 모두 유지하고, Liquid Chroma / SDF Sculpture / Nebula Field를 Motion에 추가했습니다.
- Liquid Chroma: 도메인 왜곡과 다중 스케일 절차적 노이즈로 오디오에 반응하는 흐름/등고선 표현. 실제 유체 물리 시뮬레이션은 아닙니다.
- SDF Sculpture: GPU 픽셀 셰이더에서 3D signed-distance field를 raymarching하여 변형되는 조형물을 계산합니다. 3D 메시 편집기나 모델 임포트 기능은 아닙니다.
- Nebula Field: 절차적 소용돌이, 안개와 점 입자. 입력 음원 레이어의 bass/mid/high 및 에너지에 따라 변화합니다. 실제 물리 입자 역학이나 상태 누적 방식은 아닙니다.
- 새 3종은 WebGL2/GLSL ES 3.0 우선, GPU 셰이더가 지원되지 않으면 다른 모양의 Canvas 2D 대체 렌더링을 사용합니다. Graphic engine에 사용 중인 백엔드를 표시합니다. 기존 미리보기 WebGL 합성 체크는 별개입니다. 최대 셰이더 렌더 해상도 긴 변 3840px 또는 GPU가 허용하는 최대 크기 중 작은 값이며 큰 출력은 업스케일됩니다. 일반 출력 해상도/코덱은 기존과 동일합니다.
- **Keyframes**: 레이어당 최대 32개. 음원 열기 → 탐색 바에서 첫 시점으로 이동 → 위치/크기/불투명도/회전을 설정 → 현재 포즈를 저장. 두 번째 시점에서 새 포즈를 조절한 뒤 다시 저장하면 두 포즈 사이를 Linear 또는 Smooth로 보간합니다. 기존 키프레임 이후에는 기본 변형 슬라이더를 수정하고 반드시 현재 포즈를 다시 저장해야 보간에 반영됩니다. 키프레임 클릭으로 저장된 포즈 및 시간으로 이동, ×로 개별 삭제, 전체 삭제로 기본 변형을 사용합니다. 첫/마지막 키프레임 외부는 끝 포즈를 유지합니다. 시간은 곡 기준 절대 초이며 다른 곡을 불러와도 자동 스케일되지 않습니다. 실시간 라이브 모드에서는 키프레임 추가를 지원하지 않습니다.
- **Post effects**: Soft glow(부드러운 블러 합성), Motion echo(최대 3개의 이전 시점 레이어 렌더), Wave distortion(가로 방향 파형 왜곡), Film grain(고정 시드 미세 입자). 텍스트 정보는 효과 뒤에 그려지므로 읽기 쉽게 유지됩니다. 시간 기반 echo/warp는 재생/탐색 순서에 독립적이며 PNG/PDF 및 오프라인 영상에서도 사용됩니다. Echo는 여러 번의 추가 렌더링이 필요하여 고해상도 출력 속도를 낮출 수 있습니다.
- 프로젝트 형식 v6. v1–v5 읽기 호환, 새 효과와 키프레임은 초기값으로 설정됩니다. 원본 음원은 별도로 다시 열어야 합니다.
- 테스트: 기존 Node Canvas 회귀 테스트(63종 포함), 키프레임 보간과 독립 레이어 복제, 효과 결정성, v6 저장/복원 및 v5 마이그레이션. tests/shader_egl.py는 Linux EGL/GLES의 Mesa llvmpipe 소프트웨어 렌더러에서 실제 GLSL을 컴파일하고 셰이더 3종의 픽셀 결과를 확인합니다. 테스트 샘플은 Samples/Shader-Gallery.jpg 및 Samples/Shader-Sample.mp4(640×360, 24fps, 144프레임, 6초, 합성 사인파/펄스에 맞춰 조절된 셰이더 파라미터, AAC)입니다. 샘플 생성은 브라우저가 아니라 실제 GLES 셰이더 실행 및 FFmpeg 인코딩입니다.
- 현재 환경의 Chromium 실행 바이너리가 없어 브라우저 UI 실기, Windows WebView2, 실제 RTX GPU 성능 및 4K60 렌더 시간은 미검증입니다. 실제 GLSL 실행 및 CPU 후처리 검증과 구분합니다.
- 바로 테스트할 수 있는 예제 프로젝트: 데모 음원 불러오기 → Samples/Glass-Current.forma 불러오기 → 재생. 20초의 레이어별 키프레임 및 새 셰이더/효과 구성을 제공합니다.

## v0.8 · Studio Edition
- 기존 제너레이티브 그래픽 제작 기능을 유지하며 Forma 고유의 화이트/파스텔 디자인을 편집기형 작업 공간으로 개편했습니다. 왼쪽 Visuals / Sources, 오른쪽 Layer / Style / Export 탭으로 긴 스크롤을 줄였습니다. 프리셋 검색, 상단 음원 열기/내보내기 바로가기, 집중 보기 및 모든 기존 색 테마를 유지합니다.
- 캔버스 아래 Timeline은 분석 RMS 에너지의 파형형 요약, 재생 헤드, 시간 눈금, 레이어별 키프레임 다이아몬드를 표시합니다. 파형/시간 구간을 클릭 또는 드래그하면 탐색하며 재생은 일시정지됩니다. 레이어 행 이름으로 선택, 저장된 마커 클릭으로 해당 키프레임 시간 및 포즈 복원, 이전/다음 키프레임과 현재 포즈 추가 버튼이 있습니다. 키프레임 시간 드래그 편집은 아직 미지원입니다.
- Audio response: Layer에서 Full / Low / Mid / High 반응 범위, 전체 민감도, 각 대역 게인, 0–500ms 평활화 선택. 오디오 출력 자체는 바뀌지 않습니다. 48개 분석 대역 중 16개씩 나눈 대략적 저·중·고역으로, 파형 PCM 직독 및 MIDI 노트 좌표 기반 프리셋 등은 일부/전체 영향이 없을 수 있습니다. 파일 분석/렌더에는 시간 기반 평활화, 라이브는 대역/게인만 적용합니다. 기본값은 0.7과 동일한 결과를 유지합니다.
- 새 GLSL 소재 Silk Current: 시간과 오디오에 반응하는 조명 및 실크처럼 움직이는 겹주름. 실제 천 물리나 유체 시뮬레이션이 아니라 절차적 셰이더입니다. WebGL2 미지원 시 Canvas 2D 대체 리본을 그립니다.
- 64개 프리셋(Motion 34 / Artwork 30). 프로젝트 형식 v7로 업데이트; 기존 v1–v6 프로젝트는 반응 기본값으로 마이그레이션합니다.
- Samples/Silk-Studies.forma: 데모 음원 → 프로젝트 불러오기 → 재생하면 Silk Current, Liquid Chroma, 반응 민감도와 키프레임 조합을 체험할 수 있습니다.
- Samples/Studio08-Shader-Sample.mp4: 640×360, 24fps, 8초, 192개 프레임. 실제 GLES 소프트웨어 렌더러에서 4종 셰이더를 시간 및 합성 오디오에 맞춰 렌더링하고 FFmpeg로 인코딩한 예시입니다. 브라우저 UI 녹화나 Windows 하드웨어 GPU 성능 테스트가 아닙니다.
- 검증: 64개 렌더 결과/FFT/MIDI/메타데이터/템플릿/키프레임/후처리 회귀 테스트, 대역 선택 및 반응 설정 저장·복제·마이그레이션, 실제 Canvas 타임라인 파형/시간 매핑/탐색 검증, OpenGL ES 3.2 llvmpipe에서 4종 GLSL 렌더 검증, FFmpeg 로컬 24프레임 테스트. 현재 실행 환경에 완전한 Chromium 바이너리 및 Windows가 없어 실제 브라우저 레이아웃, WebView2, RTX GPU 성능과 4K60은 실기 확인 필요합니다.

## v0.9 · Advanced Graphics / Stem Studio
- 파일명 제한을 없애 최대 32개 스텀 추가. 임의의 악기명, 중복 파일명(독립 ID), 길이 차이 허용. 원본 음원이 먼저 필요합니다. 짧은 스텀은 원곡 시간축에서 나머지를 무음 처리하고, 긴 스텀은 원곡 재생 범위 밖을 시각화하지 않습니다. 자동 템포/파형 매칭이나 타임 스트레칭은 아직 없습니다.
- Sources → 스텀 열기에서 파일을 선택한 후 이름 수정, ▶ 개별 미리 듣기, 청취 볼륨, Offset(양수=늦게/음수=앞으로), × 삭제. 개별 볼륨은 청취 전용이며 그래픽 강도와 최종 원곡 믹스를 바꾸지 않습니다. 전송/재생은 원곡 기준이고 스텀 오디션은 독립적으로 재생됩니다.
- 단일 파일 1 GiB 및 전체 스텀 디코딩 PCM 1 GiB 한도(분석 메모리 별도), 최대 32개. 90MB WAV는 파일 크기만으로 제외되지 않습니다. 브라우저 디코더가 포맷을 지원해야 하며 큰 파일은 메모리 사용량과 분석 시간이 증가합니다.
- 파일별 결과 목록 표시. 보컬·드럼·베이스·other 이름은 기존 자동 분리 결과 및 프리셋과 호환. 기타 이름은 파일명 기반 안정적 ID. 같은 이름의 여러 파일은 순서대로 독립 ID가 생성되므로 프로젝트 복원 시 동일 순서로 가져오세요.
- 프로젝트 v8: 스텀의 이름, 오프셋, 청취 볼륨 및 레이어 연결 ID 저장. 오디오 자체는 포함하지 않으므로 원본과 스텀을 다시 불러와야 합니다. v1–v7 호환.
- 타임라인의 키프레임 다이아몬드를 드래그하여 이동. 충돌하는 시간에는 이동하지 않습니다.
- 66종 프리셋(Motion 36 / Artwork 30). Prismatic Glass와 Particle Veil 추가. 6종 GLSL 셰이더, 미지원 환경의 Canvas 대체 렌더. 유리 굴절을 모사한 표현과 절차적 점 입자이며 실제 광학 광선 추적, 물리 유체/입자 시뮬레이션은 아닙니다.
- 검증: 66개 고유 PNG, 악기명 5개 및 중복 이름/길이 차이/실패 보고/오프셋/프로젝트 저장 회귀(테스트용 오디오 디코더 모의 사용), 6개 실제 GLES 셰이더 실행, FFmpeg 24프레임 누락 없는 출력. 실제 사용자의 90MB WAV, Windows 브라우저·RTX 하드웨어 및 4K60 성능은 실기 검증 필요.

## v0.10 · Studio Materials
- 70종 (Motion 40 / Artwork 30), 기존 66종 유지, 신규 4종: Opaline Pearl, Porcelain Chrysalis, Tidal Threads, Kinetic Stones.
- 기존 셰이더 6종 재설계: 부드러운 조명, 곡면/반사광, 유리 느낌, 실크, 유동적인 입자층. 총 10종 Studio 셰이더와 기존 6종 Legacy 셰이더.
- Orbit, Impulse, Ripple Echo, Depth Tunnel, Twin Helix, Frequency Lens, Halo Cascade, Waterline, Beacon, Spectral Lissajous의 2D 그래픽 개선. Classic 선택 시 이전 디자인 사용.
- Studio 셰이더는 분석 프레임 사이 선형 보간과 가중 평균을 이용해 음악 반응을 부드럽게 합니다. 파일 기반 소스에 적용, 라이브는 즉시 반응.
- Layer → Graphic engine에서 Studio / Expressive 또는 Classic / Legacy를 선택. WebGL2가 없는 환경에서는 Canvas 대체 그래픽으로 표현됩니다.
- 실제 물리 기반 굴절이나 유체/입자 시뮬레이션은 아니며, 절차적 재질과 거리장 레이마칭 기반입니다.
- Samples/Studio10-Sample.mp4: 실제 GLES 소프트웨어 렌더링, 640×360, 30fps, 20초. Windows GPU 및 4K 실성능은 별도 확인 필요.

## v0.11 · 새로운 Art Engine
- 기존 70종 보존, 6종 신규 생성기 (Aeolian Ink, Lacuna Wash, Foldlight, Murmur Field, Paper Architecture, Edition Score). Motion 45 / Artwork 31. 6개 아트 분류로 필터.
- 상단 템플릿에서 Azure Studies, Pigment Journal, Silver Current, Nocturne, Edition / No. 01, Porcelain Lines를 선택하면 비율, 팔레트, 레이어, 타이포그래피, 효과를 함께 적용합니다.
- Style의 Effect chain: Selected layer / Full composition 선택 후 효과 추가. 순서 변경(↑/↓), ON/OFF, 삭제(×), 강도와 주파수 반응 깊이 조절. 레이어 및 전체 화면 각각 최대 8개 패스.
- 12종의 Canvas 효과: Mirror, Repeat, Fluid warp, Twist, Spatial echo, Soft bloom, Soft focus, Chromatic split, Color wash, Fine grain, Halftone, Vignette. 기존 4종 후처리는 Legacy로 유지.
- 프로젝트 스키마 v9. v1~v8 파일은 새로운 효과 없는 상태로 복원. 신규 생성기와 후처리는 픽셀/벡터 기반 절차적 표현이며 실제 유체/물리 시뮬레이션 또는 GPU 후처리 체인은 아직 아님.
- Samples/ArtCollections에 6개 예시 프로젝트. 내장 데모나 자신의 음원 파일을 먼저 열고 예시 프로젝트를 불러오세요.

## v0.12 · Optical Engine
- WebGL2 후처리 체인: 입력 텍스처 1회 업로드, 2개의 프레임버퍼를 번갈아 사용한 순차 패스, 최종 Canvas로 출력. 전체 앱의 GPU 네이티브 렌더러는 아님.
- Effect renderer에서 Auto · WebGL2 GPU 또는 Canvas · compatibility를 선택. 미지원/실패 시 Canvas 자동 대체. 두 방식의 출력은 일부 다를 수 있습니다.
- 기존 12종에 Kaleidoscope, Lens curvature, Duotone, Print dither, Halation, Paper texture 추가: 총 18종.
- Optical Light, Fine Art Print, Dream Film, Prismatic Cut의 Apply는 현재 대상(선택 레이어/전체)의 체인을 교체합니다.
- 투명 레이어 알파 보존 및 불투명 전체 화면 경계 클램핑. 실제 색수차 채널 위치 분리, 다중 반경 밝기 기반 블룸, 연속 왜곡.
- 기존 v9 프로젝트 지원. Canvas compatibility로 기존 12종의 효과 구현을 그대로 사용. 새 효과를 포함한 프로젝트는 v0.12 이상에서 여세요.
- 실제 GLSL은 Mesa 소프트웨어 GLES에서 검증. Windows 브라우저/RTX의 성능 및 JS WebGL 통합 경로 실기기 테스트 필요.

## v0.13 · Organic Art Engine

- Mineral Current, Ink Diffusion, Cellular Garden, Dye Plume: 새로운 GLSL 재질 4종.
- Streamweave, Flux Flock: Canvas 기반 유기적 곡선/입자 흐름 2종. 총 82가지 그래픽(Motion 51, Artwork 31).
- Art collections에 Mineral Studies, Ink on Porcelain, Botanical Drift, Dye & Air 추가(총 10종).
- 기존 18종 효과 및 v9 프로젝트 유지. 새 그래픽을 포함한 프로젝트는 v0.13 이상에서 사용.
- 유체의 물리적 시뮬레이션이 아닌 절차적 흐름장과 안료 패턴 방식이며, GPU 입자 시뮬레이션은 아님.
- Samples/Organic-Sample.mp4는 실제 GLSL 렌더 4종(8초, 30fps), Samples/Organic-Gallery.jpg는 실제 셰이더 및 Canvas 출력. Windows/실제 GPU 성능은 별도 확인 필요.

## v0.14 · Material 3D 엔진
- Material 3D 카테고리에서 Aero Glass, Porcelain Bloom, Satin Loop, Opal Veil, Mercury Fold 선택. 레이아웃 메뉴에서 전용 작품 구성 5종 선택.
- 독립 SDF 레이마칭 방식. 새로운 조명·반사·내부 굴절 근사·흡수·Fresnel·톤 매핑·디더링·4샘플 AA 적용. 완전한 물리 기반 패스 트레이싱이나 HDR 출력은 아님. 배경 이미지의 실제 굴절은 지원하지 않음.
- Graphic engine의 미리보기 해상도 960/1440/1920 및 Material 3D 품질 선택. Auto는 긴 변 1800 이상에서 4샘플, Fine은 항상 4샘플. GPU 성능에 따라 속도 차이 발생.
- 이전 그래픽 82종 및 효과 18종 유지. WebGL2 미지원 시 Legacy 근사 그래픽으로 대체하며 상태에 표시.
- 1080p 24fps 5초 실제 GLSL 영상과 4K 4샘플 PNG를 포함. Mesa 소프트웨어 렌더러 테스트; 실제 Windows GPU 성능 검증은 필요.

## v0.15 · Choreography Engine

- Material 3D 레이어의 Graphic engine → Material motion에서 Drift, Elastic, Ripple, Cinematic, Legacy(v0.14) 선택. 변형 강도 0~150%, 관성 0~100%.
- FFT 주파수 대역, 음량, 스펙트럴 플럭스 타격음을 별도로 샘플링: 실제 3D 조형 비틀림, 팽창, 수축, 반사광 변화에 반영. 물리 시뮬레이션은 아님. 강도 0은 새 변형만 중단하며 기본 모션은 유지.
- 음원 탐색/오프라인 출력 시 같은 시점의 동일한 모션. 실시간 입력은 시간 기록된 최근 프레임을 사용하며 재현 보장 없음. 레이어별 주파수 반응 및 스텀 소스 설정 적용.
- 기존 v9 프로젝트 필드가 없으면 Legacy로 복원; 신규 프로젝트는 Drift가 기본. 기존 87종 그래픽, 18종 효과 유지.
- Samples/Motion-Sample.mp4는 자체 데모 음원 PCM의 실제 FFT 분석으로 모션을 계산한 1080p 24fps 영상(8초). Samples/Motion-Gallery.jpg는 동일 시점 4샘플 실제 셰이더 스틸. Windows 및 실제 GPU 성능은 아직 확인하지 못함.

## v0.16 · Advanced Composition Engine
- 레이어 탭에서 Radial(원형), Ring(고리), Linear(방향 페이드), Previous alpha(직전 가시 패스의 알파)를 선택합니다. 반전, 중심, 크기/경계, Feather, Linear 방향 편집. Previous alpha는 장면 공간에서 직전 가시 패스의 위치·크기·회전·불투명도를 사용하고 그림자는 제외합니다. 첫 레이어에서 일반 매트는 투명, 반전 매트는 유지됩니다. 자동 장면 크로스페이드 중에는 직전 페이드 패스가 매트가 될 수 있습니다.
- 13종 혼합 모드, 각 레이어 팔레트(Global 또는 15종), 부드러운 2D 그림자. 팔레트는 그래픽 색만 변경하며 배경 및 제목은 Global 유지.
- Previous alpha, 그림자, Normal 외의 혼합 모드는 Canvas 합성 경로 사용. 로컬 마스크는 Normal GPU 합성과도 함께 사용. 물리적 3D 깊이/그림자 시스템은 아닙니다.
- Composition 0.16 메뉴: Azure / Orbit(4:5), Lilac / Reverie(4:5), Mercury / Nocturne(9:16), Porcelain / Imprint(1:1). 총 19종 작품 프리셋. 기존 87 그래픽과 18 이펙트 유지.
- 기존 v9 프로젝트에는 신규 필드 기본값 적용. 신규 혼합 모드를 포함한 프로젝트는 v0.16 이상에서 사용.
- Samples/Composition-Gallery.jpg와 Composition-Sample.mp4는 원본 데모 PCM 분석과 실제 GLSL 셰이더를 사용한 JS Canvas 합성 결과. 영상 1080×1920, 24fps, 4초. Windows GPU/브라우저 성능 미검증.

## v0.17 · Art Editions
- 6종 작품 프리셋(총 25종): Blue Hour, Paper Moon, Mistral, Afterimage, Lumen, Daybreak.
- Edition / Cover / Reel 타이포그래피, 긴 제목 자동 줄바꿈 및 축소, 메타데이터 독립 표시.
- Solid / Soft mist / Halo / Paper wash 배경. 투명 배경은 그대로 지원.
- 기존 v9 프로젝트에 배경 정보가 없으면 Solid로 복원. 신규 배경 / 글꼴 배치는 v0.17 이상 권장.
- 좌측 Art Editions 갤러리에서 실제 출력 썸네일을 클릭해 적용. 예제 PNG 6개, 편집 가능한 .forma 6개, 1080×1920 24fps 4초 샘플 포함.

## v0.18 · High-Fidelity Rendering
- Export: Native / Studio(최대 1.5배) / Master(최대 2배). 장면 합성 후 고품질 축소, 텍스트는 최종 출력 해상도로 렌더링.
- SSAA 내부 해상도 1200만 픽셀·긴 변 6144 제한. 초과하는 기본 출력은 그대로 유지하며 8K PNG의 셰이더는 GPU/픽셀 한도에 따라 확대될 수 있음.
- Material Auto: 재생 1샘플, 정지 4샘플, Studio 4샘플, Master 8샘플. 수동 설정 우선. 실시간 녹화는 Native 및 최대 4샘플.
- Preview 30/60 FPS 목표, 부하에 따라 내부 합성 크기 55~100% 조정. 정지 시 원래 해상도 복원.
- 최고 품질 영상은 로컬 Studio의 오프라인 MP4 권장. 실제 FPS는 GPU 및 장면에 따라 달라짐.

## v0.19 · Professional Art Workspace
- Collections / Visuals / Sources 탭 분리. 25개 작품 검색(이름, 재질·계열, 비율)과 즐겨찾기 저장.
- 정지 후 Move / Scale / Rotate 선택 → 캔버스 드래그. Snap은 중심 또는 15도 회전 스냅, Center는 위치 초기화. 방향키 이동(Shift 큰 폭). 키프레임 레이어는 현재 시점에 포즈 저장(최대 32개).
- Guide는 3분할선, 5% 안전 여백 및 레이어 편집 영역을 표시하며 출력에는 포함하지 않음. 레이어 박스는 실제 윤곽이 아닌 전체 레이어 영역.
- Undo/Redo 40단계: 작품 편집 설정 대상. 텍스트 입력 중에는 기본 입력기 실행 취소 이용. 프로젝트를 열면 이력 초기화. 음원 파일/재생/내보내기 설정은 이력에 포함되지 않음.

## v0.20 · Public Preview 후보
- Start-Browser.bat: 브라우저 직접 실행. Start-Local-Studio.bat: Python 로컬 Studio, 기본 http://127.0.0.1:18765/. Check-Local-Studio.bat: FFmpeg/AI 환경/필수 파일 검사.
- 자동 복구: 변경된 작품 설정을 최대 8초 주기로 브라우저 저장소에 기록. 이전 임시 저장은 복원/삭제를 선택하기 전 덮어쓰지 않음. Export → Project recovery에서 수동 저장, 삭제, 켜기/끄기. 음원·MIDI 원본 파일은 포함되지 않음. 복구는 브라우저 및 URL별로 구분되며 저장소 삭제 시 사라질 수 있음. 반드시 .forma 파일도 저장.
- v1~v9 작품 설정 검증 및 v9 정규화. 이전 버전 기본값 복원, 알 수 없는 속성 제거, 스텀 오디오 버퍼 보호.
- Export → Diagnostics: WebGL2/오디오 API/로컬 헬퍼 상태 확인 및 이름·경로·토큰 없는 JSON 내보내기.
- 원본 소스 ZIP이며 Windows 실행 파일이 포함되지 않음. Windows에서 실제 UI·GPU 및 .NET 빌드 확인 후 공개 권장. v0.21.0 공개용 패키지에서 MIT 라이선스로 확정.


## v0.21 · Studio Lighting
- Material 3D 레이어별 라이팅: Classic(기존), Daylight(밝은 자연광), Pearl(부드러운 로즈·라일락), Noir(어두운 시네마틱).
- 3가지 신규 라이팅은 선형광 공간에서 면광원, 반사 스트립, 바닥 반사광 및 네거티브 필을 다르게 구성합니다. 형상과 음악 반응은 유지합니다.
- Studio light 배경, 4:5 작품 프리셋 4개 추가. 총 29개 컬렉션.
- 구버전 프로젝트는 Classic으로 복원. 신형 라이팅·배경은 v0.21에서 사용하세요. WebGL2 미지원 환경은 기존 대체 렌더러로 표시됩니다.
- Samples/Lighting-Works에 실제 렌더링 작품, 수정 가능한 프로젝트, 비교 이미지.
