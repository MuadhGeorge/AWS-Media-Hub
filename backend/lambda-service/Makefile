# AWS Lambda Service Makefile
# Compiles Go binary for AWS Lambda (Linux environment)

BINARY_NAME=bootstrap
HANDLER_ZIP=lambda-handler.zip
GO_SRC=main.go

# AWS Lambda requires Linux binaries
GOOS=linux
GOARCH=amd64

# For ARM-based Lambda (Graviton2) - uncomment for better price/performance
# GOARCH=arm64

.PHONY: all build clean deploy test deps lint

all: clean deps build package

# Download dependencies
deps:
	@echo "📦 Downloading Go dependencies..."
	go mod download
	go mod tidy

# Build the Lambda binary
build:
	@echo "🔨 Building Lambda binary for $(GOOS)/$(GOARCH)..."
	GOOS=$(GOOS) GOARCH=$(GOARCH) CGO_ENABLED=0 go build \
		-tags lambda.norpc \
		-ldflags="-s -w" \
		-o $(BINARY_NAME) \
		$(GO_SRC)
	@echo "✅ Binary built successfully: $(BINARY_NAME)"

# Build for ARM64 (AWS Graviton2 - recommended for cost savings)
build-arm64:
	@echo "🔨 Building Lambda binary for linux/arm64 (Graviton2)..."
	GOOS=linux GOARCH=arm64 CGO_ENABLED=0 go build \
		-tags lambda.norpc \
		-ldflags="-s -w" \
		-o $(BINARY_NAME) \
		$(GO_SRC)
	@echo "✅ ARM64 binary built successfully"

# Package the binary for Lambda deployment
package: build
	@echo "📦 Packaging Lambda deployment artifact..."
	zip $(HANDLER_ZIP) $(BINARY_NAME)
	@echo "✅ Deployment package created: $(HANDLER_ZIP)"
	@ls -lh $(HANDLER_ZIP)

# Package ARM64 version
package-arm64: build-arm64
	@echo "📦 Packaging ARM64 Lambda deployment artifact..."
	zip $(HANDLER_ZIP) $(BINARY_NAME)
	@echo "✅ ARM64 deployment package created: $(HANDLER_ZIP)"

# Run tests
test:
	@echo "🧪 Running tests..."
	go test -v -race -cover ./...

# Run linter
lint:
	@echo "🔍 Running linter..."
	golangci-lint run ./...

# Clean build artifacts
clean:
	@echo "🧹 Cleaning build artifacts..."
	rm -f $(BINARY_NAME)
	rm -f $(HANDLER_ZIP)
	rm -f handler.zip
	@echo "✅ Clean complete"

# Local development build (native OS)
build-local:
	@echo "🔨 Building for local development..."
	go build -o $(BINARY_NAME)-local $(GO_SRC)

# Verify the binary
verify:
	@echo "🔍 Verifying binary..."
	file $(BINARY_NAME)
	@echo "📊 Binary size:"
	@ls -lh $(BINARY_NAME)

# Deploy to AWS Lambda using AWS CLI
deploy:
	@echo "🚀 Deploying to AWS Lambda..."
	aws lambda update-function-code \
		--function-name MediaHubStreamHandler \
		--zip-file fileb://$(HANDLER_ZIP) \
		--region $${AWS_REGION:-us-east-2}
	@echo "✅ Deployment complete"

# Create new Lambda function
create-function:
	@echo "🆕 Creating new Lambda function..."
	aws lambda create-function \
		--function-name MediaHubStreamHandler \
		--runtime provided.al2023 \
		--handler bootstrap \
		--role $$LAMBDA_ROLE_ARN \
		--zip-file fileb://$(HANDLER_ZIP) \
		--timeout 30 \
		--memory-size 256 \
		--region $${AWS_REGION:-us-east-2}

# View CloudWatch logs
logs:
	@echo "📋 Fetching recent logs..."
	aws logs tail /aws/lambda/MediaHubStreamHandler --follow

help:
	@echo "AWS Media Hub - Lambda Service Makefile"
	@echo ""
	@echo "Available targets:"
	@echo "  all          - Clean, download deps, build, and package"
	@echo "  build        - Build Lambda binary (amd64)"
	@echo "  build-arm64  - Build Lambda binary (arm64/Graviton2)"
	@echo "  package      - Build and zip for deployment"
	@echo "  clean        - Remove build artifacts"
	@echo "  deps         - Download Go dependencies"
	@echo "  test         - Run unit tests"
	@echo "  lint         - Run linter"
	@echo "  deploy       - Deploy to AWS Lambda"
	@echo "  logs         - View CloudWatch logs"
	@echo "  help         - Show this help message"

