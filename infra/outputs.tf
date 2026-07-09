output "bucket" {
  description = "Name of the S3 origin bucket. Used by scripts/deploy.sh for `aws s3 sync`."
  value       = aws_s3_bucket.site.bucket
}

output "distribution_id" {
  description = "CloudFront distribution ID. Used by scripts/deploy.sh for cache invalidation."
  value       = aws_cloudfront_distribution.site.id
}

output "distribution_domain_name" {
  description = "The default CloudFront domain (e.g. dxxxx.cloudfront.net)."
  value       = aws_cloudfront_distribution.site.domain_name
}

output "site_url" {
  description = "Public URL of the site — the custom domain if configured, otherwise the CloudFront domain."
  value       = local.use_custom_domain ? "https://${var.domain_name}" : "https://${aws_cloudfront_distribution.site.domain_name}"
}
