# Build Instructions - Local Development

## ✅ Completed Setup

### Frontend (React)
- ✅ Dependencies installed (`npm install` completed)
- ✅ hls.js library added for HLS video streaming
- ✅ Tailwind CSS configured
- ✅ VideoPlayer component fixed with proper HLS import
- ✅ Development server starting on **http://localhost:3000**

### Project Structure
- ✅ Go Lambda backend created with concurrent implementation
- ✅ React frontend refactored with modern components
- ✅ AWS SAM template for infrastructure
- ✅ Makefile for Lambda builds
- ✅ Professional README.md

---

## 🚀 Current Status

### Frontend - READY TO RUN

The React development server should be starting. Open your browser to:
- **http://localhost:3000**

If it's not running, start it manually:
```powershell
cd frontend
npm start
```

**Note:** The frontend is configured to use the existing API endpoint:
- `https://kcynhi0fr1.execute-api.us-east-2.amazonaws.com/new`

This allows you to test immediately without deploying Lambda functions.

---

## ⏳ To Build Go Backend (Optional for local testing)

### 1. Install Go

**Windows (Chocolatey):**
```powershell
choco install golang
```

**Or download from:**
https://golang.org/dl/

After installation, verify:
```powershell
go version
```

### 2. Build Lambda Function

```powershell
cd backend\lambda-service

# Install Go dependencies
go mod download
go mod tidy

# Build Lambda binary
make build
# Or manually:
# $env:GOOS="linux"; $env:GOARCH="amd64"; go build -o bootstrap main.go

# Package for deployment
make package
```

This creates `lambda-handler.zip` ready for AWS Lambda deployment.

---

## 🧪 Local Testing Options

### Option 1: Use Existing API (Current Setup)
- ✅ Frontend connects to deployed API
- ✅ No Lambda build needed
- ✅ Test immediately

### Option 2: Local Lambda Testing (Requires Go + SAM CLI)

**Install AWS SAM CLI:**
- https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html

**Run locally:**
```powershell
# Build SAM app
sam build

# Start local API (port 3001)
sam local start-api --port 3001

# Update frontend .env:
# REACT_APP_API_ENDPOINT=http://localhost:3001
```

---

## 📋 Quick Checklist

- [x] Frontend dependencies installed
- [x] React dev server starting
- [ ] Go installed (optional for Lambda build)
- [ ] Lambda binary built (optional)
- [ ] AWS SAM CLI installed (optional for local testing)

---

## 🔗 Access Points

| Component | URL | Status |
|-----------|-----|--------|
| Frontend | http://localhost:3000 | ✅ Starting |
| API (Existing) | https://kcynhi0fr1.execute-api.us-east-2.amazonaws.com/new | ✅ Available |
| CloudFront | https://d2ufs6yhgycudn.cloudfront.net | ✅ Available |

---

## 💡 Next Actions

1. **Wait for React server to start** (check terminal output)
2. **Open browser** to http://localhost:3000
3. **Test video upload/playback** using existing API
4. **Optional:** Install Go to build Lambda locally
5. **Optional:** Deploy to AWS using `sam deploy`

---

## 🐛 Troubleshooting

**Port 3000 in use?**
```powershell
# Find and kill process
Get-Process -Name node | Stop-Process -Force
```

**Build errors?**
- Check Node.js version: `node --version` (need 18+)
- Clear cache: `npm cache clean --force`
- Reinstall: `cd frontend && rm -rf node_modules && npm install`

**Go build issues?**
- Ensure Go 1.21+ installed
- Check PATH includes Go bin directory
- Use WSL or Git Bash for better compatibility

