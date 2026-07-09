variable "project_name" {
  description = "Short project identifier used for naming and tagging resources."
  type        = string
  default     = "openleague"

  validation {
    condition     = can(regex("^[a-z0-9][a-z0-9-]{1,30}[a-z0-9]$", var.project_name))
    error_message = "project_name must be 3-32 chars, lowercase alphanumeric and hyphens, and cannot start/end with a hyphen."
  }
}

variable "aws_region" {
  description = "AWS region for the S3 origin bucket. CloudFront is global; ACM certs are always created in us-east-1."
  type        = string
  default     = "us-west-2"
}

variable "bucket_name" {
  description = "Optional explicit name for the S3 origin bucket. Leave empty to derive a globally-unique name from project_name plus a random suffix."
  type        = string
  default     = ""
}

variable "domain_name" {
  description = "Optional custom domain for the site (e.g. \"league.example.com\"). Leave empty to use the default *.cloudfront.net domain and cert."
  type        = string
  default     = ""
}

variable "hosted_zone_id" {
  description = "Optional Route53 hosted zone ID. If set alongside domain_name, DNS validation and alias records are created automatically. Leave empty to manage DNS yourself."
  type        = string
  default     = ""
}

variable "price_class" {
  description = "CloudFront price class. PriceClass_100 (US/CA/EU) is the cheapest; PriceClass_200 and PriceClass_All add more edge locations at higher cost."
  type        = string
  default     = "PriceClass_100"

  validation {
    condition     = contains(["PriceClass_100", "PriceClass_200", "PriceClass_All"], var.price_class)
    error_message = "price_class must be one of PriceClass_100, PriceClass_200, PriceClass_All."
  }
}

variable "enable_versioning" {
  description = "Enable S3 object versioning on the origin bucket. Off by default to avoid storing every deployed build (each version incurs storage cost)."
  type        = bool
  default     = false
}

variable "tags" {
  description = "Additional tags applied to all resources, merged with the defaults."
  type        = map(string)
  default     = {}
}
