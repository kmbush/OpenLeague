# -----------------------------------------------------------------------------
# OPTIONAL custom domain: ACM certificate (us-east-1, required by CloudFront),
# DNS validation, and Route53 alias records.
#
# All resources here are guarded by variables so the base case (no domain)
# provisions none of them:
#   - domain_name    unset  -> no ACM cert, no validation, no alias records.
#   - hosted_zone_id unset  -> ACM cert is still created, but you must add the
#                              DNS validation + alias records yourself.
# -----------------------------------------------------------------------------

locals {
  # Route53 automation only happens when BOTH a domain and a zone are provided.
  manage_route53 = var.domain_name != "" && var.hosted_zone_id != ""
}

resource "aws_acm_certificate" "site" {
  count    = local.use_custom_domain ? 1 : 0
  provider = aws.us_east_1

  domain_name       = var.domain_name
  validation_method = "DNS"

  lifecycle {
    create_before_destroy = true
  }
}

# One validation record per domain on the cert. Only created when we manage DNS.
resource "aws_route53_record" "cert_validation" {
  for_each = local.manage_route53 ? {
    for dvo in aws_acm_certificate.site[0].domain_validation_options : dvo.domain_name => {
      name   = dvo.resource_record_name
      type   = dvo.resource_record_type
      record = dvo.resource_record_value
    }
  } : {}

  zone_id         = var.hosted_zone_id
  name            = each.value.name
  type            = each.value.type
  records         = [each.value.record]
  ttl             = 60
  allow_overwrite = true
}

# Completes issuance. When DNS is managed here it waits on the records above;
# otherwise it waits on validation records you create manually.
resource "aws_acm_certificate_validation" "site" {
  count    = local.use_custom_domain ? 1 : 0
  provider = aws.us_east_1

  certificate_arn         = aws_acm_certificate.site[0].arn
  validation_record_fqdns = local.manage_route53 ? [for r in aws_route53_record.cert_validation : r.fqdn] : null
}

# A/AAAA alias records pointing the custom domain at the distribution.
resource "aws_route53_record" "alias_a" {
  count   = local.manage_route53 ? 1 : 0
  zone_id = var.hosted_zone_id
  name    = var.domain_name
  type    = "A"

  alias {
    name                   = aws_cloudfront_distribution.site.domain_name
    zone_id                = aws_cloudfront_distribution.site.hosted_zone_id
    evaluate_target_health = false
  }
}

resource "aws_route53_record" "alias_aaaa" {
  count   = local.manage_route53 ? 1 : 0
  zone_id = var.hosted_zone_id
  name    = var.domain_name
  type    = "AAAA"

  alias {
    name                   = aws_cloudfront_distribution.site.domain_name
    zone_id                = aws_cloudfront_distribution.site.hosted_zone_id
    evaluate_target_health = false
  }
}
