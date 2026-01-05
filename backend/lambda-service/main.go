package main

import (
	"context"
	"crypto/rsa"
	"crypto/x509"
	"encoding/json"
	"encoding/pem"
	"errors"
	"fmt"
	"log"
	"net/url"
	"os"
	"sync"
	"time"

	"github.com/aws/aws-lambda-go/events"
	"github.com/aws/aws-lambda-go/lambda"
	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/config"
	"github.com/aws/aws-sdk-go-v2/service/cloudfront/sign"
	"github.com/aws/aws-sdk-go-v2/service/s3"
)

// VideoMetadata holds information about a video asset
type VideoMetadata struct {
	VideoID     string `json:"video_id"`
	Title       string `json:"title"`
	Duration    int    `json:"duration_seconds"`
	Resolution  string `json:"resolution"`
	FileSize    int64  `json:"file_size_bytes"`
	ContentType string `json:"content_type"`
	UploadedAt  string `json:"uploaded_at"`
}

// UserAnalytics represents viewer analytics data
type UserAnalytics struct {
	TotalViews      int     `json:"total_views"`
	UniqueViewers   int     `json:"unique_viewers"`
	AvgWatchTime    float64 `json:"avg_watch_time_seconds"`
	CompletionRate  float64 `json:"completion_rate_percent"`
	PeakConcurrent  int     `json:"peak_concurrent_viewers"`
	LastAccessedAt  string  `json:"last_accessed_at"`
	GeographicSpread []string `json:"geographic_regions"`
}

// StreamResponse is the final response returned to the client
type StreamResponse struct {
	StreamURL       string         `json:"stream_url"`
	ExpiresAt       string         `json:"expires_at"`
	Metadata        *VideoMetadata `json:"metadata"`
	Analytics       *UserAnalytics `json:"analytics"`
	CDNProvider     string         `json:"cdn_provider"`
	OptimizedFor    string         `json:"optimized_for"`
	ProcessingTimeMs int64         `json:"processing_time_ms"`
}

// ConcurrentResult wraps results from goroutines with error handling
type ConcurrentResult[T any] struct {
	Data  T
	Error error
}

// Handler is the main Lambda entry point
func Handler(ctx context.Context, request events.APIGatewayProxyRequest) (events.APIGatewayProxyResponse, error) {
	startTime := time.Now()
	log.Printf("Lambda invocation started - Request ID: %s", request.RequestContext.RequestID)

	// Extract video ID from query parameters
	videoID := request.QueryStringParameters["video_id"]
	if videoID == "" {
		return errorResponse(400, "video_id query parameter is required"), nil
	}

	// Channels for concurrent operations - demonstrating Go concurrency patterns
	metadataChan := make(chan ConcurrentResult[*VideoMetadata], 1)
	analyticsChan := make(chan ConcurrentResult[*UserAnalytics], 1)

	var wg sync.WaitGroup
	wg.Add(2)

	// Goroutine 1: Fetch video metadata concurrently
	go func() {
		defer wg.Done()
		log.Printf("Goroutine started: Fetching video metadata for %s", videoID)
		metadata, err := fetchVideoMetadata(ctx, videoID)
		metadataChan <- ConcurrentResult[*VideoMetadata]{Data: metadata, Error: err}
	}()

	// Goroutine 2: Fetch user analytics concurrently
	go func() {
		defer wg.Done()
		log.Printf("Goroutine started: Fetching analytics for %s", videoID)
		analytics, err := fetchUserAnalytics(ctx, videoID)
		analyticsChan <- ConcurrentResult[*UserAnalytics]{Data: analytics, Error: err}
	}()

	// Wait for both goroutines to complete
	go func() {
		wg.Wait()
		close(metadataChan)
		close(analyticsChan)
	}()

	// Collect results from concurrent operations
	metadataResult := <-metadataChan
	analyticsResult := <-analyticsChan

	if metadataResult.Error != nil {
		log.Printf("Error fetching metadata: %v", metadataResult.Error)
		return errorResponse(500, "Failed to fetch video metadata"), nil
	}

	if analyticsResult.Error != nil {
		log.Printf("Warning: Analytics fetch failed: %v", analyticsResult.Error)
		// Analytics failure is non-critical, continue with nil analytics
	}

	// Generate CloudFront signed URL for secure streaming
	signedURL, expiresAt, err := generateCloudFrontSignedURL(videoID, metadataResult.Data.ContentType)
	if err != nil {
		log.Printf("Error generating signed URL: %v", err)
		return errorResponse(500, "Failed to generate stream URL"), nil
	}

	processingTime := time.Since(startTime).Milliseconds()

	response := StreamResponse{
		StreamURL:        signedURL,
		ExpiresAt:        expiresAt.Format(time.RFC3339),
		Metadata:         metadataResult.Data,
		Analytics:        analyticsResult.Data,
		CDNProvider:      "Amazon CloudFront",
		OptimizedFor:     "Global low-latency delivery",
		ProcessingTimeMs: processingTime,
	}

	responseBody, err := json.Marshal(response)
	if err != nil {
		return errorResponse(500, "Failed to serialize response"), nil
	}

	log.Printf("Request processed successfully in %dms", processingTime)

	return events.APIGatewayProxyResponse{
		StatusCode: 200,
		Body:       string(responseBody),
		Headers: map[string]string{
			"Content-Type":                 "application/json",
			"Access-Control-Allow-Origin":  "*",
			"Access-Control-Allow-Methods": "GET, OPTIONS",
			"Access-Control-Allow-Headers": "Content-Type, Authorization",
			"X-Processing-Time-Ms":         fmt.Sprintf("%d", processingTime),
		},
	}, nil
}

// fetchVideoMetadata retrieves video metadata from S3 object attributes
// Uses goroutines for optimized concurrent I/O operations
func fetchVideoMetadata(ctx context.Context, videoID string) (*VideoMetadata, error) {
	cfg, err := config.LoadDefaultConfig(ctx)
	if err != nil {
		return nil, fmt.Errorf("failed to load AWS config: %w", err)
	}

	s3Client := s3.NewFromConfig(cfg)
	bucketName := os.Getenv("S3_BUCKET_NAME")
	if bucketName == "" {
		bucketName = "aws-media-hub-videos"
	}

	// Construct the S3 object key
	objectKey := fmt.Sprintf("videos/%s.mp4", videoID)

	// Fetch object metadata using HeadObject for efficiency
	headOutput, err := s3Client.HeadObject(ctx, &s3.HeadObjectInput{
		Bucket: aws.String(bucketName),
		Key:    aws.String(objectKey),
	})
	if err != nil {
		// For demo purposes, return mock data if object doesn't exist
		log.Printf("S3 HeadObject failed, returning mock metadata: %v", err)
		return mockVideoMetadata(videoID), nil
	}

	contentType := "video/mp4"
	if headOutput.ContentType != nil {
		contentType = *headOutput.ContentType
	}

	return &VideoMetadata{
		VideoID:     videoID,
		Title:       fmt.Sprintf("Video %s", videoID),
		Duration:    calculateDuration(headOutput.ContentLength),
		Resolution:  "1080p",
		FileSize:    *headOutput.ContentLength,
		ContentType: contentType,
		UploadedAt:  headOutput.LastModified.Format(time.RFC3339),
	}, nil
}

// fetchUserAnalytics simulates fetching analytics data
// In production, this would query DynamoDB or CloudWatch metrics
func fetchUserAnalytics(ctx context.Context, videoID string) (*UserAnalytics, error) {
	// Simulate network latency for realistic concurrent behavior
	time.Sleep(50 * time.Millisecond)

	// In production: Query DynamoDB, CloudWatch, or analytics service
	// For now, return realistic mock data
	return &UserAnalytics{
		TotalViews:      15847,
		UniqueViewers:   8932,
		AvgWatchTime:    245.7,
		CompletionRate:  72.3,
		PeakConcurrent:  234,
		LastAccessedAt:  time.Now().Add(-time.Hour * 2).Format(time.RFC3339),
		GeographicSpread: []string{"US", "EU", "APAC", "LATAM"},
	}, nil
}

// generateCloudFrontSignedURL creates a time-limited signed URL for secure content delivery
func generateCloudFrontSignedURL(videoID string, contentType string) (string, time.Time, error) {
	cloudFrontDomain := os.Getenv("CLOUDFRONT_DOMAIN")
	if cloudFrontDomain == "" {
		cloudFrontDomain = "d2ufs6yhgycudn.cloudfront.net"
	}

	keyPairID := os.Getenv("CLOUDFRONT_KEY_PAIR_ID")
	privateKeyPEM := os.Getenv("CLOUDFRONT_PRIVATE_KEY")

	// Construct the resource URL
	resourcePath := fmt.Sprintf("videos/%s.mp4", videoID)
	resourceURL := fmt.Sprintf("https://%s/%s", cloudFrontDomain, resourcePath)

	// Set expiration time (1 hour from now for streaming session)
	expiresAt := time.Now().Add(1 * time.Hour)

	// If signing credentials are available, create signed URL
	if keyPairID != "" && privateKeyPEM != "" {
		signedURL, err := signCloudFrontURL(resourceURL, keyPairID, privateKeyPEM, expiresAt)
		if err != nil {
			return "", time.Time{}, fmt.Errorf("failed to sign URL: %w", err)
		}
		return signedURL, expiresAt, nil
	}

	// Fallback: Return unsigned URL with expiry parameter for demo
	unsignedURL := fmt.Sprintf("%s?expires=%d", resourceURL, expiresAt.Unix())
	log.Printf("Returning unsigned URL (no CloudFront keys configured)")
	return unsignedURL, expiresAt, nil
}

// signCloudFrontURL signs a URL using CloudFront private key
func signCloudFrontURL(resourceURL, keyPairID, privateKeyPEM string, expiresAt time.Time) (string, error) {
	// Parse the PEM-encoded private key
	block, _ := pem.Decode([]byte(privateKeyPEM))
	if block == nil {
		return "", errors.New("failed to parse PEM block")
	}

	privateKey, err := x509.ParsePKCS1PrivateKey(block.Bytes)
	if err != nil {
		// Try PKCS8 format
		key, err := x509.ParsePKCS8PrivateKey(block.Bytes)
		if err != nil {
			return "", fmt.Errorf("failed to parse private key: %w", err)
		}
		var ok bool
		privateKey, ok = key.(*rsa.PrivateKey)
		if !ok {
			return "", errors.New("private key is not RSA")
		}
	}

	// Create CloudFront URL signer
	signer := sign.NewURLSigner(keyPairID, privateKey)

	// Sign the URL with expiration
	signedURL, err := signer.Sign(resourceURL, expiresAt)
	if err != nil {
		return "", fmt.Errorf("failed to sign URL: %w", err)
	}

	return signedURL, nil
}

// mockVideoMetadata returns realistic mock data for demonstration
func mockVideoMetadata(videoID string) *VideoMetadata {
	return &VideoMetadata{
		VideoID:     videoID,
		Title:       fmt.Sprintf("Sample Video - %s", videoID),
		Duration:    480,
		Resolution:  "1080p",
		FileSize:    524288000, // ~500MB
		ContentType: "video/mp4",
		UploadedAt:  time.Now().Add(-time.Hour * 24 * 7).Format(time.RFC3339),
	}
}

// calculateDuration estimates video duration from file size (rough approximation)
func calculateDuration(contentLength *int64) int {
	if contentLength == nil {
		return 0
	}
	// Approximate: 1MB per 8 seconds at 1Mbps bitrate
	return int(*contentLength / (1024 * 1024) * 8)
}

// errorResponse creates a standardized error response
func errorResponse(statusCode int, message string) events.APIGatewayProxyResponse {
	body, _ := json.Marshal(map[string]string{
		"error":   message,
		"code":    fmt.Sprintf("%d", statusCode),
	})
	return events.APIGatewayProxyResponse{
		StatusCode: statusCode,
		Body:       string(body),
		Headers: map[string]string{
			"Content-Type":                "application/json",
			"Access-Control-Allow-Origin": "*",
		},
	}
}

// ListVideosHandler handles listing all available videos
func ListVideosHandler(ctx context.Context, request events.APIGatewayProxyRequest) (events.APIGatewayProxyResponse, error) {
	startTime := time.Now()
	
	cfg, err := config.LoadDefaultConfig(ctx)
	if err != nil {
		return errorResponse(500, "Failed to load AWS config"), nil
	}

	s3Client := s3.NewFromConfig(cfg)
	bucketName := os.Getenv("S3_BUCKET_NAME")
	if bucketName == "" {
		bucketName = "aws-media-hub-videos"
	}

	cloudFrontDomain := os.Getenv("CLOUDFRONT_DOMAIN")
	if cloudFrontDomain == "" {
		cloudFrontDomain = "d2ufs6yhgycudn.cloudfront.net"
	}

	// List objects in the videos prefix
	listOutput, err := s3Client.ListObjectsV2(ctx, &s3.ListObjectsV2Input{
		Bucket: aws.String(bucketName),
		Prefix: aws.String("videos/"),
	})
	if err != nil {
		log.Printf("Failed to list S3 objects: %v", err)
		return errorResponse(500, "Failed to list videos"), nil
	}

	// Process results concurrently using goroutines
	type VideoItem struct {
		URL      string `json:"url"`
		Key      string `json:"key"`
		Size     int64  `json:"size"`
		Modified string `json:"modified"`
	}

	var videos []VideoItem
	var mu sync.Mutex
	var wg sync.WaitGroup

	for _, obj := range listOutput.Contents {
		if obj.Key == nil {
			continue
		}
		wg.Add(1)
		go func(object *s3.Object) {
			defer wg.Done()
			
			videoURL := fmt.Sprintf("https://%s/%s", cloudFrontDomain, url.PathEscape(*object.Key))
			item := VideoItem{
				URL:      videoURL,
				Key:      *object.Key,
				Size:     *object.Size,
				Modified: object.LastModified.Format(time.RFC3339),
			}
			
			mu.Lock()
			videos = append(videos, item)
			mu.Unlock()
		}(&obj)
	}

	wg.Wait()

	response := map[string]interface{}{
		"videos":           videos,
		"count":            len(videos),
		"bucket":           bucketName,
		"cdn_domain":       cloudFrontDomain,
		"processing_time_ms": time.Since(startTime).Milliseconds(),
	}

	responseBody, _ := json.Marshal(response)

	return events.APIGatewayProxyResponse{
		StatusCode: 200,
		Body:       string(responseBody),
		Headers: map[string]string{
			"Content-Type":                "application/json",
			"Access-Control-Allow-Origin": "*",
		},
	}, nil
}

// PresignUploadHandler generates presigned URLs for direct S3 uploads
func PresignUploadHandler(ctx context.Context, request events.APIGatewayProxyRequest) (events.APIGatewayProxyResponse, error) {
	filename := request.QueryStringParameters["filename"]
	if filename == "" {
		return errorResponse(400, "filename query parameter is required"), nil
	}

	cfg, err := config.LoadDefaultConfig(ctx)
	if err != nil {
		return errorResponse(500, "Failed to load AWS config"), nil
	}

	s3Client := s3.NewFromConfig(cfg)
	presignClient := s3.NewPresignClient(s3Client)

	bucketName := os.Getenv("S3_BUCKET_NAME")
	if bucketName == "" {
		bucketName = "aws-media-hub-videos"
	}

	// Generate unique key with timestamp
	objectKey := fmt.Sprintf("videos/%d-%s", time.Now().UnixNano(), filename)

	// Create presigned PUT URL
	presignResult, err := presignClient.PresignPutObject(ctx, &s3.PutObjectInput{
		Bucket: aws.String(bucketName),
		Key:    aws.String(objectKey),
	}, s3.WithPresignExpires(15*time.Minute))

	if err != nil {
		return errorResponse(500, "Failed to generate presigned URL"), nil
	}

	response := map[string]interface{}{
		"upload_url": presignResult.URL,
		"method":     presignResult.Method,
		"object_key": objectKey,
		"expires_in": "15 minutes",
	}

	responseBody, _ := json.Marshal(response)

	return events.APIGatewayProxyResponse{
		StatusCode: 200,
		Body:       string(responseBody),
		Headers: map[string]string{
			"Content-Type":                "application/json",
			"Access-Control-Allow-Origin": "*",
		},
	}, nil
}

func main() {
	// Determine which handler to use based on environment variable
	handlerType := os.Getenv("HANDLER_TYPE")
	
	switch handlerType {
	case "list":
		lambda.Start(ListVideosHandler)
	case "presign":
		lambda.Start(PresignUploadHandler)
	default:
		lambda.Start(Handler)
	}
}

