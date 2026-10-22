# AI UNIVERSE

인간 CEO와 6명의 AI 임원이 협업하는 기업 운영 플랫폼입니다.

- **공개 데모:** https://leejinho970715-star.github.io/AI_universe/
- **실제 운영용 앱:** [`ai-universe/`](ai-universe/README.md)
- **배포 방식과 제한:** [배포 안내](ai-universe/docs/deployment.md)

GitHub Pages는 공개된 정적 체험판입니다. 임원 프로필, 예시 대화, 결의안 승인과 업무 검토를 브라우저에서 체험하며, 체험 데이터는 해당 브라우저에만 저장됩니다. 로그인 보안, 실제 AI 호출, 외부 서비스, DB, worker는 Pages에서 실행되지 않습니다. 실제 앱은 별도의 Node.js 서버에서 실행합니다.

```bash
cd ai-universe
npm ci
npm run setup
npm run dev
# 별도 터미널
npm run worker
```

공개 데모 빌드: `cd ai-universe && npm run build:pages`. main 푸시 시 GitHub Actions에서 검증 후 Pages에 자동 배포합니다.
