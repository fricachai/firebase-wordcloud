# Firebase 文字雲

使用 Firebase Authentication 匿名登入與 Cloud Firestore 即時同步的文字雲網頁。

## 本機執行

```powershell
python -m http.server 8000 -d public
```

開啟：

```text
http://localhost:8000/
```

## 部署

```powershell
npx -y firebase-tools@latest deploy
```
