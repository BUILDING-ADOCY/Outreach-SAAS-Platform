module "app_service" {
  source = "./modules/app-service"

  project_name = var.project_name
  environment  = var.environment
  region       = var.region
  image        = var.container_image
  port         = var.app_port
  cpu          = var.app_cpu
  memory       = var.app_memory
}

module "postgres" {
  source = "./modules/postgres"

  project_name          = var.project_name
  environment           = var.environment
  region                = var.region
  instance_class        = var.db_instance_class
  allocated_storage_gb  = var.db_allocated_storage_gb
}

module "redis" {
  source = "./modules/redis"

  project_name = var.project_name
  environment  = var.environment
  region       = var.region
  node_type    = var.redis_node_type
}

module "secrets" {
  source = "./modules/secrets"

  project_name = var.project_name
  environment  = var.environment
  secret_names = var.secret_names
}

module "observability" {
  source = "./modules/observability"

  project_name = var.project_name
  environment  = var.environment
  region       = var.region
  alert_email  = var.alert_email
}
