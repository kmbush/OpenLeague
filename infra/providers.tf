provider "aws" {
  region = var.aws_region

  default_tags {
    tags = local.tags
  }
}

# CloudFront requires ACM certificates to live in us-east-1, regardless of the
# region the rest of the infrastructure runs in. This aliased provider is used
# only by the optional custom-domain resources (see acm.tf).
provider "aws" {
  alias  = "us_east_1"
  region = "us-east-1"

  default_tags {
    tags = local.tags
  }
}
