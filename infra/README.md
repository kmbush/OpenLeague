# Infrastructure — AWS S3 + CloudFront

Terraform for hosting the built static site on a **private S3 bucket** served
through **CloudFront** using **Origin Access Control (OAC)**. HTTPS is enforced,
assets are long-cached, `index.html` is never cached stale, and SPA deep-links
work via 403/404 -> `/index.html` (200) fallbacks.

Everything here is parameterized — no account IDs, secrets, or league data. Safe
for the public repo.

## Prerequisites

- [Terraform](https://developer.hashicorp.com/terraform/install) >= 1.5
- [AWS CLI](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html) v2, with credentials configured
  (`aws configure`, or export `AWS_PROFILE` / `AWS_REGION`)
- An AWS account with permission to create S3, CloudFront, IAM policy docs, and
  (only if using a custom domain) ACM + Route53 resources.

## First-time setup

```bash
cd infra
cp terraform.tfvars.example terraform.tfvars   # edit if you want; all values optional
terraform init
terraform plan
terraform apply
```

With no edits, this deploys to the default `*.cloudfront.net` URL — no domain
required. `terraform apply` prints the `site_url`, `bucket`, and
`distribution_id` outputs.

> First `apply` takes a few minutes while CloudFront provisions.

## Variables

Copy `terraform.tfvars.example` to `terraform.tfvars` and uncomment what you
need. Key ones:

| Variable | Default | Purpose |
| --- | --- | --- |
| `project_name` | `openleague` | Naming + tagging prefix |
| `aws_region` | `us-west-2` | Region for the S3 origin bucket (CloudFront is global; ACM certs are always created in us-east-1) |
| `bucket_name` | derived | Explicit bucket name; else auto + random suffix |
| `domain_name` | `""` | Optional custom domain (off = CloudFront URL) |
| `hosted_zone_id` | `""` | Optional Route53 zone for auto DNS |
| `price_class` | `PriceClass_100` | Cheapest edge coverage (US/CA/EU) |
| `enable_versioning` | `false` | S3 object versioning on the origin bucket |

`terraform.tfvars` is gitignored.

## Deploy the site

From the repo root, after `terraform apply`:

```bash
npm run deploy
```

This runs `scripts/deploy.sh`: `build:real` -> `aws s3 sync dist/ --delete`
(long-cache assets, no-cache HTML) -> CloudFront invalidation. It reads the
bucket and distribution ID straight from Terraform outputs, so there's nothing
to copy-paste.

## Optional: custom domain

Set `domain_name` (and optionally `hosted_zone_id`) in `terraform.tfvars`:

- `domain_name` **only** — Terraform creates an ACM certificate in **us-east-1**
  (required by CloudFront) and wires it to the distribution, but leaves the cert
  **pending**. Add the DNS validation records shown in `terraform plan` / the
  ACM console yourself, plus a CNAME/alias to the CloudFront domain.
- `domain_name` **and** `hosted_zone_id` — Terraform also creates the DNS
  validation records and the A/AAAA alias records, fully automating issuance.

All domain/ACM/Route53 resources are guarded by `count`/`for_each`, so the
default (empty `domain_name`) creates none of them and uses the default
CloudFront certificate.

## Optional: remote state

State is **local** by default (`infra/terraform.tfstate`), which is fine for a
single maintainer. To share or durably back up state, create an S3 bucket (and
optionally rely on native S3 lockfiles) yourself, then uncomment the `backend
"s3"` block in `versions.tf`, fill in your bucket name, and run
`terraform init -migrate-state`. Keep the real bucket name out of the public
repo — pass it via `-backend-config` or a local, gitignored `*.tfbackend` file
rather than hardcoding it.

## Destroy

```bash
cd infra
terraform destroy
```

The origin bucket must be empty for destroy to succeed. If you deployed site
content, empty it first: `aws s3 rm s3://<bucket> --recursive` (bucket name is
the `bucket` output). If `enable_versioning` was on, delete versions too.

## Ongoing cost

Effectively pennies at low traffic: S3 storage for a small `dist/` (cents/mo),
CloudFront on the AWS free tier for the first 1 TB/mo out and 10M requests, and
Route53 (~$0.50/mo per hosted zone) **only** if you bring your own domain. ACM
certs are free. No always-on compute.
