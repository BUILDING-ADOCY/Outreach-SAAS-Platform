output "app_service_name" {
  value = module.app_service.service_name
}

output "postgres_identifier" {
  value = module.postgres.instance_identifier
}

output "redis_identifier" {
  value = module.redis.cluster_identifier
}

output "secret_identifiers" {
  value = module.secrets.secret_identifiers
}

output "alert_destination" {
  value = module.observability.alert_destination
}
