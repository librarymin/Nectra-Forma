# GitHub 공개 방법

이 폴더는 MIT 라이선스를 적용한 v0.21.0 Public Preview 공개용 소스입니다.
GitHub CLI(gh) 및 Git이 설치된 Windows PC에서 실행합니다.

1. 전체 ZIP을 내려받고 압축 해제합니다.
2. 압축을 푼 폴더에서 PowerShell을 엽니다.
3. GitHub에 로그인합니다. 브라우저 로그인에 사용할 계정이 librarymin인지 확인하세요.

```powershell
gh auth login
gh auth status
gh api user --jq .login
```

4. 아직 같은 이름의 저장소가 없는 경우, 다음 명령으로 새 공개 저장소를 만듭니다.
   이미 저장소가 있다면 중단하고 기존 저장소를 확인하세요.

```powershell
git init -b main
git add .
git commit -m "Initial public preview v0.21.0"
gh repo create librarymin/Nectra-Forma --public --source=. --remote=origin --push --description "Music-driven generative visual art studio"
```

Git author identity가 설정되지 않았다면 본인 GitHub 사용자명과 프로필에 표시할 이메일을
git config user.name / git config user.email로 설정한 뒤 커밋하세요. 이메일 공개가
원치 않을 경우 GitHub에서 제공하는 noreply 이메일을 이용하세요.

5. 첫 커밋 푸시가 완료된 후 릴리스 ZIP(원본 다운로드 파일)을 같은 폴더의 상위 경로에
   두고 다음 명령을 실행합니다.

```powershell
gh release create v0.21.0 "../Nectra-Forma-v0.21.0-Public-Preview.zip" --title "v0.21.0 - Studio Lighting" --notes-file docs/GITHUB-RELEASE.md --prerelease --target main
```

6. GitHub Actions 결과와 공개 README, License, Releases 페이지를 확인하세요.
   현재 로컬 Linux 테스트는 15/15 통과했으나 원격 CI 및 Windows 실기 검증은 아직
   진행되지 않았습니다.

권장 Topics: generative-art, audio-visualizer, creative-coding, webgl2,
motion-graphics, music-visualization, audio-reactive, javascript.
