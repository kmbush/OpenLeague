terraform {
  required_version = ">= 1.5.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
  }

  # ---------------------------------------------------------------------------
  # Remote state (OPTIONAL — disabled by default; state is stored LOCALLY).
  #
  # Local state is fine for a single maintainer deploying from one machine.
  # If you want shared/durable state, create an S3 bucket (and optional
  # DynamoDB lock table) yourself, then uncomment and fill in the block below
  # and run `terraform init -migrate-state`. Do NOT commit real bucket names
  # to a public repo — keep them in a local, gitignored backend config or pass
  # them via `-backend-config`.
  #
  # backend "s3" {
  #   bucket       = "your-tfstate-bucket-name"
  #   key          = "openleague/terraform.tfstate"
  #   region       = "us-east-1"
  #   encrypt      = true
  #   use_lockfile = true # native S3 locking (AWS provider v5 / TF >= 1.10)
  # }
  # ---------------------------------------------------------------------------
}
