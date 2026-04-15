variable "project_name" {
  type    = string
  default = "bakestake"
}

variable "environment" {
  type = string
}

variable "region" {
  type = string
}

variable "container_image" {
  type = string
}

variable "app_port" {
  type    = number
  default = 3000
}

variable "app_cpu" {
  type    = number
  default = 512
}

variable "app_memory" {
  type    = number
  default = 1024
}

variable "db_instance_class" {
  type    = string
  default = "db.t4g.medium"
}

variable "db_allocated_storage_gb" {
  type    = number
  default = 100
}

variable "redis_node_type" {
  type    = string
  default = "cache.t4g.small"
}

variable "secret_names" {
  type    = list(string)
  default = ["DATABASE_PASSWORD", "REDIS_PASSWORD", "IDENTITY_INTERNAL_API_KEY", "JWT_SECRET", "STRIPE_WEBHOOK_SECRET"]
}

variable "alert_email" {
  type = string
}
