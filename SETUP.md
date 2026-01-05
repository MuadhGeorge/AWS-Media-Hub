# Local Development Setup Guide

## 🚀 Quick Start

### Frontend (React) - Already Running! ✅

The frontend is starting on `http://localhost:3000`

1. **Dependencies installed** ✅
2. **Environment configuration needed:**
   - Copy `frontend/env.example` to `frontend/.env`
   - Update with your API endpoint (currently using existing endpoint)

### Backend (Go Lambda)

#### 1. Install Go

**Windows:**
```powershell
# Download from https://golang.org/dl/
# Or use Chocolatey:
choco install golang

# Verify installation:
go version
```

**macOS:**
```bash
brew install go
```

**Linux:**
```bash
sudo apt-get update
sudo apt-get install golang-go
```

#### 2. Build Lambda Function

```bash
cd backend/lambda-service

# Download dependencies
go mod download
go mod tidy

# Build for Lambda (Linux environment)
make build
# Or manually:
# GOOS=linux GOARCH=amd64 go build -o bootstrap main.go

# Package for deployment
make package
# Creates: lambda-handler.zip
```

#### 3. Test Locally with SAM CLI

**Install AWS SAM CLI:**
```powershell
# Windows - Download from:
# https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html

# Or use Chocolatey:
choco install aws-sam-cli
```

**Run Lambda locally:**
```bash
cd ../../  # Back to project root

# Build SAM application
sam build

# Start local API
sam local start-api

# Test endpoint
curl http://localhost:3000/list
```

---

## 📝 Environment Variables

### Frontend (.env)

Create `frontend/.env`:

```env
REACT_APP_API_ENDPOINT=https://kcynhi0fr1.execute-api.us-east-2.amazonaws.com/new
REACT_APP_CLOUDFRONT_DOMAIN=d2ufs6yhgycudn.cloudfront.net
REACT_APP_AWS_REGION=us-east-2
REACT_APP_S3_BUCKET=majdks-video-player-bucket
REACT_APP_ENABLE_ANALYTICS=true
REACT_APP_ENABLE_HLS=true
REACT_APP_DEBUG=true
```

### Lambda (Environment Variables)

Set in AWS Lambda console or `template.yaml`:

- `AWS_REGION`: us-east-2
- `S3_BUCKET_NAME`: Your S3 bucket name
- `CLOUDFRONT_DOMAIN`: Your CloudFront distribution domain
- `CLOUDFRONT_KEY_PAIR_ID`: (Optional) For signed URLs
- `CLOUDFRONT_PRIVATE_KEY`: (Optional) PEM-encoded private key

---

## 🔧 Available Commands

### Frontend

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm start          # Runs on http://localhost:3000

# Build for production
npm run build

# Run tests
npm test
```

### Backend

```bash
cd backend/lambda-service

# Make commands
make help          # Show all available commands
make deps          # Download Go dependencies
make build         # Build Lambda binary (Linux)
make build-arm64   # Build for ARM64 (Graviton2)
make package       # Create deployment zip
make clean         # Remove build artifacts
make test          # Run tests
```

### AWS SAM

```bash
# Validate template
sam validate

# Build
sam build

# Deploy
sam deploy --guided

# Local testing
sam local start-api
sam local invoke StreamHandlerFunction
```

---

## 🐛 Troubleshooting

### Frontend Issues

**Port 3000 already in use:**
```bash
# Kill process on port 3000 (Windows)
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Or use different port
set PORT=3001 && npm start
```

**Module not found errors:**
```bash
cd frontend
rm -rf node_modules package-lock.json
npm install
```

### Go Issues

**Go not found:**
- Ensure Go is in your PATH
- Restart terminal after installation
- Verify: `go version`

**Build errors:**
```bash
# Clean and rebuild
cd backend/lambda-service
make clean
go mod tidy
make build
```

**Windows-specific:**
- Use Git Bash or WSL for better compatibility
- Or use PowerShell with proper escaping

---

## 📦 Project Structure

```
AWS-Media-Hub/
├── frontend/              # React app (PORT 3000)
│   ├── src/
│   │   ├── components/   # React components
│   │   └── services/     # API service layer
│   └── .env              # Environment config
│
├── backend/
│   └── lambda-service/   # Go Lambda functions
│       ├── main.go       # Handler code
│       └── Makefile      # Build automation
│
└── template.yaml         # AWS SAM infrastructure
```

---

## 🎯 Next Steps

1. ✅ Frontend running on http://localhost:3000
2. ⏳ Install Go and build Lambda binary
3. ⏳ Deploy to AWS (optional for local dev)
4. ✅ Test with existing API endpoint

---

## 📚 Additional Resources

- [Go Documentation](https://golang.org/doc/)
- [AWS SAM CLI Guide](https://docs.aws.amazon.com/serverless-application-model/)
- [React Documentation](https://react.dev/)
- [AWS Lambda Go](https://docs.aws.amazon.com/lambda/latest/dg/lambda-golang.html)

